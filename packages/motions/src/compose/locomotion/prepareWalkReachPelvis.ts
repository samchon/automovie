import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanWalkFoot,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepareHipJoints } from "../../posture/internal/prepareHipJoints";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import type { IWalkReachPelvis } from "./IWalkReachPelvis";
import { walkReachTurn } from "./walkReachTurn";

/*
 * Turn the pelvis toward its stances: no further than `TWIST` from each
 * claiming foot, a foot with its heel up taking the rest as a pivot turn;
 * feet turned further apart than that, in a stepping turn, hold it between
 * them, each by its claim.
 * Parameter body: The body.
 * Parameter root: The unconstrained root, world metres.
 * Parameter planned: The unconstrained heading, degrees.
 * Parameter hips: The pelvis joint's clinical angles, degrees.
 * Parameter feet: Each foot as scheduled.
 * Returns: The heading, the pivots and the hip joints under that root.
 */
export function prepareWalkReachPelvis(
  body: IAutoMovieMotionHumanBody,
): (
  root: IAutoMovieVector3,
  planned: number,
  hips: readonly [number, number, number],
  feet: Readonly<
    Record<AutoMovieHumanSide, IAutoMovieMotionHumanWalkFoot.IScheduled>
  >,
) => IWalkReachPelvis {
  const hipsOf: ReturnType<typeof prepareHipJoints> = prepareHipJoints(body);
  return (
    root: IAutoMovieVector3,
    planned: number,
    hips: readonly [number, number, number],
    feet: Readonly<
      Record<AutoMovieHumanSide, IAutoMovieMotionHumanWalkFoot.IScheduled>
    >,
  ): IWalkReachPelvis => {
    const { yaw, pivots }: Pick<IWalkReachPelvis, "yaw" | "pivots"> =
      walkReachTurn(planned, feet);
    return {
      yaw,
      pivots,
      hips: hipsOf(
        root,
        humanPostureHeading({ yaw, pitch: 0, roll: 0 }),
        hips,
      ),
    };
  };
}
