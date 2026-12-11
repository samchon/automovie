import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieJointPose,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorChest,
  IAutoMovieMotionHumanEffectorElbow,
  IAutoMovieMotionHumanEffectorForearm,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPlacedAction,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { prepareAssembleHumanPosture } from "../body-kinematics/prepareAssembleHumanPosture";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareHumanJointTrack } from "../prepared-tracks/prepareHumanJointTrack";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import type { IHumanMeetingBearingSites } from "./IHumanMeetingBearingSites";
import { holdsMeetingCompleteBase } from "./holdsMeetingCompleteBase";
import { meetingBearingRefusal } from "./meetingBearingRefusal";
import { prepareMovingMeetingBearing } from "./prepareMovingMeetingBearing";
import { readMeetingBearingAnchor } from "./readMeetingBearingAnchor";
import { stationaryMeetingBearing } from "./stationaryMeetingBearing";
import { verifyMeetingBearingContact } from "./verifyMeetingBearingContact";
import { verifyMeetingBearingGround } from "./verifyMeetingBearingGround";

/** Admit material bearing with the actors' relative pose held throughout. */
export function prepareHumanMeetingBearing<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanMeeting.ILink<Instant>,
  hold: IAutoMovieMotionHumanMeeting.ILinkHold,
  effector:
    | IAutoMovieMotionHumanEffectorChest
    | IAutoMovieMotionHumanEffectorElbow
    | IAutoMovieMotionHumanEffectorForearm,
  other: IAutoMovieMotionHumanPerformerReader,
  start: number,
  end: number,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const { type } = effector;
  const side = type === "chest" ? undefined : effector.side;
  const { anchor, partner, phases } = props;
  if (props.role !== "lead" || props.holds.length !== 1 || hold.kind !== "bear")
    return meetingBearingRefusal("parameter", "holds[0].effector", effector, "a segment link is a single one-way bearing hold");
  if (type === "forearm" && effector.at !== undefined && effector.at !== 0.5)
    return meetingBearingRefusal("parameter", "holds[0].effector.at", effector.at, "the hold uses the measured forearm midpoint");
  if (hold.on.entity !== undefined && hold.on.entity !== partner)
    return meetingBearingRefusal("parameter", "holds[0].on.entity", hold.on.entity, "the receiving site belongs to the link's partner");
  if (side !== undefined && context.entry.holds[side] !== undefined)
    return meetingBearingRefusal("affordance", "holds[0].effector", context.entry.holds[side], "the linked arm already carries a prop");

  const region: AutoMovieHumanoidRegion = type === "chest"
    ? "sternum"
    : `${type}${side === "left" ? "Left" : "Right"}`;
  const site: AutoMovieHumanoidRegion = hold.on.site as AutoMovieHumanoidRegion;
  const part: "chest" | "leftLowerArm" | "rightLowerArm" = side === undefined
    ? "chest"
    : `${side}LowerArm`;
  const chain = side === undefined
    ? undefined
    : context.body.chains[`${side}Arm`]?.chain;
  if (type === "chest" && site !== "upperBack")
    return meetingBearingRefusal("parameter", "holds[0].on.site", site, "the sternum hold needs the partner's upper back");
  const local: IAutoMovieHumanoidSurfaces.IFrame = context.body.surfaces.regions[region];
  const receiving: IAutoMovieHumanoidSurfaces.IFrame = other.body.surfaces.regions[site];
  if (!Object.hasOwn(other.body.surfaces.regions, site) ||
      other.body.rest[AutoMovieEngineBoneIndex[receiving.bone]] === undefined ||
      (type === "chest" && receiving.bone !== "chest"))
    return meetingBearingRefusal("affordance", "holds[0].on.site", site, "the partner has no such material region");
  if (local.bone !== part || (side !== undefined && chain === undefined))
    return meetingBearingRefusal("affordance", "holds[0].effector", region, `the rig lacks the ${region} surface on its supporting segment`);

  const anchorRead = readMeetingBearingAnchor(
    context,
    anchor,
  );
  if (!anchorRead.success) return anchorRead;
  const placed: IAutoMovieMotionHumanPlacedAction = anchorRead.value;
  const first: number = context.offset + start - placed.offset;
  const last: number = context.offset + end - placed.offset;
  if (placed.subject !== partner || context.offset + start < placed.entryTime ||
      context.offset + end > placed.end || last > placed.motion.end ||
      placed.motion.overlay === true || placed.motion.physical === true)
    return meetingBearingRefusal("base", "anchor", anchor, "the partner's placed action needs to cover the contact on the film clock", context.offset + start);
  const beneath: readonly IAutoMovieMotionHumanPreparedPart[] = context.beneath ?? [];
  const partnerStill: boolean = stationaryMeetingBearing(
    placed.motion,
    first,
    last,
  );
  const actorStill: boolean = beneath.every((part): boolean =>
    stationaryMeetingBearing(part, start, end),
  );
  const contact: IAutoMovieMotionHumanPreparedContact = {
    part,
    kind: "bear",
    region,
    load: 0,
    start: start / phases.end,
    end: end / phases.end,
    support: { kind: "person", type: "region", subject: partner, region: site },
  };
  const sites: IHumanMeetingBearingSites = {
    local,
    receiving,
    region,
    contact,
  };
  if (!partnerStill || !actorStill)
    return prepareMovingMeetingBearing(context, other, placed, anchor!, type, sites, {
      actor: { start, end },
      partner: { start: first, end: last },
      film: {
        start: context.offset + contact.start * phases.end,
        end: context.offset + contact.end * phases.end,
      },
    });
  if (context.carrier !== undefined || (context.entry.from?.share ?? 1) < 1 ||
      context.entry.base.kind !== "standing")
    return meetingBearingRefusal("base", "holds[0].effector", effector, "the bearing performer needs an uncut, held standing base throughout the contact", context.offset + start);
  if (type === "chest" && !holdsMeetingCompleteBase(beneath, context.entry.pose, start, end))
    return meetingBearingRefusal("base", "holds[0].effector", effector, "the sternum hold needs the root and entered joints held by the prepared base", context.offset + start);

  const pose: IAutoMoviePose = prepareAssembleHumanPosture(context.body)(
    prepareHumanBeneath(context, phases.end)(start),
  ).pose;
  const bones: IAutoMovieResolvedBones = preparePoseBones(context.body)(pose);
  const partnerBones: IAutoMovieResolvedBones = other.prepareBones()(
    context.offset + start,
  );
  const partnerPlants: readonly IAutoMovieMotionHumanPreparedContact[] =
    placed.motion.contacts.filter((contact): boolean =>
      contact.start * placed.motion.end <= first && contact.end * placed.motion.end >= last,
    );
  const ownPlants = beneath.length
    ? beneath.flatMap(({ contacts }) => contacts.filter((contact): boolean =>
        contact.start * phases.end <= start && contact.end * phases.end >= end,
      ))
    : context.entry.supports;
  const film = context.offset + start;
  const actorGround = verifyMeetingBearingGround(
    context.body,
    bones,
    ownPlants,
    "holds[0].effector",
    film,
  );
  if (actorGround !== undefined) return actorGround;
  const partnerGround = verifyMeetingBearingGround(other.body, partnerBones, partnerPlants, "anchor", film);
  if (partnerGround !== undefined) return partnerGround;
  const material = verifyMeetingBearingContact(
    context.body,
    other.body,
    bones,
    partnerBones,
    sites,
    film,
  );
  if (material !== undefined) return material;

  // The chest follows the already verified stationary base without taking
  // ownership of any of its joint channels.
  const joints: readonly AutoMovieHumanoidBone[] = chain === undefined
    ? []
    : [chain.upper, chain.lower, chain.effector];
  const value: IAutoMovieMotionHumanPreparedPart = prepareHumanPart({
    tracks: joints.map((bone): IAutoMovieMotionHumanPreparedTrack => {
      const angle: IAutoMovieJointPose | undefined = pose.joints.find(
        (joint) => joint.bone === bone,
      );
      return prepareHumanJointTrack({
        bone,
        start,
        end: props.end === undefined ? Infinity : end,
        angles: [
          {
            type: "stop",
            time: start,
            value: {
              x: angle?.flexion ?? 0,
              y: angle?.abduction ?? 0,
              z: angle?.twist ?? 0,
            },
          },
        ],
        blend: "replace",
      });
    }),
    contacts: [contact],
  });
  return { success: true, value };
}
