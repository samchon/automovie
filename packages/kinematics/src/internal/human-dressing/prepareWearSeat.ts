import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionHumanCustodyWear as Wear,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IGoalContext } from "../human-goals/IGoalContext";
import { motionFailure } from "../motion/motionFailure";
import type { IWearSeat } from "./IWearSeat";
import { wearFrame } from "./wearFrame";

/**
 * Prepare the seat of a wearable on a bone of its wearer.
 *
 * @param turned Turn a seat whose attitude no author states about the way out of it.
 */
export function prepareWearSeat(
  context: IGoalContext,
  performer: string,
  previous: Reader.ICustody,
  target: Wear,
  via: string | undefined,
  time: number,
  release: number,
  turned: (seat: Frame) => Frame = (seat) => seat,
): IAutoMovieResult<IWearSeat, IAutoMovieCompilerFinding, null> {
  const { on, offset, seat } = target;
  const carrier: string = on.entity ?? performer;
  const rig = context.rigs.get(carrier);
  const name: string = on.type === "site" ? on.site : on.link;
  const bone: Bone | undefined = on.type === "site" ? rig?.sites.get(name)?.bone :
    Object.hasOwn(Index, name) ? name as Bone : undefined;
  if (!rig || !bone || !rig.parents.has(bone) || rig.sites.has(bone) || !context.actors.has(carrier))
    return motionFailure("motion.dressing", "reference", name, "one measured wearer bone",
      "The attachment is missing or a site masks its carrier bone.");
  if (seat && offset) return motionFailure("motion.dressing", "conflict", name,
    "one seat or one local offset", "Two placements specify the same socket.");
  const socket = via === undefined ? undefined : context.props.sites.get(previous.prop)?.get(via);
  if (via !== undefined && !socket) return motionFailure("motion.dressing", "reference", via,
    "a measured prop socket", "The requested wear socket is absent.");
  const instant: Reader.IInstant = { filmSecond: time };
  const owner = context.base(performer, instant);
  if (!owner) return motionFailure("motion.dressing", "reference", performer,
    "a posed performer at seating", "The placement has no entry frame.");
  const anchor = wearFrame(context, owner, instant, { type: "link", entity: carrier, link: bone }, previous);
  if (!anchor.success) return anchor;
  const surface = on.type === "link" ? anchor : wearFrame(context, owner, instant, on, previous);
  if (!surface.success) return surface;
  const explicit = seat && wearFrame(context, owner, instant, seat, previous);
  if (explicit && !explicit.success) return explicit;
  const destination: Frame = surface.value;
  // With no authored orientation the two outward normals oppose one another.
  const goal: Frame = explicit ? explicit.value : offset ? Rigid.prepareCompose(destination)(offset) : turned({
    position: destination.position, rotation: Q.multiply(destination.rotation, { x: 0, y: 0, z: 1, w: 0 }),
  });
  const landing: Frame = socket ? Rigid.prepareParent(socket)(goal) : goal;
  // Capture the placement once, in the new parent's coordinates. three.js
  // 7817146 src/core/Object3D.js:899-920, test/unit/src/core/Object3D.tests.js:489-527.
  const frame: Frame = Rigid.prepareRelative(anchor.value)(landing);
  const index: number = Index[bone];
  for (let link: Bone | null | undefined = bone; link; link = rig.parents.get(link)) {
    if (context.driven.get(carrier)?.get(link)?.some((span) => span.start <= release && span.end >= time))
      return motionFailure("motion.dressing", "service", link, "an independently posed carrier through release",
        "The seat reads an unresolved fitted limb.");
  }
  return { success: true, value: {
    carrier, bone, frame, landing, destination,
    at(sample, actor) {
      const wearer = actor.id === carrier ? actor : context.base(carrier, sample);
      const joint = wearer?.bones?.[index];
      return wearer && joint && Rigid.prepareCompose(Rigid.prepareCompose(wearer.root)(Rigid.bone(joint)))(frame);
    },
  } };
}
