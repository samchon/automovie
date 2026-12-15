import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  IAutoMovieComposition,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanGait } from "../../templates/locomotion/walking/AutoMovieMotionHumanGait";
import { AutoMovieMotionHumanJumping } from "../../templates/locomotion/walking/AutoMovieMotionHumanJumping";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { everydayVerdicts } from "./internal/everydayVerdicts";

/*
 * E1 cuts a walking stride into a jump that lands 0.9 m further along the
 * walk: a walk 3 m ahead is cut halfway, and the jump takes over there.
 *
 * It reports foot slip at most 5 mm and no range-of-motion overshoot, the
 * hips landing within 2 cm of the jump's mark (`to` places the root there),
 * and both feet clear of the floor at the apex.
 * Parameter who: The swept body's name.
 * Returns: The capture for the selected body.
 */
export function jumpCases(who: string): IMotionCaptureCase[] {
  const out: IMotionCaptureCase[] = [];
  const name: string = `jump-e1-${who}`;
  const { man, body }: FamilyCaseKit.IBody = FamilyCaseKit.body(who);
  function walk(): AutoMovieMotionHumanChain {
    return AutoMovieMotionHumanChain.subject("a")
      .play({
        name: "walk",
        template: AutoMovieMotionHumanGait.walk,
        params: { to: { x: 0, y: 0, z: 3 } },
      })
      .until({ type: "share", ratio: 0.5 });
  }
  function perform(
    composition: IAutoMovieComposition,
  ): IAutoMovieMotionHumanPerformance.IView {
    return FamilyCaseKit.perform("jump", [{ subject: "a", body }], composition);
  }
  // Where the cut leaves the walker: the jump's mark lies 0.9 m further on.
  const cut: IAutoMovieMotionHumanPerformance.IView | null =
    FamilyCaseKit.attempt(out, name, () => perform(walk().node));
  if (cut === null) return out;
  const leaving: IAutoMovieVector3 =
    cut.bones("a")(cut.end)[AutoMovieCoreBoneIndex.hips]!.worldPosition;
  const to: IAutoMovieVector3 = { x: leaving.x, y: 0, z: leaving.z + 0.9 };
  const performance: IAutoMovieMotionHumanPerformance.IView | null =
    FamilyCaseKit.attempt(out, name, () =>
      perform(
        walk().play({
          name: "jump",
          template: AutoMovieMotionHumanJumping.jump,
          params: { to },
        }).node,
      ),
    );
  if (performance === null) return out;
  const takeoff: number = FamilyCaseKit.event(performance, "takeoff");
  const apex: number = FamilyCaseKit.event(performance, "apex");
  const touchdown: number = FamilyCaseKit.event(performance, "touchdown");
  const settled: number = FamilyCaseKit.event(performance, "settled");
  const landed: IAutoMovieVector3 =
    performance.bones("a")(settled)[AutoMovieCoreBoneIndex.hips]!
      .worldPosition;
  const feet: (t: number) => number = FamilyCaseKit.prepareLowest(
    performance,
    body,
    "a",
    (bone: string): boolean => /^(left|right)(Foot|Toes)$/.test(bone),
  );
  const clear: number = feet(apex);
  out.push({
    name,
    times: FamilyCaseKit.times(performance, 0.25, [
      [takeoff, "takeoff"],
      [apex, "apex"],
      [touchdown, "touchdown"],
      [settled, "settled"],
    ]),
    performers: [FamilyCaseKit.figure(performance, man)],
    verdicts: [
      ...everydayVerdicts.standard(performance, "a", body),
      everydayVerdicts.within(
        "hips landed on the jump's mark",
        Math.hypot(landed.x - to.x, landed.z - to.z),
        0.02,
        "mm",
      ),
      {
        name: "both feet clear of the floor at the apex",
        passed: clear > 0,
        detail: `${(clear * 1000).toFixed(1)} mm`,
      },
    ],
  });
  return out;
}
