import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGestureStroke,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { humanFrameTurn } from "../../posture/internal/humanFrameTurn";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { prepareGestureStrokeUpright } from "./prepareGestureStrokeUpright";
import type { IGestureStrokeInput } from "./IGestureStrokeInput";
import type { IGestureStrokeBend } from "./IGestureStrokeBend";

/*
 * A hand's goal at a share of the stroke.
 * Parameter kind: The gesture.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Parameter cycles: Stroke cycles.
 * Returns: For the stroke share in [0, 1], 0 being the goal the preparation
 * reaches, and the instant's inputs, the goal.
 * For a gesture that moves no hand, or `point` without a
 * target.
 */
export function prepareGestureHand(
  kind: IAutoMovieMotionHumanGestureStroke.Kind,
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  cycles: number,
): (
  u: number,
  input: IGestureStrokeInput,
) => IAutoMovieMotionHumanGestureStroke.IHand {
  const upright: ReturnType<typeof prepareGestureStrokeUpright> =
    prepareGestureStrokeUpright(kind, body, side, cycles);
  const posed: boolean = TRUNK_POSED.includes(kind);
  return (
    u: number,
    input: IGestureStrokeInput,
  ): IAutoMovieMotionHumanGestureStroke.IHand =>
    carried(upright(u, input), input, posed);
}

/*
 * A hand's goal in the heading frame, carried with the body's tilt and the
 * spine's bend.
 */
function carried(
  goal: IAutoMovieMotionHumanGestureStroke.IHand,
  input: IGestureStrokeInput,
  posed: boolean,
): IAutoMovieMotionHumanGestureStroke.IHand {
  // A place of the air is named in the body's heading frame; a body not
  // upright carries it with its upper trunk. A tilt of the whole posture
  // (a prone swimmer, a leaning rider) turns the goal about the root by the
  // posture's pitch and roll beyond its heading, read at every instant from
  // the posture alone. A bend of the spine (a trunk bent over a hand that
  // bears) moves the chest off the tilted trunk too, where the bent trunk
  // brought the head into the place (a wave over a braced hand, the head
  // 5.8 mm inside the waving hand): that bend is measured once per plan, on
  // the posture the gesture is entered on (`bend`), and carried in the
  // heading frame. Pointing and self-touch already read the posed trunk.
  if (posed) return goal;
  const heading: IAutoMovieQuaternion = humanPostureHeading(input.base);
  const tilt: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    heading,
    AutoMovieEngineQuaternion.inverse(humanFrameTurn(input.base.yaw)),
  );
  const bent: IGestureStrokeBend | undefined = input.bend;
  if (
    AutoMovieEngineQuaternion.angle(
      tilt,
      AutoMovieEngineQuaternion.identity(),
    ) < 1e-9 &&
    bent === undefined
  )
    return goal;
  const root: IAutoMovieVector3 = input.base.root;
  let point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    root,
    AutoMovieEngineQuaternion.rotateVector(
      tilt,
      AutoMovieEngineVector3.subtract(goal.point, root),
    ),
  );
  let rotation: IAutoMovieQuaternion | undefined =
    goal.rotation === undefined
      ? undefined
      : AutoMovieEngineQuaternion.multiply(tilt, goal.rotation);
  if (bent !== undefined) {
    const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(heading),
      AutoMovieEngineVector3.subtract(point, root),
    );
    point = AutoMovieEngineVector3.add(
      root,
      AutoMovieEngineQuaternion.rotateVector(
        heading,
        AutoMovieEngineVector3.add(
          bent.to,
          AutoMovieEngineQuaternion.rotateVector(
            bent.rotation,
            AutoMovieEngineVector3.subtract(local, bent.from),
          ),
        ),
      ),
    );
    if (rotation !== undefined)
      rotation = AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.multiply(heading, bent.rotation),
          AutoMovieEngineQuaternion.inverse(heading),
        ),
        rotation,
      );
  }
  return {
    ...goal,
    point,
    ...(rotation === undefined ? {} : { rotation }),
  };
}

/*
 * The gesture kinds whose hand goals read the posed trunk already.
 */
const TRUNK_POSED: readonly IAutoMovieMotionHumanGestureStroke.Kind[] = [
  "point",
  "touchFace",
  "pushGlasses",
  "scratchHead",
];
