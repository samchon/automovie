import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionFrameTargetLink,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanPart } from "../../internal/action-preparation/prepareHumanPart";
import { prepareHumanRootTrack } from "../../internal/prepared-tracks/prepareHumanRootTrack";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { prepareExternalHumanFrame } from "../../internal/reference-frames/prepareExternalHumanFrame";

/**
 * Translate the displayed entry across its support and attach at contact.
 *
 * The translation retains the support-plane height as in
 * floor/internal/lieTogetherShifted.ts. The settled root keeps its transform
 * relative to the receiving bone, as in three.js 55ac1a2,
 * src/core/Object3D.js (Object3D.attach, MIT).
 */
export function prepareBaseNestle<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.INestle<Instant>,
  entered: IAutoMovieMotionHumanPreparedPart,
): IAutoMovieMotionHumanPreparedPart {
  const { phases, region, partner, partnerRegion }: IAutoMovieMotionHumanBase.INestle<Instant> = props;
  const start: number = phases.time(props.start);
  const end: number = phases.time(props.end);
  if (!(0 <= start && start < end && end <= phases.end))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "end",
      value: end,
      reason: "the slide needs a positive window within the action",
      fix: "place the end after the start within the phases",
    });
  if (partner === context.subject)
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "partner",
      value: partner,
      reason: "the receiving region must belong to another performer",
      fix: "name the partner carrying the receiving region",
    });
  const gap: number = AutoMovieMotionHumanRefusal.Bound.within(
    "gap",
    props.gap ?? 0,
    0,
    Infinity,
    "m",
  );
  const { body, entry }: IAutoMovieMotionHumanActionContext = context;
  const surface = body.surfaces.regions[region];
  const bone: AutoMovieHumanoidBone = surface.bone;
  const posed = body.poseResolution.prepareBones([bone]);
  const own: IAutoMovieVector3 =
    AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(surface)(
      posed.map(entry.pose)[AutoMovieEngineBoneIndex[bone]]!,
    );
  const partnerBone: AutoMovieHumanoidBone =
    context.performer(partner).body.surfaces.regions[partnerRegion].bone;
  const target: IAutoMovieMotionFrameTargetLink =
    { type: "link", entity: partner, link: partnerBone };
  const site: IAutoMovieMotionFrameTargetSite =
    { type: "site", entity: partner, site: partnerRegion };
  const receiving: IAutoMovieRigidTransform = prepareExternalHumanFrame(context, site).at(
    end,
  );
  const carrier: IAutoMovieRigidTransform = prepareExternalHumanFrame(context, target).at(
    end,
  );
  const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    receiving.rotation,
    UP,
  );
  const wanted: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    receiving.position,
    normal,
    gap,
  );
  const slide: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(wanted, own);
  if (Math.abs(slide.y) > AutoMovieEngineFilmTolerance.SITE)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "region",
      value: slide.y,
      reason: "the contact would lift the body off its support or drive it into it",
      fix: "stage the two regions at the same bearing height",
    });
  const opening: IAutoMovieVector3 = entry.pose.root?.translation ?? entry.posture.root;
  const rotation = entry.pose.root?.rotation ?? humanPostureHeading(entry.posture);
  const closed: IAutoMovieVector3 = AutoMovieEngineVector3.add(opening, {
    ...slide,
    y: 0,
  });
  const settled: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.prepareRelative(carrier)(
    {
      position: closed,
      rotation,
    },
  );
  return prepareHumanPart({
    ...entered,
    inputs: [...entered.inputs, { name: INPUT, target }],
    tracks: [
      ...entered.tracks,
      prepareHumanRootTrack({
        start,
        end,
        position: [
          { type: "stop", time: start, value: opening },
          { type: "stop", time: end, value: closed },
        ],
        rotation: [{ type: "stop", time: start, value: rotation }],
      }),
      prepareHumanRootTrack({
        start: end,
        end: phases.end,
        input: INPUT,
        position: [{ type: "stop", time: end, value: settled.position }],
        rotation: [{ type: "stop", time: end, value: settled.rotation }],
      }),
    ],
    contacts: [
      ...entered.contacts,
      {
        part: PARTS[bone] ?? (bone.startsWith("left") ? "leftHand" : "rightHand"),
        kind: "bear",
        region,
        start: end / phases.end,
        end: 1,
        support: {
          kind: "person",
          type: "region",
          subject: partner,
          region: partnerRegion,
        },
        load: 0,
      },
    ],
  });
}

const INPUT = "nestle.partner";
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const PARTS: Partial<Record<AutoMovieHumanoidBone, IAutoMovieMotionHumanPreparedPart["contacts"][number]["part"]>> = {
  head: "head",
  neck: "head",
  chest: "chest",
  upperChest: "chest",
  spine: "back",
  hips: "seat",
  leftShoulder: "leftUpperArm",
  rightShoulder: "rightUpperArm",
  leftUpperArm: "leftUpperArm",
  rightUpperArm: "rightUpperArm",
  leftLowerArm: "leftLowerArm",
  rightLowerArm: "rightLowerArm",
  leftHand: "leftHand",
  rightHand: "rightHand",
  leftUpperLeg: "leftUpperLeg",
  rightUpperLeg: "rightUpperLeg",
  leftLowerLeg: "leftLowerLeg",
  rightLowerLeg: "rightLowerLeg",
  leftFoot: "leftFoot",
  rightFoot: "rightFoot",
  leftToes: "leftFoot",
  rightToes: "rightFoot",
};
