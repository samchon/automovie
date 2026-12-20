import type {
  IAutoMovieMotionHumanOperate,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanWipe,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAffordance } from "../../primitives/affordance/AutoMovieMotionHumanAffordance";
import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanSurfaceTasks } from "../../templates/everyday/tasks/AutoMovieMotionHumanSurfaceTasks";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { householdActionCases } from "./householdActionCases";
import { type HouseholdPlacements, householdPlacementCases } from "./householdPlacementCases";
import { householdWorkCases } from "./householdWorkCases";
import { everydayVerdicts } from "./internal/everydayVerdicts";
import { prepareMotionCaseSocket } from "./internal/prepareMotionCaseSocket";

/** Each placement is independent of the remaining work and care rows. */
export function* householdCases(
  bodies: readonly string[] = ["m-average"],
  only?: (name: string) => boolean,
  stage?: HouseholdPlacements,
): Iterable<IMotionCaptureCase> {
  yield* householdPlacementCases(bodies, only, stage);
  yield* householdOtherCases(bodies, only);
}

/*
 * Capture cases of the household family, from quiet standing with the right
 * hand, at a counter 225 mm below the elbow (Li, Chang and Zhang 2024's
 * preferred band of 200 to 250 mm):
 *
 * - `household-wipe`: three circles wiping the counter;
 * - `household-drawer-wipe`: a composed task, a drawer under the counter pulled
 *   0.15 m open, which stops its handle short of the thighs, then the counter
 *   wiped;
 * - the household actions' rows (`householdActionCases`);
 * - the work and care rows (`householdWorkCases`).
 *
 * Every case reports foot slip at most 5 mm and no range-of-motion overshoot,
 * and that from `strokeStart` to `strokeEnd` of the wipe the palm socket lies
 * within -10 to +10 mm of the counter's top and within 10 mm of the wipe's
 * circle's rim (provisional bounds at decision 11's accuracy).
 * Parameter bodies: The sweep bodies; `m-average` when absent.
 * Parameter only: Select by full case name before planning the performance.
 * Returns: The cases.
 */
export function* householdOtherCases(
  bodies: readonly string[] = ["m-average"],
  only?: (name: string) => boolean,
): Iterable<IMotionCaptureCase> {
  for (const id of bodies) {
    const who: FamilyCaseKit.IBody = FamilyCaseKit.body(id);
    const suffix: string = bodies.length === 1 ? "" : `-${id}`;
    const m = who.body.measure;
    const top: number = m.shoulderHeight - m.upperArm - 0.225;
    const centre: IAutoMovieVector3 = { x: -0.15, y: top, z: 0.4 };
    const wiping: IAutoMovieMotionHumanWipe.IParams = {
      on: { kind: "point", at: centre, frame: "world" },
      count: 3,
    };
    const drawer: IAutoMovieMotionHumanOperate.IParams = {
      kind: {
        kind: "slider",
        at: {
          kind: "point",
          at: { x: -0.15, y: top - 0.12, z: 0.3 },
          frame: "world",
          normal: { x: 0, y: 0, z: -1 },
        },
        travel: 0.15,
      },
    };
    const chains: [string, AutoMovieMotionHumanChain][] = [
      [
        "wipe",
        AutoMovieMotionHumanChain.subject("a").play({
          name: "wipe",
          template: AutoMovieMotionHumanSurfaceTasks.wipe,
          params: wiping,
        }),
      ],
      [
        "drawer-wipe",
        AutoMovieMotionHumanChain.subject("a")
          .play({
            name: "operate",
            template: AutoMovieMotionHumanAffordance.operate,
            params: drawer,
          })
          .play({
            name: "wipe",
            template: AutoMovieMotionHumanSurfaceTasks.wipe,
            params: wiping,
          }),
      ],
    ];
    for (const [label, chain] of chains) {
      const name: string = `household-${label}${suffix}`;
      if (only !== undefined && !only(name)) continue;
      let performance: IAutoMovieMotionHumanPerformance.IView;
      try {
        performance = FamilyCaseKit.perform(
          "household",
          [{ subject: "a", body: who.body }],
          chain.node,
        );
      } catch (error: unknown) {
        yield FamilyCaseKit.refused(name, error);
        continue;
      }
      const segment = performance.segments("a").at(-1)!;
      function at(name: string): number {
        return (
          segment.offset +
          segment.motion.events.find((e) => e.name === name)!.time
        );
      }
      const from: number = at("strokeStart");
      const to: number = at("strokeEnd");
      const palm: ReturnType<typeof prepareMotionCaseSocket> =
        prepareMotionCaseSocket(who.body, performance, "a", "palmRight");
      const radius: number = m.forearm / 4;
      const frames: number = Math.ceil((to - from) * 24);
      let low: number = Infinity;
      let high: number = -Infinity;
      let path: number = 0;
      for (let frame: number = 0; frame <= frames; ++frame) {
        const p: IAutoMovieVector3 = palm(Math.min(from + frame / 24, to));
        const height: number = p.y - top;
        low = Math.min(low, height);
        high = Math.max(high, height);
        // Off the circle by how far the palm lies from its rim, level: the
        // path is timed along the circle, so only its place is judged.
        path = Math.max(
          path,
          Math.abs(Math.hypot(p.x - centre.x, p.z - centre.z) - radius),
        );
      }
      yield {
        name,
        times: FamilyCaseKit.times(performance, 0.25, [[from, "strokeStart"]]),
        performers: [FamilyCaseKit.figure(performance, who.man)],
        boxes: [
          {
            centre: { x: -0.15, y: top / 2, z: 0.6 },
            half: { x: 0.4, y: top / 2, z: 0.3 },
            color: 0x9aa4b0,
          },
        ],
        verdicts: [
          ...everydayVerdicts.standard(performance, "a"),
          {
            name: "palm on the counter while wiping",
            passed: low >= -0.01 && high <= 0.01,
            detail: `${(low * 1000).toFixed(1)} to ${(high * 1000).toFixed(1)} mm (band -10.0 to 10.0 mm)`,
          },
          everydayVerdicts.within(
            "palm on the planned circle",
            path,
            0.01,
            "mm",
          ),
        ],
      };
    }
    yield* householdActionCases(who, suffix, only);
    yield* householdWorkCases(who, suffix, only);
  }
}
