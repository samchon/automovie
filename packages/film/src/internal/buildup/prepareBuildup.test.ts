import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  IAutoMovieBuildup,
  IAutoMovieBuildupState,
} from "@automovie/interface";

import { prepareBuildup } from "./prepareBuildup";

function resolveBuildup(buildup: IAutoMovieBuildup, stage: string): ReturnType<IAutoMovieBuildup.IPrepared["at"]> {
  const prepared: ReturnType<typeof prepareBuildup> = prepareBuildup(buildup);
  return prepared.success ? prepared.value.at(stage) : prepared;
}

/** A set dressed in three stages, with a part standing before and one leaving. */
const DRESSING: IAutoMovieBuildup = {
  stages: [
    { id: "floor", label: "floor" },
    { id: "large", label: "large furniture" },
    { id: "props", label: "props" },
  ],
  parts: [
    { pattern: "walls", enters: null, leaves: null },
    { pattern: "rug", enters: "floor", leaves: null },
    { pattern: "dust-sheet", enters: "floor", leaves: "props" },
    { pattern: "sofa", enters: "large", leaves: null },
    { pattern: "old-crate", enters: null, leaves: "large" },
    { pattern: "lamp", enters: "props", leaves: null },
  ],
};

function patterns(state: IAutoMovieBuildupState): [string[], string[]] {
  return [
    state.present.map((part: IAutoMovieBuildup.IPart): string => part.pattern),
    state.absent.map((part: IAutoMovieBuildup.IPart): string => part.pattern),
  ];
}

function resolved(stage: string): IAutoMovieBuildupState {
  const result: ReturnType<typeof resolveBuildup> = resolveBuildup(DRESSING, stage);
  assert.ok(result.success, JSON.stringify(result));
  return result.value;
}

function refusal(result: ReturnType<typeof resolveBuildup>): string {
  assert.equal(result.success, false);
  assert.equal(result.value, null);
  return result.errors.map(({ reason }) => reason).join("\n");
}

void test("stands a part over the half-open interval from its entry to its exit", (): void => {
  const floor: IAutoMovieBuildupState = resolved("floor");
  assert.deepEqual([floor.stage.id, floor.index], ["floor", 0]);
  assert.deepEqual(patterns(floor), [
    ["walls", "rug", "dust-sheet", "old-crate"],
    ["sofa", "lamp"],
  ]);
  assert.deepEqual(patterns(resolved("large")), [
    ["walls", "rug", "dust-sheet", "sofa"],
    ["old-crate", "lamp"],
  ]);
  const props: IAutoMovieBuildupState = resolved("props");
  assert.deepEqual(patterns(props), [
    ["walls", "rug", "sofa", "lamp"],
    ["dust-sheet", "old-crate"],
  ]);
});

void test("keeps the admitted stage order and part intervals across caller edits and refused reads", (): void => {
  const input: IAutoMovieBuildup = structuredClone(DRESSING);
  const prepared: ReturnType<typeof prepareBuildup> = prepareBuildup(input);
  assert.ok(prepared.success);
  const { at, positions } = prepared.value;
  input.stages[0]!.id = "replacement";
  input.stages[0]!.label = "new";
  input.parts[0]!.pattern = "new wall";
  input.parts[3]!.enters = "floor";
  input.parts.reverse();
  const first: ReturnType<typeof at> = at("floor");
  assert.ok(first.success);
  assert.deepEqual(first.value, resolved("floor"));
  assert.equal(positions.get("floor"), 0);
  first.value.stage.id = "edited";
  first.value.present[0]!.pattern = "changed";
  first.value.absent[0]!.leaves = "large";
  first.value.present.length = 0;
  assert.ok(!at("replacement").success);
  for (const stage of ["props", "large", "floor"]) {
    const next: ReturnType<typeof at> = at(stage);
    assert.ok(next.success);
    assert.deepEqual(next.value, resolved(stage));
  }
});

void test("refuses a duplicate stage, an undeclared stage, an empty span and an unknown asked stage", (): void => {
  assert.match(
    refusal(resolveBuildup({ stages: [...DRESSING.stages, { id: "floor", label: "again" }], parts: [] }, "floor")),
    /stage "floor" is declared twice/,
  );
  assert.match(
    refusal(resolveBuildup({ stages: DRESSING.stages, parts: [{ pattern: "vase", enters: "dressing", leaves: null }] }, "floor")),
    /"vase" names undeclared stage "dressing"/,
  );
  assert.match(
    refusal(resolveBuildup({ stages: DRESSING.stages, parts: [{ pattern: "tarp", enters: "large", leaves: "large" }] }, "props")),
    /"tarp" leaves at "large", which does not come after/,
  );
  assert.match(refusal(resolveBuildup(DRESSING, "garden")), /no stage "garden"/);
});

void test("refuses a duplicate stage before reading or copying parts", (): void => {
  for (const count of [8, 16]) {
    let patternReads: number = 0;
    const parts: IAutoMovieBuildup.IPart[] = Array.from({ length: count }, (_, i) => ({
      get pattern(): string {
        ++patternReads;
        return `part-${i}`;
      },
      enters: "a",
      leaves: null,
    }));
    const refused = prepareBuildup({
      stages: [{ id: "a", label: "A" }, { id: "a", label: "A2" }],
      parts,
    });
    assert.equal(refused.success, false);
    assert.equal(patternReads, 0);

    // Positive control: distinct stages copy all parts once and isolate caller edits.
    const accepted = prepareBuildup({
      stages: [{ id: "a", label: "A" }, { id: "b", label: "B" }],
      parts,
    });
    assert.equal(accepted.success, true);
    assert.equal(patternReads, count);
  }
});
