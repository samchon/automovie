import { AutoMovieArchetypeBed } from "@automovie/archetypes";
import type {
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanFloor } from "../../floor/AutoMovieMotionHumanFloor";
import { requireArchetypeFixture } from "../../internal/test/requireArchetypeFixture";
import { AutoMovieMotionHumanObject } from "../../perform/AutoMovieMotionHumanObject";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { everydayVerdicts } from "./internal/everydayVerdicts";

/*
 * The floor actions `floorCases` plays no case of, each from quiet standing,
 * with no range-of-motion overshoot and no collider below the floor by more
 * than 10 mm at any frame:
 *
 * - `floor-crawlDown`: lower to hands and knees and hold;
 * - `floor-bearCrawl` and `floor-inchworm`: two cycles of each crawl;
 * - `floor-lieStill`: lie supine and stay;
 * - `floor-sitOnFloor`, `floor-sitCrossLegged` and `floor-sitSideways`: sit
 *   down on the floor in each way, then get up;
 * - `floor-getUp`: lie supine, then get up;
 * - `floor-forwardRoll`, `floor-backwardRoll` and `floor-roll`: each roll;
 * - `floor-crabWalk`: crab-walk a fifth of the stature backward;
 * - `floor-lieOnSurface`: lie supine on a single bed beside the performer from
 *   its near edge and rise again.
 * Parameter who: The body.
 * Parameter suffix: The case names' suffix.
 * Returns: The cases.
 */
export function floorActionCases(
  who: FamilyCaseKit.IBody,
  suffix: string,
): IMotionCaptureCase[] {
  const out: IMotionCaptureCase[] = [];
  const a = (): AutoMovieMotionHumanChain =>
    AutoMovieMotionHumanChain.subject("a");
  const bed: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "bed",
    requireArchetypeFixture(AutoMovieArchetypeBed.create({ kind: "single" })),
    { at: { x: 0.8, y: 0, z: 0 }, yaw: 0, fixed: true },
  );
  const rows: readonly [string, AutoMovieMotionHumanChain, IAutoMovieMotionHumanProp[]][] = [
    [
      "crawlDown",
      a().play({
        name: "crawlDown",
        template: AutoMovieMotionHumanFloor.crawlDown,
        params: { toPalms: 0.6, settle: 0.8, hold: 0.6 },
      }),
      [],
    ],
    [
      "bearCrawl",
      a().play({
        name: "bearCrawl",
        template: AutoMovieMotionHumanFloor.bearCrawl,
        params: { count: 2 },
      }),
      [],
    ],
    [
      "inchworm",
      a().play({
        name: "inchworm",
        template: AutoMovieMotionHumanFloor.inchworm,
        params: { count: 2 },
      }),
      [],
    ],
    [
      "lieStill",
      a().play({
        name: "lieStill",
        template: AutoMovieMotionHumanFloor.lieStill,
        params: { kind: "supine" },
      }),
      [],
    ],
    [
      "sitOnFloor",
      a()
        .play({
          name: "sitOnFloor",
          template: AutoMovieMotionHumanFloor.sitOnFloor,
          params: {},
        })
        .play({ name: "getUp", template: AutoMovieMotionHumanFloor.getUp, params: {} }),
      [],
    ],
    [
      "sitCrossLegged",
      a()
        .play({
          name: "sitCrossLegged",
          template: AutoMovieMotionHumanFloor.sitCrossLegged,
          params: {},
        })
        .play({ name: "getUp", template: AutoMovieMotionHumanFloor.getUp, params: {} }),
      [],
    ],
    [
      "sitSideways",
      a()
        .play({
          name: "sitSideways",
          template: AutoMovieMotionHumanFloor.sitSideways,
          params: {},
        })
        .play({ name: "getUp", template: AutoMovieMotionHumanFloor.getUp, params: {} }),
      [],
    ],
    [
      "getUp",
      a()
        .play({
          name: "lieDown",
          template: AutoMovieMotionHumanFloor.lieDown,
          params: { kind: "supine", hold: 0.5 },
        })
        .play({ name: "getUp", template: AutoMovieMotionHumanFloor.getUp, params: {} }),
      [],
    ],
    [
      "forwardRoll",
      a().play({
        name: "forwardRoll",
        template: AutoMovieMotionHumanFloor.forwardRoll,
        params: {},
      }),
      [],
    ],
    [
      "backwardRoll",
      a().play({
        name: "backwardRoll",
        template: AutoMovieMotionHumanFloor.backwardRoll,
        params: {},
      }),
      [],
    ],
    [
      "roll",
      a().play({
        name: "roll",
        template: AutoMovieMotionHumanFloor.roll,
        params: { direction: "forward" },
      }),
      [],
    ],
    [
      "crabWalk",
      a().play({
        name: "crabWalk",
        template: AutoMovieMotionHumanFloor.crabWalk,
        params: { to: { x: 0, y: 0, z: -0.2 * who.body.measure.stature } },
      }),
      [],
    ],
    [
      "lieOnSurface",
      a().play({
        name: "lieOnSurface",
        template: AutoMovieMotionHumanFloor.lieOnSurface,
        params: { prop: "bed", edge: "rightSide", position: "supine", rise: true, hold: 1 },
      }),
      [bed],
    ],
  ];
  for (const [row, chain, props] of rows) {
    const name: string = `floor-${row}${suffix}`;
    const performance: IAutoMovieMotionHumanPerformance.IView | null =
      FamilyCaseKit.attempt(out, name, () =>
        FamilyCaseKit.perform(
          "floor",
          [{ subject: "a", body: who.body }],
          chain.node,
          props,
        ),
      );
    if (performance === null) continue;
    const lowest: ReturnType<typeof FamilyCaseKit.prepareLowest> =
      FamilyCaseKit.prepareLowest(performance, who.body, "a", () => true);
    let deepest: number = Infinity;
    for (let t: number = 0; t <= performance.end + 1e-9; t += 1 / 24)
      deepest = Math.min(deepest, lowest(t));
    const segments = performance.segments("a");
    out.push({
      name,
      times: FamilyCaseKit.times(
        performance,
        0.25,
        segments.flatMap((segment) =>
          segment.motion.events.map(
            (e) =>
              [segment.offset + e.time, `${segment.name} ${e.name}`] satisfies [
                number,
                string,
              ],
          ),
        ),
      ),
      performers: [FamilyCaseKit.figure(performance, who.man)],
      verdicts: [
        everydayVerdicts.within(
          "a ROM overshoot",
          everydayVerdicts.overshoot(performance, "a"),
          1e-6,
          "deg",
        ),
        everydayVerdicts.within(
          "deepest collider below the floor",
          Math.max(0, -deepest),
          0.01,
          "mm",
        ),
      ],
    });
  }
  return out;
}
