import type {
  IAutoMovieClip,
  IAutoMovieSequence,
  IAutoMovieShot,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { checkCutPropContinuity } from "./checkCutPropContinuity";
import type { PropContinuityRequirement } from "./PropContinuityRequirement";

/** The cup slides along x from `from` at 0 s to `to` at 2 s. */
function slide(from: number, to: number): IAutoMovieClip[] {
  return [
    {
      id: "slide",
      name: null,
      duration: 2,
      loop: "none",
      tracks: [
        {
          channel: { kind: "node", node: "cup", path: "translation" },
          times: [0, 2],
          values: [from, 0, 0, to, 0, 0],
          interpolation: "linear",
        },
      ],
    },
  ];
}

const SHOTS: ReadonlyMap<string, IAutoMovieShot> = new Map([
  // Leaves the cup at x = 1.5 when trimmed to end at 1.5 s.
  ["a", { id: "a", scene: "bar", duration: 2, objectMotions: slide(0, 2) } as unknown as IAutoMovieShot],
  // Picks the cup up at x = 1.52 from 0 s.
  ["b", { id: "b", scene: "bar", duration: 2, objectMotions: slide(1.52, 1.52) } as unknown as IAutoMovieShot],
]);

const SEQUENCE: IAutoMovieSequence = {
  id: "s",
  name: null,
  fps: 24,
  shots: [
    { shot: "a", trim: { start: 0, duration: 1.5 }, transition: null },
    { shot: "b", trim: null, transition: null },
  ],
};

function check(requirements: PropContinuityRequirement[]) {
  const out = new AutoMovieEngineViolationCollector();
  checkCutPropContinuity(SEQUENCE, requirements, (id: string): IAutoMovieShot => SHOTS.get(id)!, out);
  return out.items.map(({ kind, path, expected, overshoot }) => [kind, path, expected, overshoot]);
}

describe("checkCutPropContinuity", (): void => {
  test("a change within the tolerance files nothing", (): void => {
    assert.deepEqual(
      check([{ entry: 1, node: "cup", component: "translation", tolerance: 0.05 }]),
      [],
    );
  });

  test("a change beyond the tolerance files its distance and overshoot", (): void => {
    const [finding] = check([{ entry: 1, node: "cup", component: "translation", tolerance: 0.01 }]);
    const distance: number = 1.52 - 1.5;
    assert.deepEqual(finding!.slice(0, 2), ["range", "$input.requiredPropContinuity[0]"]);
    assert.equal(
      finding![2],
      `prop "cup" translation changes by ${distance} across entries 0 and 1; tolerance is 0.01`,
    );
    assert.equal(finding![3], distance - 0.01);
  });

  test("admission findings keep plan order among comparison findings", (): void => {
    const findings = check([
      { entry: 1, node: "cup", component: "translation", tolerance: 0.01 },
      { entry: 5, node: "cup", component: "translation", tolerance: 0.01 },
      { entry: 1, node: "lid", component: "translation", tolerance: 0.01 },
    ]);
    assert.deepEqual(
      findings.map(([kind, path]) => [kind, path]),
      [
        ["range", "$input.requiredPropContinuity[0]"],
        ["range", "$input.requiredPropContinuity[1].entry"],
        ["type", "$input.requiredPropContinuity[2]"],
        ["type", "$input.requiredPropContinuity[2]"],
      ],
    );
  });

  test("every requirement on one cut shares one preparation per clip list", (): void => {
    let reads: number = 0;
    function counted(clips: IAutoMovieClip[]): IAutoMovieClip[] {
      return clips.map((clip: IAutoMovieClip): IAutoMovieClip => {
        const { tracks, ...rest } = clip;
        return Object.defineProperty({ ...rest }, "tracks", {
          enumerable: true,
          get: (): IAutoMovieClip["tracks"] => (++reads, tracks),
        }) as IAutoMovieClip;
      });
    }
    const shots: ReadonlyMap<string, IAutoMovieShot> = new Map([
      ["a", { ...SHOTS.get("a")!, objectMotions: counted(slide(0, 2)) }],
      ["b", { ...SHOTS.get("b")!, objectMotions: counted(slide(1.52, 1.52)) }],
    ]);
    function readsFor(count: number): number {
      reads = 0;
      checkCutPropContinuity(
        SEQUENCE,
        Array.from({ length: count }, (): PropContinuityRequirement => ({
          entry: 1,
          node: "cup",
          component: "translation",
          tolerance: 0.05,
        })),
        (id: string): IAutoMovieShot => shots.get(id)!,
        new AutoMovieEngineViolationCollector(),
      );
      return reads;
    }
    const once: number = readsFor(1);
    assert.equal(once > 0, true);
    assert.equal(readsFor(3), once);
  });
});
