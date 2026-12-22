import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieMotionContactFreedom as Freedom,
  IAutoMovieMotionFrameTarget as Target,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieQuaternion as Rotation,
  IAutoMovieResult as Result,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import { contactMotions } from "../human-goals/contactMotions";
import { goalFrame } from "../human-goals/goalFrame";
import type { IContactMotions } from "../human-goals/IContactMotions";
import type { IGoalContext } from "../human-goals/IGoalContext";
import { motionFailure } from "../motion/motionFailure";

/**
 * Read what a declared contact leaves open to a surface that follows a path.
 *
 * A normal that names a frame is taken from that frame into the surface, as the
 * surface lies where the path begins. A turn about the normal keeps the normal,
 * so it stays the same line of the surface for as long as the contact lasts.
 *
 * @param props.surface The surface in the hand bone.
 * @param props.laid The attitude of the surface in the world.
 */
export function traceContact(props: {
  readonly context: IGoalContext;
  readonly row: Reader.IAction;
  readonly contact: Freedom;
  readonly frame: Target;
  readonly path: Frame;
  readonly surface: Frame;
  readonly laid: Rotation;
  readonly instant: Reader.IInstant;
  readonly owner: Reader.ISubject;
}): Result<IContactMotions, Finding, null> {
  const { context, row, contact, frame, path, surface, laid, instant, owner } = props;
  let freedom: Freedom = contact;
  if (contact.type === "slab" && contact.of) {
    const named = contact.of === frame ? { success: true as const, value: path } : goalFrame(context, contact.of, instant, owner);
    if (!named.success) return named;
    const { of: _, ...slab } = contact;
    freedom = { ...slab, normal: Q.rotateVector(Q.inverse(laid), Q.rotateVector(named.value.rotation, contact.normal)) };
  }
  const motions = contactMotions(freedom, surface);
  return motions ? { success: true, value: motions } : motionFailure("motion.trace", "service", contact.type,
    "a contact that stays on its point and turns about one line within ordered bounds",
    "The surface would roll or slide on the path, or its bounds are out of order.", [row.action, "contact"]);
}
