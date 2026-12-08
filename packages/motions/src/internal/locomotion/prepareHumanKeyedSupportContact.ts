import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanEffectorFoot,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareExternalHumanFrame } from "../reference-frames/prepareExternalHumanFrame";
import type { IHumanKeyedSupportContact } from "./IHumanKeyedSupportContact";
import type { IPrepareHumanKeyedSupportContactSurface as ISurface } from "./IPrepareHumanKeyedSupportContactSurface";
import { prepareHumanKeyedSupportContactOwner as owner } from "./prepareHumanKeyedSupportContactOwner";
import { prepareHumanKeyedSupportContactParameter as parameter } from "./prepareHumanKeyedSupportContactParameter";
import { prepareHumanKeyedSupportContactSurface as surface } from "./prepareHumanKeyedSupportContactSurface";

/** Bind an authored contact to the body's canonical region or sole socket. */
export function prepareHumanKeyedSupportContact<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanBase.ISupport<Instant>["phases"],
  contact: IAutoMovieMotionHumanBase.ISupportContact<Instant>,
  index: number,
): IHumanKeyedSupportContact {
  const start: number = contact.start === undefined
    ? 0
    : phases.time(contact.start);
  const end: number = contact.end === undefined
    ? phases.end
    : phases.time(contact.end);
  const lift: number = contact.lift ?? 0.05;
  const axis: string = `contacts[${index}]`;
  if (start < 0 || end <= start || end > phases.end)
    throw parameter(`${axis}.end`, end, "the support window must open before it closes inside the action", "give increasing instants inside the action");
  if (lift < 0)
    throw parameter(`${axis}.lift`, lift, "a swing lift must be nonnegative", "give a nonnegative clearance in metres");
  if (contact.friction !== undefined && contact.friction < 0)
    throw parameter(`${axis}.friction`, contact.friction, "the friction coefficient must be nonnegative", "give a nonnegative coefficient");
  const effector: IAutoMovieMotionHumanBase.ISupportEffector = contact.effector;
  const point: IAutoMovieMotionHumanEffectorFoot["point"] =
    effector.type === "foot" ? effector.point : undefined;
  if (point === "instep")
    throw parameter(`${axis}.effector.point`, point, "a support bears on the sole, ball, heel or toe, not the instep", "name a sole, ball, heel or toe point");
  const shaped: ISurface = surface(context, effector, axis);
  const wholeFoot: boolean = effector.type === "foot" &&
    (point === undefined || point === "sole");
  const socket: IAutoMovieMotionHumanPreparedContact["socket"] =
    effector.type !== "foot"
      ? undefined
      : point === undefined || point === "sole"
        ? { type: "point", point: shaped.frame.point }
        : point;
  if (contact.kind === "grip" && effector.type !== "hand")
    throw parameter(`${axis}.kind`, contact.kind, "only a hand can take a gripping support", "bear the body part or name the hand that grips");
  const read: ReturnType<typeof prepareExternalHumanFrame> = prepareExternalHumanFrame(
    context,
    contact.target,
  );
  const fixed: boolean = contact.target.type === "world";
  const frames: Map<number, IAutoMovieRigidTransform> = new Map();
  return {
    index,
    start,
    end,
    lift,
    friction: contact.friction,
    fixed,
    wholeFoot,
    frame: shaped.frame,
    at: (t: number): IAutoMovieRigidTransform => {
      const time: number = fixed ? 0 : t;
      const existing: IAutoMovieRigidTransform | undefined = frames.get(time);
      if (existing !== undefined) return existing;
      const frame: IAutoMovieRigidTransform = read.at(time);
      frames.set(time, frame);
      return frame;
    },
    window: {
      part: shaped.part,
      kind: contact.kind === "grip"
        ? "grip"
        : shaped.part === "seat"
          ? "seat"
          : effector.type === "foot"
            ? "plant"
            : "bear",
      start: start / phases.end,
      end: end / phases.end,
      support: owner(context, contact.target),
      ...(shaped.region === undefined ? {} : { region: shaped.region }),
      ...(socket === undefined ? {} : { socket }),
    },
  };
}
