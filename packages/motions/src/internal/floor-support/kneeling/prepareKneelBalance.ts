import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootPivotPlacement } from "../../../posture/internal/prepareHumanFootPivotPlacement";
import { prepareHumanFootPoint } from "../../../posture/internal/prepareHumanFootPoint";
import { prepareHumanBalanceCentre } from "../../../compose/internal/prepareHumanBalanceCentre";
import { prepareHumanTrajectorySolver } from "../../../compose/internal/prepareHumanTrajectorySolver";
import type { IKneelFootKey } from "./IKneelFootKey";
import type { IKneelKey } from "./IKneelKey";
import type { KneelWriter } from "./KneelWriter";

/*
 * Resolve the fixed heading's initial centre and the middle of the planted
 * soles. Each moving phase follows its original target from its original start
 * through the last observable cubic interval.
 * Parameter props: The body, the standing posture, the heading, the soles' keys
 * and the clock's phase reader.
 * Returns: The landing's endpoint fit and the trajectory for the displayed
 * phases, bound to their respective body writers.
 */
export function prepareKneelBalance(props: IFixed): IKneelBalance {
  const { body, standing, forward, feet, yaw, at }: IFixed = props;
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

  const balanceCentre: ReturnType<typeof prepareHumanBalanceCentre> =
    prepareHumanBalanceCentre(body);
  const trajectory: ReturnType<typeof prepareHumanTrajectorySolver> =
    prepareHumanTrajectorySolver(body, yaw, balanceCentre);
  // How far along the step a foot's sole stands, in metres.
  function soleAlong(side: AutoMovieHumanSide, foot: IKneelFootKey): number {
    const point: ReturnType<ReturnType<typeof prepareHumanFootPoint>> =
      prepareHumanFootPoint(body, side, "sole")(foot.toes);
    return AutoMovieEngineVector3.dot(
      point(
        prepareHumanFootPivotPlacement(body, side, {
          type: "socket",
          socket: "mtp",
        })(foot.at, foot.heading, foot.pitch),
      ),
      forward,
    );
  }
  const stood: number = AutoMovieEngineVector3.dot(
    balanceCentre(standing),
    forward,
  );
  const middle: number =
    (soleAlong("left", feet.left) + soleAlong("right", feet.right)) / 2;
  function target(t: number): number {
    return stood + (middle - stood) * ratio(t);
  }
  return {
    landing: (write: KneelWriter, end: number): number =>
      trajectory.end({
        posture: (t: number) => write.prepare(standing, t),
        target,
        start: 0,
        end,
        startPosition: 0,
      }),
    trajectory: (write: KneelWriter): Solver =>
      (start, end, startPosition, through): Trajectory =>
        trajectory.prepare(
          {
            posture: (t: number) => write.prepare(standing, t),
            target,
            start,
            end,
            startPosition,
          },
          through,
        ),
  };
}

/*
 * A root offset in metres along the kneeling step.
 */
type Trajectory = (t: number) => number;

type Solver = (
  start: number,
  end: number,
  startPosition: number,
  through: number,
) => Trajectory;

interface IKneelBalance {
  landing: (write: KneelWriter, end: number) => number;
  trajectory: (write: KneelWriter) => Solver;
}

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

interface IFixed {
  body: IAutoMovieMotionHumanBody;
  standing: IAutoMovieMotionHumanPosture;
  forward: IAutoMovieVector3;
  feet: IKneelKey["feet"];
  yaw: number;
  at: (t: number) => IPhaseReading;
}
