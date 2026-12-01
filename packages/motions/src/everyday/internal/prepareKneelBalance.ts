import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { solveHumanTrajectory } from "../../compose/internal/solveHumanTrajectory";
import { humanBalanceCentre } from "../../compose/internal/humanBalanceCentre";
import type { kneelKeys } from "./kneelKeys";
import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import { humanFootPivot } from "../../posture/internal/humanFootPivot";

/*
 * Resolve the fixed heading's initial centre and the middle of the planted
 * soles. Each moving phase follows its original target from its original start
 * through the last observable cubic interval.
 */
export function prepareKneelBalance(props: IInputs): Solver {
  const { body, standing, forward, feet, yaw, at, write }: IInputs = props;
  // How far along the step the trajectory stands at a time: going down it
  // goes from where the body stands to the step's end as the foot travels;
  // coming up it is back over the standing foot while the knee leaves the
  // floor, before the foot behind lifts.
  function ratio(t: number): number {
    const { phase, u }: ReturnType<typeof at> = at(t);
    return phase.from < phase.to
      ? phase.from === 0
        ? u
        : 1
      : phase.from === 2
        ? 1 - u
        : 0;
  }

  function centre(posture: IAutoMovieMotionHumanPosture): number {
    return AutoMovieEngineVector3.dot(
      humanBalanceCentre(body, posture),
      forward,
    );
  }
  // How far along the step a foot's sole stands, in metres.
  function soleAlong(side: AutoMovieHumanSide, foot: kneelKeys.IFoot): number {
    const point: ReturnType<typeof prepareHumanFootPoint> =
      prepareHumanFootPoint(body, side, "sole", foot.toes);
    return AutoMovieEngineVector3.dot(
      point(
        humanFootPivot(
          body,
          side,
          { type: "socket", socket: "mtp" },
          foot.at,
          foot.heading,
          foot.pitch,
        ),
      ),
      forward,
    );
  }
  const stood: number = centre(standing);
  const middle: number =
    (soleAlong("left", feet.left) + soleAlong("right", feet.right)) / 2;
  const trajectory: Solver = (
    from: number,
    to: number,
    start: number,
    through: number,
  ): Trajectory =>
    solveHumanTrajectory(
      {
        body,
        yaw,
        posture: (t: number, along: number): IAutoMovieMotionHumanPosture =>
          write(standing, t, along),
        target: (t: number): number => stood + (middle - stood) * ratio(t),
        from,
        to,
        start,
      },
      through,
    );
  return trajectory;
}
/*
 * A root offset in metres along the kneeling step.
 */
type Trajectory = (t: number) => number;

type Solver = (
  from: number,
  to: number,
  start: number,
  through: number,
) => Trajectory;
/*
 * The two neighbouring key numbers and the progress between them.
 */
interface IKeyPair {
  from: number;
  to: number;
}

interface IPhaseReading {
  phase: IKeyPair;
  u: number;
}

interface IInputs {
  body: IAutoMovieMotionHumanBody;
  standing: IAutoMovieMotionHumanPosture;
  forward: IAutoMovieVector3;
  feet: kneelKeys.IKey["feet"];
  yaw: number;
  at: (t: number) => IPhaseReading;
  write: (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
    along: number,
  ) => IAutoMovieMotionHumanPosture;
}
