import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanEffectorChest,
  IAutoMovieMotionHumanEffectorElbow,
  IAutoMovieMotionHumanEffectorForearm,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPlacedAction,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionInterval,
  IAutoMoviePhysicalShape,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanJointTrack } from "../../internal/prepared-tracks/prepareHumanJointTrack";
import { prepareHumanPart } from "../../internal/action-preparation/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import {
  prepareHumanBearingTranslation,
} from "../group-contact/prepareHumanBearingTranslation";
import {
  shareHumanBearingTranslation,
} from "../group-contact/shareHumanBearingTranslation";
import {
  prepareAssembleHumanPosture,
} from "../body-kinematics/prepareAssembleHumanPosture";
import { prepareHumanColliderPlacement } from "../../internal/collider-placement/prepareHumanColliderPlacement";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import * as humanFrameScope from "../../internal/reference-frames/humanFrameScope";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";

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
): IAutoMovieMotionHumanPreparedPart {
  const { type } = effector;
  const side = type === "chest" ? undefined : effector.side;
  const { anchor, partner, phases } = props;
  if (props.role !== "lead" || props.holds.length !== 1 || hold.kind !== "bear")
    throw refusal("parameter", "holds[0].effector", effector, "a segment link is a single one-way bearing hold");
  if (type === "forearm" && effector.at !== undefined && effector.at !== 0.5)
    throw refusal("parameter", "holds[0].effector.at", effector.at, "the hold uses the measured forearm midpoint");
  if (hold.on.entity !== undefined && hold.on.entity !== partner)
    throw refusal("parameter", "holds[0].on.entity", hold.on.entity, "the receiving site belongs to the link's partner");
  if (side !== undefined && context.entry.holds[side] !== undefined)
    throw refusal("affordance", "holds[0].effector", context.entry.holds[side], "the linked arm already carries a prop");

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
    throw refusal("parameter", "holds[0].on.site", site, "the sternum hold needs the partner's upper back");
  const local: IAutoMovieHumanoidSurfaces.IFrame = context.body.surfaces.regions[region];
  const receiving: IAutoMovieHumanoidSurfaces.IFrame = other.body.surfaces.regions[site];
  if (!Object.hasOwn(other.body.surfaces.regions, site) ||
      other.body.rest[AutoMovieEngineBoneIndex[receiving.bone]] === undefined ||
      (type === "chest" && receiving.bone !== "chest"))
    throw refusal("affordance", "holds[0].on.site", site, "the partner has no such material region");
  if (local.bone !== part || (side !== undefined && chain === undefined))
    throw refusal("affordance", "holds[0].effector", region, `the rig lacks the ${region} surface on its supporting segment`);

  const placed: IAutoMovieMotionHumanPlacedAction = readAnchor(context, anchor);
  const first: number = context.offset + start - placed.offset;
  const last: number = context.offset + end - placed.offset;
  if (placed.subject !== partner || context.offset + start < placed.entryTime ||
      context.offset + end > placed.end || last > placed.motion.end ||
      placed.motion.overlay === true || placed.motion.physical === true)
    throw refusal("base", "anchor", anchor, "the partner's placed action needs to cover the contact on the film clock");
  const beneath: readonly IAutoMovieMotionHumanPreparedPart[] = context.beneath ?? [];
  const partnerStill: boolean = stationary(placed.motion, first, last);
  const actorStill: boolean = beneath.every((part): boolean =>
    stationary(part, start, end),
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
  const sites: IBearingSites = { local, receiving, region, contact };
  if (!partnerStill || !actorStill)
    return movingBearing(context, other, placed, anchor!, type, sites, {
      actor: { start, end },
      partner: { start: first, end: last },
      film: {
        start: context.offset + contact.start * phases.end,
        end: context.offset + contact.end * phases.end,
      },
    });
  if (context.carrier !== undefined || (context.entry.from?.share ?? 1) < 1 ||
      context.entry.base.kind !== "standing")
    throw refusal("base", "holds[0].effector", effector, "the bearing performer needs an uncut, held standing base throughout the contact");
  if (type === "chest" && !holdsCompleteBase(beneath, context.entry.pose, start, end))
    throw refusal("base", "holds[0].effector", effector, "the sternum hold needs the root and entered joints held by the prepared base");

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
  verifyGround(context.body, bones, ownPlants, "holds[0].effector");
  verifyGround(other.body, partnerBones, partnerPlants, "anchor");
  verifyContact(context.body, other.body, bones, partnerBones, sites);

  // The chest follows the already verified stationary base without taking
  // ownership of any of its joint channels.
  const joints: readonly AutoMovieHumanoidBone[] = chain === undefined
    ? []
    : [chain.upper, chain.lower, chain.effector];
  return prepareHumanPart({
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
}

/** Equal world displacements keep every posed material point fixed in relative space. */
function movingBearing(
  context: IAutoMovieMotionHumanActionContext,
  other: IAutoMovieMotionHumanPerformerReader,
  placed: IAutoMovieMotionHumanPlacedAction,
  anchor: string,
  type: "elbow" | "forearm" | "chest",
  sites: IBearingSites,
  { actor, partner, film }: IBearingWindows,
): IAutoMovieMotionHumanPreparedPart {
  const beneath: readonly IAutoMovieMotionHumanPreparedPart[] = context.beneath ?? [];
  const own: IAutoMovieMotionHumanPreparedPosture.IRigidTranslation | undefined =
    context.carrier !== undefined || context.entry.from !== undefined || beneath.some(constrained)
      ? undefined
      : prepareHumanBearingTranslation(
          beneath.flatMap(({ tracks }) => tracks),
          actor,
          context.offset,
          context.entry.pose,
        );
  if (own === undefined)
    throw movingRefusal("holds[0].effector", context.subject, "the performer needs a complete unplanted base with fixed joints and a direct world translation");
  const theirs: IAutoMovieMotionHumanPreparedPosture.IRigidTranslation | undefined = constrained(
    placed.motion,
  )
    ? undefined
    : prepareHumanBearingTranslation(
        placed.motion.tracks,
        partner,
        placed.offset,
      );
  if (!shareHumanBearingTranslation(own, theirs))
    throw movingRefusal("anchor", anchor, "both prepared bodies need the same world displacement throughout the contact, using one affine or quadratic cell or matching minimum-jerk stops");

  const track: IAutoMovieMotionHumanPreparedPosture = {
    type: "posture",
    name: `meeting.link.${type}`,
    slot: 0,
    over: true,
    channels: [],
    driven: [],
    start: actor.start,
    end: actor.start,
    read: () => context.entry.posture,
    verifyDisplayed(prepareBones, span, translation): void {
      if (span.end < film.start || span.start > film.end) return;
      const displayed: IAutoMovieMotionHumanPreparedPosture.IRigidTranslation | undefined = translation?.(film);
      if (displayed === undefined)
        throw movingRefusal("holds[0].effector", context.subject, "the complete bearing base must display over the entire contact window");
      if (!shareHumanBearingTranslation(displayed, translation?.(film, anchor))) {
        if (!shareHumanBearingTranslation(own, displayed))
          throw movingRefusal("holds[0].effector", context.subject, "the placed bearing base changed its prepared world displacement");
        throw movingRefusal("anchor", anchor, "the placed performances must keep the same certified world displacement throughout the contact");
      }
      verifyContact(
        context.body,
        other.body,
        prepareBones()(film.start),
        other.prepareBones()(film.start),
        sites,
      );
    },
  };
  return prepareHumanPart({ tracks: [track], contacts: [sites.contact] });
}

function constrained(part: IAutoMovieMotionHumanPreparedPart): boolean {
  return (
    part.contacts.length !== 0 || part.inputs.length !== 0 ||
    part.limits.length !== 0 || part.forces.length !== 0
  );
}

function verifyContact(
  body: IAutoMovieMotionHumanBody,
  other: IAutoMovieMotionHumanBody,
  bones: IAutoMovieResolvedBones,
  partnerBones: IAutoMovieResolvedBones,
  { local, receiving, region }: IBearingSites,
): void {
  const a: IAutoMovieRigidTransform = humanFrameScope.prepareSurfaced(local)(
    bones[AutoMovieEngineBoneIndex[local.bone]]!,
  );
  const b: IAutoMovieRigidTransform = humanFrameScope.prepareSurfaced(receiving)(
    partnerBones[AutoMovieEngineBoneIndex[receiving.bone]]!,
  );
  const gap: number = AutoMovieEngineVector3.distance(a.position, b.position);
  const normalA: IAutoMovieVector3 = normal(a);
  const normalB: IAutoMovieVector3 = normal(b);
  const facing: number = AutoMovieEngineVector3.dot(normalA, normalB);
  if (gap > AutoMovieEngineFilmTolerance.SITE || !(facing < 0))
    throw refusal(
      "reach", "holds[0]", { gap, facing },
      `the displayed ${region} and target need coincident points and opposed normals (gap ${(gap * 1000).toFixed(3)} mm, normal dot ${facing.toFixed(4)})`,
    );
  checkMaterial(
    shapes(body, bones),
    shapes(other, partnerBones),
    local.bone,
    receiving.bone,
    a.position,
    b.position,
    normalA,
    normalB,
  );
}

interface IBearingSites {
  local: IAutoMovieHumanoidSurfaces.IFrame;
  receiving: IAutoMovieHumanoidSurfaces.IFrame;
  region: AutoMovieHumanoidRegion;
  contact: IAutoMovieMotionHumanPreparedContact;
}

interface IBearingWindows {
  actor: IAutoMovieMotionInterval;
  partner: IAutoMovieMotionInterval;
  film: IAutoMovieMotionInterval;
}

function readAnchor(
  context: IAutoMovieMotionHumanActionContext,
  anchor: string | undefined,
): IAutoMovieMotionHumanPlacedAction {
  if (anchor === undefined)
    throw refusal("participant", "anchor", anchor, "a segment hold needs the partner's earlier placed action");
  try {
    return context.action(anchor);
  } catch (error: unknown) {
    if (!(error instanceof Error)) throw error;
    throw refusal("participant", "anchor", anchor, error.message);
  }
}

function stationary(part: IAutoMovieMotionHumanPreparedPart, start: number, end: number): boolean {
  return part.inputs.length === 0 && part.limits.length === 0 &&
    part.tracks.every((track): boolean =>
      track.end <= start || track.start >= end ||
      (track.start <= start && track.end >= end &&
        track.weight === undefined && track.mask === undefined &&
        (track.type === "root"
          ? track.input === undefined && track.position.degree === 0 && track.rotation.degree === 0
          : track.type === "joint" && track.blend === "replace" && track.angles.degree === 0)));
}

function holdsCompleteBase(
  beneath: readonly IAutoMovieMotionHumanPreparedPart[],
  pose: IAutoMoviePose,
  start: number,
  end: number,
): boolean {
  let root: boolean = false;
  const joints: Set<AutoMovieHumanoidBone> = new Set();
  for (const { tracks } of beneath)
    for (const track of tracks) {
      if (track.start > start || track.end < end) continue;
      if (track.type === "root") root ||= track.blend !== "add";
      else if (track.type === "joint") joints.add(track.bone);
    }
  return root && pose.joints.every(({ bone }): boolean => joints.has(bone));
}

function verifyGround(
  body: IAutoMovieMotionHumanBody,
  bones: IAutoMovieResolvedBones,
  contacts: readonly Pick<IAutoMovieMotionHumanPreparedContact, "part" | "kind" | "support">[],
  axis: string,
): void {
  for (const [part, socket] of [
    ["leftFoot", "soleLeft"],
    ["rightFoot", "soleRight"],
  ] as const) {
    const plant = contacts.find(
      (contact): boolean => contact.part === part && contact.kind === "plant",
    );
    const support = plant?.support;
    const sole: IAutoMovieHumanoidSurfaces.IFrame = body.surfaces.sockets[socket];
    const bone = bones[AutoMovieEngineBoneIndex[sole.bone]];
    if (support?.kind !== "ground" || bone === undefined ||
        Math.abs(humanFrameScope.prepareSurfaced(sole)(bone).position.y - (support.height ?? 0)) > AutoMovieEngineFilmTolerance.SLIP)
      throw refusal("base", axis, part, "the displayed sole needs a continuous ground plant");
  }
}

function shapes(body: IAutoMovieMotionHumanBody, bones: IAutoMovieResolvedBones): IShape[] {
  const placed = prepareHumanColliderPlacement(body)(bones);
  if (placed.length !== body.colliders.segments.length || placed.length === 0)
    throw refusal("affordance", "holds[0]", body.skeleton.id, "the hold needs both displayed collision profiles");
  return placed.flatMap(
    ({ bone, pose, shapes }: IAutoMovieMotionHumanColliders.IPlaced): IShape[] =>
      shapes.map(
        (shape): IShape => ({
          bone,
          pose,
          shape,
          bounds: AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape)(pose),
        }),
      ),
  );
}

function checkMaterial(
  actor: readonly IShape[],
  partner: readonly IShape[],
  segment: AutoMovieHumanoidBone,
  target: AutoMovieHumanoidBone,
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  normalA: IAutoMovieVector3,
  normalB: IAutoMovieVector3,
): void {
  const site: number = AutoMovieEngineFilmTolerance.SITE;
  let contact: boolean = false;
  for (const left of actor)
    for (const right of partner) {
      const gap: number = Math.max(
        left.bounds.min.x - right.bounds.max.x,
        right.bounds.min.x - left.bounds.max.x,
        left.bounds.min.y - right.bounds.max.y,
        right.bounds.min.y - left.bounds.max.y,
        left.bounds.min.z - right.bounds.max.z,
        right.bounds.min.z - left.bounds.max.z,
      );
      const matching: boolean = left.bone === segment && right.bone === target;
      if (gap > (matching ? site : 0)) continue;
      const queryA: IShapeQuery = left.query ??= AutoMovieEnginePhysics.prepareShapeContact(left.shape);
      const queryB: IShapeQuery = right.query ??= AutoMovieEnginePhysics.prepareShapeContact(right.shape);
      const { distance } = AutoMovieEnginePhysics.readShapePairContact(
        queryA,
        queryB,
        left.pose,
        right.pose,
        [left.bounds, right.bounds],
      );
      if (!Number.isFinite(distance) || distance < -AutoMovieEngineFilmTolerance.SELF)
        throw refusal(
          "affordance", "holds[0]", { a: left.bone, b: right.bone, distance },
          `the displayed ${left.bone} and ${right.bone} have a ${(distance * 1000).toFixed(3)} mm signed gap outside the film bound`,
        );
      if (!contact && matching && distance <= site &&
          onSurface(queryA, left.pose, a, normalA) && onSurface(queryB, right.pose, b, normalB))
        contact = true;
    }
  if (!contact)
    throw refusal("affordance", "holds[0]", { segment, target }, "the named regions have no matching material contact");
}

function onSurface(query: IShapeQuery, pose: IAutoMovieRigidTransform, point: IAutoMovieVector3, outward: IAutoMovieVector3): boolean {
  const near = query.nearest(pose, point, point);
  return Math.abs(near.distance) <= AutoMovieEngineFilmTolerance.SITE &&
    AutoMovieEngineVector3.dot(near.normal, outward) > 0;
}

function normal(frame: IAutoMovieRigidTransform): IAutoMovieVector3 {
  return AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
    x: 0,
    y: 1,
    z: 0,
  });
}

function refusal(kind: AutoMovieMotionHumanRefusal["kind"], axis: string, value: unknown, reason: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind,
    axis,
    value,
    reason,
    fix: "stage the contacting regions on opposed material surfaces and keep their relative pose fixed",
  });
}

function movingRefusal(axis: string, value: unknown, reason: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "base",
    axis,
    value,
    reason,
    fix: "give both complete unplanted bases fixed joints and the same prepared world translation over the placed hold",
  });
}

interface IShape {
  bone: AutoMovieHumanoidBone;
  pose: IAutoMovieRigidTransform;
  shape: IAutoMoviePhysicalShape;
  query?: IShapeQuery;
  bounds: ReturnType<IShapeQuery["bounds"]>;
}

type IShapeQuery = ReturnType<typeof AutoMovieEnginePhysics.prepareShapeContact>;
