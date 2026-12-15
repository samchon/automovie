import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanThrowObjectForm,
  IAutoMovieMotionHumanThrowObjectParams,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanDominance,
  AutoMovieMotionHumanFrame,
} from "../../primitives/human/authoring";
import { admitHumanEntryHeld } from "../action-entry/admitHumanEntryHeld";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import type { IHeldThrow } from "./IHeldThrow";
import { OBJECT_DELIVERY } from "./prepare-object-throw/OBJECT_DELIVERY";
import { prepareImplementThrow } from "./prepare-object-throw/prepareImplementThrow";
import { prepareHeldThrow } from "./prepareHeldThrow";

/** The prop's own origin, the point of it that passes the target. */
const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Throw what the hand holds (or a projectile from a held implement's working
 * point) at a screenplay target: the held delivery (`prepareHeldThrow`) or
 * implement lever delivery (`prepareImplementThrow`), with optional flight
 * attitude (`velocity`, `fixed`, `spin` or lever whole half-`turns`).
 */
export function prepareObjectThrow(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanThrowObjectParams>,
): ReturnType<typeof prepareHeldThrow> {
  const p: IAutoMovieMotionHumanThrowObjectParams = context.params;
  const style: NonNullable<IAutoMovieMotionHumanThrowObjectParams["style"]> =
    p.style ?? "overarm";
  if (!isKnownStyle(style))
    return refuseHumanMotion({
      kind: "parameter",
      axis: "style",
      value: style,
      feasible: { kind: "alternatives", values: Object.keys(OBJECT_DELIVERY) },
      reason: `the ${style} delivery has no release landmark, angle and clock`,
      fix: "choose one of the documented throwObject styles",
    });
  if (p.implement !== undefined)
    return prepareImplementThrow(context, style, p.implement);
  // The hand that holds the named prop, or the named hand; with neither, the
  // dominant hand and what it holds.
  const held: ReturnType<typeof admitHumanEntryHeld> | undefined =
    p.prop === undefined
      ? undefined
      : admitHumanEntryHeld(context, {
          prop: p.prop,
          ...(p.hand === undefined ? {} : { side: p.hand }),
          axis: "prop",
        });
  if (held?.success === false) return held;
  const side: AutoMovieHumanSide =
    held?.value ?? AutoMovieMotionHumanDominance.hand(context, p.hand);
  const prop: string | undefined = p.prop ?? context.entry.holds[side];
  if (prop === undefined)
    return refuseHumanMotion({
      kind: "affordance",
      axis: "prop",
      value: side,
      reason: `the ${side} hand holds nothing to throw`,
      fix: "take the prop up in the throwing hand first, or name the hand that holds it",
    });
  const target: ReturnType<typeof AutoMovieMotionHumanFrame.of> =
    AutoMovieMotionHumanFrame.of(context, {
      target: p.target,
      facing: "entry",
    });
  if (!target.success) return withContactWarnings(target, held);
  const at: ReturnType<typeof AutoMovieMotionHumanFrame.prepareAt> =
    AutoMovieMotionHumanFrame.prepareAt(context, { target: target.value });
  return withContactWarnings(
    prepareHeldThrow(context, {
      side,
      prop,
      point: ORIGIN,
      style,
      ...(p.angle === undefined ? {} : { elevation: p.angle }),
      ...(p.attitude === undefined ? {} : { attitude: p.attitude }),
      target(t: number): ReturnType<IHeldThrow["target"]> {
        const frame: ReturnType<typeof at> = at(t);
        return frame.success ? { ...frame, value: frame.value.position } : frame;
      },
    }),
    held,
    target,
  );
}

/** Whether a style is one of the documented `throwObject` delivery rows. */
function isKnownStyle(
  style: NonNullable<IAutoMovieMotionHumanThrowObjectParams["style"]>,
): style is IAutoMovieMotionHumanThrowObjectForm.Style {
  return Object.prototype.hasOwnProperty.call(OBJECT_DELIVERY, style);
}
