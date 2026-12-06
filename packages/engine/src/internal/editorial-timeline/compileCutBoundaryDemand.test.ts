import type {
  IAutoMovieClip,
  IAutoMovieSequence,
  IAutoMovieSequenceEntry,
  IAutoMovieShot,
  IAutoMovieTransition,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { compileCutBoundaryDemand } from "./compileCutBoundaryDemand";
import type { PropContinuityRequirement } from "./PropContinuityRequirement";

const OUT_CLIPS: IAutoMovieClip[] = [];
const IN_CLIPS: IAutoMovieClip[] = [];
const SHOTS: ReadonlyMap<string, IAutoMovieShot> = new Map([
  ["a", { id: "a", scene: "bar", duration: 6, objectMotions: OUT_CLIPS } as unknown as IAutoMovieShot],
  ["b", { id: "b", scene: "bar", duration: 4, objectMotions: IN_CLIPS } as unknown as IAutoMovieShot],
  ["c", { id: "c", scene: "street", duration: 4, objectMotions: [] } as unknown as IAutoMovieShot],
]);

function entry(shot: string, over: Partial<IAutoMovieSequenceEntry> = {}): IAutoMovieSequenceEntry {
  return { shot, trim: null, transition: null, ...over };
}

function compile(
  shots: IAutoMovieSequenceEntry[],
  over: Partial<PropContinuityRequirement> = {},
) {
  const sequence: IAutoMovieSequence = { id: "s", name: null, shots, fps: 24 };
  const out = new AutoMovieEngineViolationCollector();
  const demand = compileCutBoundaryDemand(
    sequence,
    { entry: 1, node: "cup", component: "translation", tolerance: 0.01, ...over },
    "$p",
    (id: string): IAutoMovieShot => SHOTS.get(id)!,
    out,
  );
  return { demand, findings: out.items.map(({ kind, path, expected }) => [kind, path, expected]) };
}

describe("compileCutBoundaryDemand", (): void => {
  test("an untrimmed cut reads the outgoing duration and the incoming zero", (): void => {
    const { demand, findings } = compile([entry("a"), entry("b")]);
    assert.deepEqual(findings, []);
    assert.equal(demand!.outgoing, OUT_CLIPS);
    assert.equal(demand!.incoming, IN_CLIPS);
    assert.deepEqual([demand!.end, demand!.start], [6, 0]);
  });

  test("trims bound both reads, and an exact source end wins over the trim", (): void => {
    const trimmed = compile([
      entry("a", { trim: { start: 1, duration: 2 } }),
      entry("b", { trim: { start: 0.5, duration: 1 } }),
    ]).demand!;
    assert.deepEqual([trimmed.end, trimmed.start], [3, 0.5]);
    const exact = compile([
      entry("a", { trim: { start: 1, duration: 2 }, exactSourceEnd: 2.875 }),
      entry("b"),
    ]).demand!;
    assert.equal(exact.end, 2.875);
  });

  test("files both an entry outside the plays and a negative tolerance", (): void => {
    assert.deepEqual(compile([entry("a"), entry("b")], { entry: 0, tolerance: -1 }), {
      demand: undefined,
      findings: [
        ["range", "$p.entry", "incoming entry must be an integer indexing a play after the first"],
        ["range", "$p.tolerance", "prop continuity tolerance must be within [0, Infinity], but was -1"],
      ],
    });
    assert.deepEqual(compile([entry("a"), entry("b")], { entry: 2 }).findings, [
      ["range", "$p.entry", "incoming entry must be an integer indexing a play after the first"],
    ]);
  });

  test("a rotation tolerance stops at π", (): void => {
    assert.deepEqual(
      compile([entry("a"), entry("b")], { component: "rotation", tolerance: 4 }).findings,
      [["range", "$p.tolerance", `prop continuity tolerance must be within [0, ${Math.PI}], but was 4`]],
    );
  });

  test("refuses a transition into the entry before comparing scenes", (): void => {
    assert.deepEqual(
      compile([entry("a"), entry("c", { transition: {} as IAutoMovieTransition })]).findings,
      [["type", "$p.entry", "prop continuity requires a hard cut into the addressed entry"]],
    );
  });

  test("refuses shots of different staged scenes", (): void => {
    assert.deepEqual(compile([entry("a"), entry("c")]).findings, [
      ["type", "$p.entry", "prop continuity requires both shots to reference the same staged scene"],
    ]);
  });
});
