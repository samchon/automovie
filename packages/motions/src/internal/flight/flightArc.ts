import { AutoMovieEngineGravity } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { prepareHumanCurve } from "../prepared-tracks/prepareHumanCurve";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import { prepareHumanFrame } from "../reference-frames/prepareHumanFrame";
import { LAND_TOLERANCE } from "./LAND_TOLERANCE";
import { prepareArcRotation } from "./prepareArcRotation";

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
): IAutoMovieMotionHumanPreparedPart {
  const start: number = props.phases.time(props.start);
  const end: number = props.phases.time(props.end);
  if (end <= start)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "to",
      value: end,
      reason: `the arc ends at ${end.toFixed(3)} s, not after its take-off at ${start.toFixed(3)} s`,
      fix: "end the arc at an instant after its take-off",
    });
  const g: number = props.gravity ?? AutoMovieEngineGravity.STANDARD;
  if (g < 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "gravity",
      value: g,
      reason: "gravity's acceleration must not be negative",
      fix: "give standard gravity, or 0 for a coast",
    });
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
      throw new AutoMovieMotionHumanRefusal({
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
      });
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
  return prepareHumanPart({
    tracks: [
      {
        type: "root",
        start,
        end,
        position: {
          times: [start, end],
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
        rotation:
          parts.length !== 0
            ? prepareArcRotation(start, end, heading, beneath, parts)
            : prepareHumanCurve({
                type: "rotation",
                keys: [{ type: "stop", time: start, value: heading }],
              }),
      },
    ],
    events:
      props.land === undefined
        ? []
        : [{ name: "land", time: end }],
    ...(airborne ? { ends: { kind: "airborne" as const } } : {}),
  });
}
