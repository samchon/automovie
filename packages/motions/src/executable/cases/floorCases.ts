import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreKinematics,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanCrawl,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanFloor } from "../../templates/locomotion/floor/AutoMovieMotionHumanFloor";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { floorActionCases } from "./floorActionCases";
import { everydayVerdicts } from "./internal/everydayVerdicts";
import { floorCaseSpan } from "./internal/floorCaseSpan";

/*
 * Capture cases of the lying and crawling family, each from quiet standing:
 *
 * - `floor-lie-supine`, `floor-lie-prone`, `floor-lie-lateralLeft`: lying down
 *   into the position; no range-of-motion overshoot, no collider below the
 *   floor by more than 10 mm at any frame, and at `settled` the trunk's
 *   colliders within -10 to +15 mm of the floor (the issue's supporting regions
 *   within 15 mm, penetration no worse than -10 mm).
 * - `floor-crawl`: three hands-and-knees cycles; no overshoot; each palm within
 *   -10 to +15 mm of the floor and sliding at most 5 mm through its plant
 *   windows; each shank's colliders within -10 to +15 mm of the floor at the
 *   middle of each knee stance; and the displayed lift-offs of the left hand
 *   and the right knee, and of the right hand and the left knee, within 10 % of
 *   a cycle of each other (the issue's diagonal pattern).
 * - every other floor action (`floorActionCases`).
 * Parameter bodies: The sweep bodies; `m-average` when absent.
 * Returns: The cases.
 */
export function* floorCases(
  bodies: readonly string[] = ["m-average"],
): Iterable<IMotionCaptureCase> {
  const out: IMotionCaptureCase[] = [];
  function TRUNK(b: string): boolean {
    return b === "hips" || b === "spine" || b === "chest" || b === "upperChest";
  }
  for (const id of bodies) {
    const who: FamilyCaseKit.IBody = FamilyCaseKit.body(id);
    const suffix: string = bodies.length === 1 ? "" : `-${id}`;

    for (const position of ["supine", "prone", "lateralLeft"] as const) {
      const params: IAutoMovieMotionHumanLieDown.IParams = { kind: position };
      const performance: IAutoMovieMotionHumanPerformance.IView =
        FamilyCaseKit.perform(
          "floor",
          [{ subject: "a", body: who.body }],
          AutoMovieMotionHumanChain.subject("a").play({
            name: "lieDown",
            template: AutoMovieMotionHumanFloor.lieDown,
            params,
          }).node,
        );
      const settled: number = FamilyCaseKit.event(performance, "settled");
      const lowestAll: ReturnType<typeof FamilyCaseKit.prepareLowest> =
        FamilyCaseKit.prepareLowest(performance, who.body, "a", () => true);
      const lowestTrunk: ReturnType<typeof FamilyCaseKit.prepareLowest> =
        FamilyCaseKit.prepareLowest(performance, who.body, "a", TRUNK);
      let deepest: number = Infinity;
      for (let t: number = 0; t <= performance.end + 1e-9; t += 1 / 24)
        deepest = Math.min(deepest, lowestAll(t));
      out.push({
        name: `floor-lie-${position}${suffix}`,
        times: FamilyCaseKit.times(performance, 0.3, [[settled, "settled"]]),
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
          FamilyCaseKit.band(
            "trunk on the floor at settled",
            lowestTrunk(settled),
            -0.01,
            0.015,
            "mm",
          ),
        ],
      });
    }

    {
      const params: IAutoMovieMotionHumanCrawl.IParams = { count: 3 };
      const performance: IAutoMovieMotionHumanPerformance.IView =
        FamilyCaseKit.perform(
          "floor",
          [{ subject: "a", body: who.body }],
          AutoMovieMotionHumanChain.subject("a").play({
            name: "crawl",
            template: AutoMovieMotionHumanFloor.crawl,
            params,
          }).node,
        );
      const segment = performance.segments("a")[0]!;
      function timeOf(ratio: number): number {
        return segment.offset + ratio * segment.motion.end;
      }
      const bonesOf: ReturnType<typeof performance.bones> =
        performance.bones("a");
      // Each palm's socket place and its bone, prepared once.
      function preparePalm(
        side: AutoMovieHumanSide,
      ): (t: number) => IAutoMovieVector3 {
        const frame =
          who.body.surfaces.sockets[side === "left" ? "palmLeft" : "palmRight"];
        const place: ReturnType<
          typeof AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePlace
        > =
          AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
            frame,
          );
        const bone: number = AutoMovieCoreBoneIndex[frame.bone];
        return (t: number): IAutoMovieVector3 =>
          place(bonesOf(t)[bone]!).point;
      }
      const palms: Record<AutoMovieHumanSide, (t: number) => IAutoMovieVector3> =
        { left: preparePalm("left"), right: preparePalm("right") };
      const shanks: Record<
        AutoMovieHumanSide,
        ReturnType<typeof FamilyCaseKit.prepareLowest>
      > = {
        left: FamilyCaseKit.prepareLowest(
          performance,
          who.body,
          "a",
          (b) => b === "leftLowerLeg",
        ),
        right: FamilyCaseKit.prepareLowest(
          performance,
          who.body,
          "a",
          (b) => b === "rightLowerLeg",
        ),
      };
      let slip: IFloorCasesSlip = { value: 0, where: "none" };
      const height: IFloorCasesKnee = {
        low: Infinity,
        high: -Infinity,
      };
      for (const c of segment.motion.contacts) {
        if (c.part !== "leftHand" && c.part !== "rightHand") continue;
        const side: AutoMovieHumanSide =
          c.part === "leftHand" ? "left" : "right";
        const anchor: IAutoMovieVector3 = palms[side](timeOf(c.start));
        for (
          let t: number = timeOf(c.start);
          t <= timeOf(c.end) + 1e-9;
          t += 1 / 24
        ) {
          const p: IAutoMovieVector3 = palms[side](t);
          const drift: number = Math.hypot(p.x - anchor.x, p.z - anchor.z);
          if (drift > slip.value)
            slip = { value: drift, where: `${side} at ${t.toFixed(2)} s` };
          height.low = Math.min(height.low, p.y);
          height.high = Math.max(height.high, p.y);
        }
      }
      const knee: IFloorCasesKnee = {
        low: Infinity,
        high: -Infinity,
      };
      for (const side of ["left", "right"] as const)
        for (let k: number = 1; k <= 3; k++) {
          const t: number =
            k === 3
              ? FamilyCaseKit.event(performance, `${side}KneeTouchdown${k}`) +
                0.1
              : (FamilyCaseKit.event(performance, `${side}KneeTouchdown${k}`) +
                  FamilyCaseKit.event(
                    performance,
                    `${side}KneeLiftoff${k + 1}`,
                  )) /
                2;
          const low: number = shanks[side](t);
          knee.low = Math.min(knee.low, low);
          knee.high = Math.max(knee.high, low);
        }

      // Displayed lift-offs: the first frame each limb rises 10 mm.
      const period: number =
        FamilyCaseKit.event(performance, "leftHandLiftoff3") -
        FamilyCaseKit.event(performance, "leftHandLiftoff2");
      function rises(limb: FloorCasesRisesLimb, k: number): number {
        const planned: number = FamilyCaseKit.event(
          performance,
          `${limb}Liftoff${k}`,
        );
        const side: AutoMovieHumanSide = limb.startsWith("left")
          ? "left"
          : "right";
        for (
          let t: number = planned - 0.25 * period;
          t <= planned + 0.25 * period;
          t += 1 / 120
        ) {
          const y: number = limb.endsWith("Hand")
            ? palms[side](t).y
            : shanks[side](t);
          if (y > 0.01) return t;
        }
        return Infinity;
      }
      const lag: number = Math.max(
        Math.abs(rises("leftHand", 2) - rises("rightKnee", 2)),
        Math.abs(rises("rightHand", 2) - rises("leftKnee", 2)),
      );
      out.push({
        name: `floor-crawl${suffix}`,
        times: FamilyCaseKit.times(performance, 0.25, [
          [FamilyCaseKit.event(performance, "down"), "down"],
        ]),
        performers: [FamilyCaseKit.figure(performance, who.man)],
        verdicts: [
          everydayVerdicts.within(
            "a ROM overshoot",
            everydayVerdicts.overshoot(performance, "a"),
            1e-6,
            "deg",
          ),
          {
            name: "planted palm slip",
            passed: slip.value <= 0.005,
            detail: `${(slip.value * 1000).toFixed(1)} mm (limit 5.0 mm), worst ${slip.where}`,
          },
          floorCaseSpan("planted palm height", height),
          floorCaseSpan("knee on the floor mid-stance", knee),
          {
            name: "diagonal lift-offs within 10 % of a cycle",
            passed: lag <= 0.1 * period,
            detail: `${((lag / period) * 100).toFixed(1)} % of ${period.toFixed(2)} s`,
          },
        ],
      });
    }
    // Release this body's performances before the next body is built.
    out.push(...floorActionCases(who, suffix));
    yield* out.splice(0);
  }
  yield* out;
}

/*
 * The alternatives of `FloorCasesRisesLimb`'s site.
 */
type FloorCasesRisesLimb = "leftHand" | "rightHand" | "leftKnee" | "rightKnee";

/*
 * The record of `IFloorCasesKnee`'s site.
 */
type IFloorCasesKnee = { low: number; high: number };

/*
 * The record of `IFloorCasesSlip`'s site.
 */
type IFloorCasesSlip = { value: number; where: string };
