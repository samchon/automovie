import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import {
  prepareExternalHumanFrame,
} from "../../internal/reference-frames/prepareExternalHumanFrame";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanKeyedSupportContact } from "./IHumanKeyedSupportContact";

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
  if (!(start >= 0 && end > start && end <= phases.end))
    throw parameter(`${axis}.end`, end, "the support window must open before it closes inside the action", "give increasing instants inside the action");
  if (!(lift >= 0 && Number.isFinite(lift)))
    throw parameter(`${axis}.lift`, lift, "a swing lift must be nonnegative", "give a nonnegative clearance in metres");
  if (contact.friction !== undefined && !(contact.friction >= 0 && Number.isFinite(contact.friction)))
    throw parameter(`${axis}.friction`, contact.friction, "the friction coefficient must be finite and nonnegative", "give a nonnegative coefficient");
  const effector: IAutoMovieMotionHumanBase.ISupportEffector = contact.effector;
  const shaped: ISurface = surface(context, effector, axis);
  const wholeFoot: boolean = effector.type === "foot" &&
    (effector.point === undefined || effector.point === "sole");
  const socket: IAutoMovieMotionHumanPreparedContact["socket"] =
    effector.type !== "foot"
      ? undefined
      : effector.point === undefined || effector.point === "sole"
        ? { type: "point", point: shaped.frame.point }
        : effector.point;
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

interface ISurface {
  part: IAutoMovieMotionHumanPreparedContact["part"];
  frame: IAutoMovieHumanoidSurfaces.IFrame;
  region?: AutoMovieHumanoidRegion;
}

function surface(
  context: IAutoMovieMotionHumanActionContext,
  effector: IAutoMovieMotionHumanBase.ISupportEffector,
  axis: string,
): ISurface {
  const { regions, sockets }: IAutoMovieHumanoidSurfaces.ISurfaces =
    context.body.surfaces;
  const side: "Left" | "Right" = "side" in effector && effector.side === "right"
    ? "Right"
    : "Left";
  function named(region: AutoMovieHumanoidRegion, part: ISurface["part"]): ISurface {
    return { region, part, frame: regions[region] };
  }
  switch (effector.type) {
    case "foot":
      return {
        part: `${effector.side}Foot`,
        frame: sockets[`${effector.point ?? "sole"}${side}`],
      };
    case "hand": {
      const name = effector.surface ?? "palm";
      if (name === "grip" || name === "fist")
        return { part: `${effector.side}Hand`, frame: sockets[`${name}${side}`] };
      return named(`${name}${side}`, `${effector.side}Hand`);
    }
    case "elbow":
      return named(`elbow${side}`, `${effector.side}LowerArm`);
    case "forearm":
      if (effector.at !== undefined && effector.at !== 0.5)
        throw parameter(`${axis}.effector.at`, effector.at, "this support uses the canonical forearm region", "use the forearm midpoint or a named region");
      return named(`forearm${side}`, `${effector.side}LowerArm`);
    case "shin":
      if (effector.at !== undefined && effector.at !== 0.7)
        throw parameter(`${axis}.effector.at`, effector.at, "this support uses the canonical shin region", "use the default shin point or a named region");
      return named(`shin${side}`, `${effector.side}LowerLeg`);
    case "knee":
      return named(`knee${side}`, `${effector.side}LowerLeg`);
    case "pelvis":
      return named(
        effector.point === "leftHip"
          ? "hipLeft"
          : effector.point === "rightHip"
            ? "hipRight"
            : "seat",
        "seat",
      );
    case "back":
      return named("upperBack", "back");
    case "chest":
      return named("sternum", "chest");
    case "head":
      return named(
        effector.point === "back" ? "headBack" : (effector.point ?? "forehead"),
        "head",
      );
    case "region":
      return named(
        effector.region,
        bodyPart(effector.region, regions[effector.region].bone),
      );
    case "held":
    case "worn":
      throw parameter(
        `${axis}.effector`,
        effector.type,
        "this support needs an anatomical point on the body",
        "use the part carrying the prop or bear through the prop separately",
      );
  }
}

function bodyPart(region: AutoMovieHumanoidRegion, bone: AutoMovieHumanoidBone): ISurface["part"] {
  if (bone === "hips") return /[Bb]ack|yoke|kidney/.test(region) ? "back" : "seat";
  if (bone === "spine" || bone === "chest" || bone === "upperChest")
    return /[Bb]ack|yoke|kidney/.test(region) ? "back" : "chest";
  if (bone === "head" || bone === "neck") return "head";
  const side: "left" | "right" = bone.startsWith("left") ? "left" : "right";
  if (bone.endsWith("Foot") || bone.endsWith("Toes")) return `${side}Foot`;
  if (bone.endsWith("UpperLeg")) return `${side}UpperLeg`;
  if (bone.endsWith("LowerLeg")) return `${side}LowerLeg`;
  if (bone.endsWith("LowerArm")) return `${side}LowerArm`;
  if (bone.endsWith("UpperArm") || bone.endsWith("Shoulder")) return `${side}UpperArm`;
  return `${side}Hand`;
}

function owner(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
): IAutoMovieMotionHumanPreparedContact["support"] {
  if (target.type === "offset" || target.type === "turn") return owner(context, target.of);
  if (target.type !== "root" && target.type !== "site" && target.type !== "link")
    return { kind: "ground" };
  const subject: string = target.entity ?? context.subject;
  try {
    context.performer(subject);
    return target.type === "site"
      ? {
          kind: "person",
          subject,
          type: "region",
          region: target.site as AutoMovieHumanoidRegion,
        }
      : {
          kind: "person",
          subject,
          type: "bone",
          bone: target.type === "link"
            ? target.link as AutoMovieHumanoidBone
            : "hips",
        };
  } catch (error: unknown) {
    if (!(error instanceof Error)) throw error;
    return target.type === "site"
      ? { kind: "prop", subject, point: target.site }
      : { kind: "prop", subject };
  }
}

function parameter(axis: string, value: unknown, reason: string, fix: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis,
    value,
    reason,
    fix,
  });
}
