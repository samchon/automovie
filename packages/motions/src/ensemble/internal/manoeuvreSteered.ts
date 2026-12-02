import { AutoMovieEngineGravity } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanCrowd,
  IAutoMovieMotionHumanEnsemble,
  IAutoMovieMotionHumanFormation,
  IAutoMovieMotionHumanFormationTrajectory,
  IAutoMovieMotionHumanManoeuvre,
  IAutoMovieVector3,
} from "@automovie/interface";


import { HumanCrowd } from "./HumanCrowd";
import { HumanManoeuvre } from "./HumanManoeuvre";
import { WALK_FROUDE } from "../../compose/locomotion/WALK_FROUDE";

/*
 * Each member's way to its new slot through the crowd's steering pass
 * (`HumanCrowd.steer`), the members walking from where they stand at the word:
 * the steered trajectory sampled every `STEERED` seconds, ending on the slot. The
 * pass runs for `SPAN` times the time the longest straight way takes at the
 * slowest member's walk, which leaves room to go round.
 */
export function manoeuvreSteered(
  ensemble: IAutoMovieMotionHumanEnsemble.IEnsemble,
  manoeuvre: IAutoMovieMotionHumanManoeuvre,
  walks: readonly HumanManoeuvre.IWalk[],
): IAutoMovieVector3[][] {
  const longest: number = Math.max(
    1e-3,
    ...walks.map((walk: HumanManoeuvre.IWalk): number =>
      Math.hypot(walk.end.at.x - walk.start.x, walk.end.at.z - walk.start.z),
    ),
  );
  const slowest: number = Math.min(
    ...ensemble.members.map(
      (m: IAutoMovieMotionHumanEnsemble.IMember): number =>
        Math.sqrt(
          WALK_FROUDE.normal *
            AutoMovieEngineGravity.STANDARD *
            m.body.measure.hipHeight,
        ),
    ),
  );
  const until: number =
    manoeuvre.time + (HumanManoeuvre.SPAN * longest) / slowest;
  const placed: IAutoMovieMotionHumanEnsemble.IEnsemble = {
    ...ensemble,
    members: walks.map(
      (walk: HumanManoeuvre.IWalk): IAutoMovieMotionHumanEnsemble.IMember => ({
        ...walk.member,
        place: { at: walk.start, yaw: walk.member.place.yaw },
      }),
    ),
  };
  const result: IAutoMovieMotionHumanCrowd.IResult = HumanCrowd.steer(placed, {
    goals: (m: IAutoMovieMotionHumanEnsemble.IMember): IAutoMovieVector3 =>
      walks[m.index]!.end.at,
    gait: manoeuvre.gait === "run" ? "run" : "walk",
    start: manoeuvre.time,
    end: until,
  });
  return result.frames.map(
    (
      frame: IAutoMovieMotionHumanFormationTrajectory,
      i: number,
    ): IAutoMovieVector3[] => {
      const way: IAutoMovieVector3[] = frame.samples
        .filter(
          (_: IAutoMovieMotionHumanFormation.ISample, k: number): boolean =>
            k %
              Math.max(
                1,
                Math.round(HumanManoeuvre.STEERED / HumanCrowd.STEP),
              ) ===
            0,
        )
        .map(
          (s: IAutoMovieMotionHumanFormation.ISample): IAutoMovieVector3 => ({
            x: s.x,
            y: 0,
            z: s.z,
          }),
        );
      return [...way, walks[i]!.end.at];
    },
  );
}
