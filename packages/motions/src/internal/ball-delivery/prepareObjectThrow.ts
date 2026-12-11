import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
  IAutoMovieMotionHumanThrowObjectParams,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanDominance,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanFrame,
} from "../../authoring";
import type { IStyledSportBallThrow } from "./IStyledSportBallThrow";
import { DELIVERY } from "./prepare-styled-sport-ball-throw/DELIVERY";
import { prepareHeldThrow } from "./prepareHeldThrow";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";

/** The prop's own origin, the point of it that passes the target. */
const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Throw what the hand holds at a screenplay target: the held delivery
 * (`prepareHeldThrow`) of the named prop, or of the one the throwing hand
 * holds, its origin passing through the target's place at the release second.
 */
export function prepareObjectThrow(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanThrowObjectParams>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, null> {
  const p: IAutoMovieMotionHumanThrowObjectParams = context.params;
  const style: NonNullable<IAutoMovieMotionHumanThrowObjectParams["style"]> =
    p.style ?? "overarm";
  if (!isPlanted(style))
    return refuseHumanMotion({
      kind: "parameter",
      axis: "style",
      value: style,
      feasible: { kind: "alternatives", values: Object.keys(DELIVERY) },
      reason: `the ${style} delivery has no release landmark, angle and clock to throw from (#4955)`,
      fix: "throw overarm, underarm or as a toss",
    });
  if (p.implement !== undefined)
    return refuseHumanMotion({
      kind: "parameter",
      axis: "implement",
      value: p.implement.prop,
      reason: "a throw from an implement's working point is not composed yet (#4955)",
      fix: "throw from the hand",
    });
  if (p.attitude !== undefined)
    return refuseHumanMotion({
      kind: "parameter",
      axis: "attitude",
      value: p.attitude,
      reason: "a thrown prop keeps its release rotation; a set attitude in flight is not composed yet (#4955)",
      fix: "omit the attitude",
    });
  // The hand that holds the named prop, or the named hand; with neither, the
  // dominant hand and what it holds.
  const side: AutoMovieHumanSide =
    p.prop === undefined
      ? AutoMovieMotionHumanDominance.hand(context, p.hand)
      : AutoMovieMotionHumanEntry.held(context, {
          prop: p.prop,
          ...(p.hand === undefined ? {} : { side: p.hand }),
          axis: "prop",
        });
  const prop: string | undefined = p.prop ?? context.entry.holds[side];
  if (prop === undefined)
    return refuseHumanMotion({
      kind: "affordance",
      axis: "prop",
      value: side,
      reason: `the ${side} hand holds nothing to throw`,
      fix: "take the prop up in the throwing hand first, or name the hand that holds it",
    });
  const target: IAutoMovieMotionFrameTarget = AutoMovieMotionHumanFrame.of(
    context,
    { target: p.target, facing: "entry" },
  );
  const at: (t: number) => IAutoMovieRigidTransform =
    AutoMovieMotionHumanFrame.prepareAt(context, { target });
  return prepareHeldThrow(context, {
    side,
    prop,
    point: ORIGIN,
    style,
    ...(p.angle === undefined ? {} : { elevation: p.angle }),
    target: (t: number): IAutoMovieVector3 => at(t).position,
  });
}

/** Whether a style is one of the planted deliveries with a release row. */
function isPlanted(
  style: NonNullable<IAutoMovieMotionHumanThrowObjectParams["style"]>,
): style is IStyledSportBallThrow["style"] {
  return Object.prototype.hasOwnProperty.call(DELIVERY, style);
}
