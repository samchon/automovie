import type {
  IAutoMovieCompilerRequest,
  IAutoMovieCompilerStaging,
  IAutoMovieStagedMotion,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IBinding } from "./IBinding";
import { continueScene } from "./continueScene";

const LAST: IBinding.IEarlier = {
  scene: { target: "scene", id: "lane" },
  staging: { target: "staging", id: "walk" },
  at: { type: "second", seconds: 2 },
};
const FIRST: IBinding.IEarlier = {
  scene: { target: "scene", id: "road" },
  staging: { target: "staging", id: "run" },
  at: { type: "frame", frame: 36, rate: { numerator: 24, denominator: 1 } },
};

/** A compiler whose stagings all last 5 s, with a note of what it was asked. */
function compiler(silent?: string): {
  readonly request: Pick<IAutoMovieCompilerRequest, "staging">;
  readonly motions: ReadonlyMap<string, IAutoMovieStagedMotion>;
  readonly asked: IAutoMovieCompilerStaging.IRequest[];
} {
  const asked: IAutoMovieCompilerStaging.IRequest[] = [];
  const motions: Map<string, IAutoMovieStagedMotion> = new Map(["walk", "run"].map((id) => [
    id, { interval: { start: 0, end: 5 }, instants: [], events: [] } as unknown as IAutoMovieStagedMotion,
  ]));
  function compile(input: IAutoMovieCompilerStaging.IRequest): unknown {
    asked.push(input);
    const { id } = input.staging as IBinding.IEarlier["staging"];
    return id === silent
      ? { success: false, value: null, errors: [{ kind: "edit", severity: "error", expected: "", reason: "Nothing to draw.", fix: "",
        sources: [], iterations: [] }] }
      : { success: true, value: { motion: motions.get(id)!, report: { statements: [] } } };
  }
  return {
    request: { staging: { compile } } as unknown as Pick<IAutoMovieCompilerRequest, "staging">,
    motions,
    asked,
  };
}

test("the first scene is compiled first, and each later one goes on from it", (): void => {
  const { request, motions, asked } = compiler();
  const result: ReturnType<typeof continueScene> = continueScene(request, [LAST, FIRST]);
  assert.ok(result.success);
  assert.equal(result.value.motion, motions.get("walk"));
  assert.equal(result.value.second, 2);
  assert.deepEqual(asked, [
    { staging: FIRST.staging },
    { staging: LAST.staging, continues: { motion: motions.get("run"), second: 1.5 } },
  ]);
});

test("a moment that the earlier scene does not have is told, and its end counts", (): void => {
  const { request } = compiler();
  for (const at of [
    { type: "second", seconds: -1 },
    { type: "moment", path: ["stops"], passes: [], side: "at", offset: 0 },
  ] satisfies IBinding.IEarlier["at"][]) {
    const result: ReturnType<typeof continueScene> = continueScene(request, [{ ...LAST, at }]);
    assert.ok(!result.success && result.value);
    assert.equal(result.value.second, 5);
    assert.deepEqual(result.errors.map(({ segments }) => segments), [["scene", "continues", "at"]]);
  }
});

test("a scene before without a motion leaves nothing to go on from", (): void => {
  const { request, asked } = compiler("run");
  const kept: ReturnType<typeof continueScene> = continueScene(request, [LAST, FIRST]);
  assert.ok(!kept.success && kept.value);
  assert.deepEqual(kept.errors.map(({ segments }) => segments),
    [["scene", "continues", "scene", "continues", "scene", "staging"]]);
  assert.deepEqual(asked[1], { staging: LAST.staging });
  const none: ReturnType<typeof continueScene> = continueScene(request, [FIRST]);
  assert.equal(none.value, null);
  assert.ok(!none.success);
});
