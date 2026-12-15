import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { readHumanPropBinding } from "../human-performance-reading/readHumanPropBinding";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";

/** Admit a held portable drag-free spherical basketball with a centred grip. */
export function basketballSphere(
  context: IAutoMovieMotionHumanActionContext,
  prop: string,
): IAutoMovieResult<IAutoMoviePhysicalShapeSphere, IAutoMovieMotionError, null> {
  const bound: ReturnType<typeof readHumanPropBinding> = readHumanPropBinding(
    context,
    prop,
  );
  if (!bound.success) return bound;
  const reader: typeof bound.value = bound.value;
  const held: boolean =
    reader.holderAt === undefined
      ? Object.values(context.entry.holds).includes(prop)
      : reader.holderAt(context.offset)?.subject === context.subject;
  if (!held)
    return refuseHumanMotion(
      {
        kind: "affordance",
        axis: "prop",
        value: prop,
        reason: "the performer must hold the spherical basketball at entry",
        fix: "stage the ball in the performer's hand before the shot or layup",
      },
      context.entry.time,
    );
  const sphere: IAutoMoviePhysicalShapeSphere | undefined =
    AutoMovieMotionHumanCustody.rigidSphere(reader.prop, "grip");
  if (sphere === undefined)
    return refuseHumanMotion(
      {
        kind: "affordance",
        axis: "prop",
        value: prop,
        reason:
          "the court release requires a portable drag-free sphere with a centred grip site",
        fix: "use a spherical court ball with a centred grip",
      },
      context.entry.time,
    );
  return { success: true, value: sphere };
}
