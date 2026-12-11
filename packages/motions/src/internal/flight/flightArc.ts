import { AutoMovieEngineGravity } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { prepareHumanCurve } from "../prepared-tracks/prepareHumanCurve";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import { prepareHumanFrame } from "../reference-frames/prepareHumanFrame";
import { LAND_TOLERANCE } from "./LAND_TOLERANCE";
import { prepareArcRotation } from "./prepareArcRotation";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";

/**
 * The body's ballistic arc from `start` to `end`: the root moves as the
 * flying point does, from its place at take-off along
 * `v τ - g τ² / 2` (τ seconds since `start`), so the root keeps its offset
 * from that point. Without `velocity`, `v` is the projectile's from where
 * the body beneath holds the root at `start` to where it holds it at `end`,
 * so an arc into a hang base's stance, or down onto a landing stance, meets
 * the base exactly. The joints and limb goals stay as the body beneath
 * holds them. Use `rotate` to author a turn during flight.
 */
export function flightArc<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFlight.IArc<Instant>,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, IAutoMovieMotionHumanPreparedPart | null> {
  const start: number = props.phases.time(props.start);
  const end: number = props.phases.time(props.end);
  if (end <= start)
    return refuseHumanMotion({
      kind: "parameter",
      axis: "to",
      value: end,
      reason: `the arc ends at ${end.toFixed(3)} s, not after its take-off at ${start.toFixed(3)} s`,
      fix: "end the arc at an instant after its take-off",
    }, context.offset + end);
  const g: number = props.gravity ?? AutoMovieEngineGravity.STANDARD;
  if (g < 0)
    return refuseHumanMotion({
      kind: "parameter",
      axis: "gravity",
      value: g,
      reason: "gravity's acceleration must not be negative",
      fix: "give standard gravity, or 0 for a coast",
    }, context.offset + start);
  // The root at take-off and the take-off velocity, fixed once from the
  // body beneath: the velocity as given, or the projectile's from the root
  // there to where that body holds it at the arc's end.
  const beneath: (t: number) => IAutoMovieMotionHumanPosture =
    prepareHumanBeneath(context);
  const takeoff: IAutoMovieMotionHumanPosture = beneath(start);
  const origin: IAutoMovieVector3 = takeoff.root;
  const span: number = end - start;
  const halfGravity: number = g / 2;
  const v: IAutoMovieVector3 = props.velocity ?? projected();
  function projected(): IAutoMovieVector3 {
    const last: IAutoMovieVector3 = beneath(end).root;
    return {
      x: (last.x - origin.x) / span,
      y: (last.y - origin.y) / span + halfGravity * span,
      z: (last.z - origin.z) / span,
    };
  }
  let landing: IAutoMovieResult.IFailure<null, IAutoMovieMotionError> | undefined;
  if (props.land !== undefined) {
    const flying: IAutoMovieVector3 = prepareHumanFrame(
      context,
      props.takeoff ?? { type: "root" },
    )(beneath).at(start).position;
    const height: number = AutoMovieMotionHumanFrame.prepareAt(context, {
      target: props.land,
    })(end).position.y;
    const reached: number = flying.y + (v.y - halfGravity * span) * span;
    if (Math.abs(reached - height) > LAND_TOLERANCE)
      landing = refuseHumanMotion({
        kind: "reach",
        axis: "land",
        value: reached,
        feasible: {
          kind: "range",
          minimum: height - LAND_TOLERANCE,
          maximum: height + LAND_TOLERANCE,
          unit: "m",
        },
        reason: `the flying point comes down at ${reached.toFixed(3)} m when the arc ends, not on the landing at ${height.toFixed(3)} m`,
        fix: "size the arc's window from AutoMovieMotionHumanFlight.solve's duration",
      }, context.offset + end, { x: flying.x + v.x * span, y: reached, z: flying.z + v.z * span });
  }
  const heading: IAutoMovieQuaternion = humanPostureHeading(takeoff);
  const parts: readonly IAutoMovieMotionHumanPreparedPart[] =
    context.beneath ?? [];
  const airborne: boolean =
    start === 0 &&
    end === props.phases.end &&
    g > 0 &&
    props.velocity !== undefined &&
    props.land === undefined;
  const rotation: ReturnType<typeof prepareArcRotation> = parts.length !== 0 ? prepareArcRotation(start, end, heading, beneath, parts) : {
    success: true as const,
    value: prepareHumanCurve({ type: "rotation", keys: [{ type: "stop", time: start, value: heading }] }),
  };
  const errors: IAutoMovieMotionError[] = [
    ...(landing?.errors ?? []),
    ...(rotation.success ? [] : rotation.errors),
  ];
  const metadata: Pick<IAutoMovieResult<never, IAutoMovieMotionError>, "warnings"> =
    rotation.warnings === undefined ? {} : { warnings: rotation.warnings };
  if (rotation.value === null)
    return { success: false, value: null, errors, ...metadata };
  const complete: boolean = errors.length === 0;
  const through: number = rotation.success ? end : rotation.value.times.at(-1)!;
  const value: IAutoMovieMotionHumanPreparedPart = prepareHumanPart({
    tracks: [
      {
        type: "root",
        start,
        end: through,
        position: {
          times: [start, through],
          width: 3,
          degree: 3,
          // OpenStax University Physics, section 4.3, equations 4.19 and 4.22.
          // The cubic stores the exact quadratic with a zero cubic term.
          coefficients: [
            origin.x,
            v.x,
            0,
            0,
            origin.y,
            v.y,
            -halfGravity,
            0,
            origin.z,
            v.z,
            0,
            0,
          ],
        },
        rotation: rotation.value,
      },
    ],
    events:
      props.land === undefined || !complete
        ? []
        : [{ name: "land", time: end }],
    ...(airborne && complete ? { ends: { kind: "airborne" as const } } : {}),
  });
  return complete
    ? { success: true, value, ...metadata }
    : { success: false, value, errors, ...metadata };
}
