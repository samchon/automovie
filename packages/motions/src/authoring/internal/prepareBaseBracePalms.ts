import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { joinHumanParts } from "../../internal/part-composition/joinHumanParts";
import { prepareHandReach } from "../../everyday/internal/prepareHandReach";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanPosture } from "../../posture/AutoMovieMotionHumanPosture";
import { HUMAN_MATERIAL_CONTACT_NORMAL } from "../../internal/material-contact/geometry/HUMAN_MATERIAL_CONTACT_NORMAL";
import { HUMAN_ARM_CLEARANCE_DIGITS } from "../../internal/arm-clearance/HumanArmClearance";
import { HumanHand } from "../../posture/internal/HumanHand";
import { prepareHumanMaterialContactBody } from "../../internal/material-contact/geometry/prepareHumanMaterialContactBody";
import { prepareHumanMaterialContactPoint } from "../../internal/material-contact/geometry/prepareHumanMaterialContactPoint";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { AutoMovieMotionHumanAuthoring } from "../AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBalance } from "../AutoMovieMotionHumanBalance";
import { AutoMovieMotionHumanBearing } from "../AutoMovieMotionHumanBearing";
import { AutoMovieMotionHumanFrame } from "../AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanHandFrame } from "../AutoMovieMotionHumanHandFrame";
import { admitBasePhaseSupport } from "./admitBasePhaseSupport";
import { prepareHumanBeneath } from "../../internal/reference-frames/prepareHumanBeneath";
import { readHumanFrameProp } from "../../internal/reference-frames/readHumanFrameProp";

const OPPOSITION: number = -Math.cos(
  (AutoMovieEngineFilmTolerance.SITE_ATTITUDE * Math.PI) / 180,
);

/** Bind the two stationary pads, then fit the palms on the lowered stance. */
export function prepareBaseBracePalms<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<Instant>,
  time: Instant,
  pads: NonNullable<IAutoMovieMotionHumanBase.IBrace<Instant>["palms"]>,
  set: number,
  correction: IAutoMovieMotionHumanBalance.Window,
): (stance: IAutoMovieMotionHumanPreparedPart) => IAutoMovieMotionHumanPreparedPart {
  const { body } = context;
  const end: number = phases.end;
  if (set >= end)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "time",
      value: set,
      reason: `the pads need a bearing interval after set at ${set} s`,
      fix: "put the set instant before the end of the phases",
    });
  if (pads.left.prop === pads.right.prop && pads.left.site === pads.right.site)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "palms",
      value: pads,
      reason: "both palms name the same pad",
      fix: "give each palm its own named pad",
    });
  if (context.carrier !== undefined || correction !== null)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "palms",
      value: pads,
      reason: "the palm bearings need a stationary held stance",
      fix: "brace from stationary foot plants with no active balance correction",
    });
  admitBasePhaseSupport(context, end);
  const contacts: readonly IBracePalm[] = (["left", "right"] as const).map(
    bind,
  );
  const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
    AutoMovieMotionHumanPosture.prepareDisplay(body, context.entry.pose);
  const bones: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    contacts.flatMap(
      ({ bones }: IBracePalm): readonly AutoMovieHumanoidBone[] => bones,
    ),
  );
  const balance: ReturnType<typeof AutoMovieMotionHumanBalance.prepareMeasure> =
    AutoMovieMotionHumanBalance.prepareMeasure(context);

  return (stance: IAutoMovieMotionHumanPreparedPart): IAutoMovieMotionHumanPreparedPart => {
    const lowered: IAutoMovieMotionHumanActionContext =
      AutoMovieMotionHumanAuthoring.over(context, [stance]);
    const bearings: IAutoMovieMotionHumanPreparedPart[] = contacts.map(
      ({ side, target }: IBracePalm): IAutoMovieMotionHumanPreparedPart =>
        AutoMovieMotionHumanBearing.bear(lowered, {
          phases,
          effector: { type: "hand", side, surface: "palm" },
          target,
          start: time,
          load: {
            type: "segments",
            segments: [`${side}LowerArm`, `${side}Hand`],
            share: 1,
          },
        }),
    );
    const held: IAutoMovieMotionHumanPosture = prepareHumanBeneath(
      AutoMovieMotionHumanAuthoring.over(lowered, bearings),
    )(set);
    const shown: IAutoMovieResolvedBones = bones(display(held));
    const certified: IAutoMovieMotionHumanPreparedPart[] = contacts.map(
      ({ side, check }: IBracePalm, index: number): IAutoMovieMotionHumanPreparedPart => {
        const material: IAutoMovieMotionHumanContactWindow.IMaterial = check(
          shown,
        );
        const bearing: IAutoMovieMotionHumanPreparedPart = bearings[index]!;
        return {
          ...bearing,
          contacts: bearing.contacts.map((window) =>
            window.part === `${side}Hand` && window.kind === "bear"
              ? { ...window, material }
              : window,
          ),
        };
      },
    );
    const { margin }: IAutoMovieMotionHumanBalance.IMeasured =
      balance({ posture: held });
    if (margin < 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: "palms",
        value: margin,
        feasible: { kind: "range", minimum: 0, maximum: null, unit: "m" },
        reason: `with both palms on their pads at ${set} s the centre of mass is outside the planted soles`,
        fix: "place the pads where the lowered stance can reach them while balanced",
      });
    return joinHumanParts([stance, ...certified]);
  };

  function bind(side: AutoMovieHumanSide): IBracePalm {
    const pad: IAutoMovieMotionHumanBase.IBracePad = pads[side];
    const axis: string = `palms.${side}`;
    const prop: IAutoMovieMotionHumanPropReader | undefined =
      readHumanFrameProp(context, pad.prop);
    if (
      context.entry.holds[side] !== undefined ||
      prop?.prop.fixed !== true ||
      prop.restsThrough?.(context.offset + end) !== true
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis,
        value: pad,
        reason: "a palm bearing needs a free hand and a fixture proven stationary through the hold",
        fix: "free the hand and name a stationary fixture in the performance",
      });
    const face: IAutoMovieMotionHumanFrame.IFace | null =
      AutoMovieMotionHumanFrame.prepareFace(context, pad)(set);
    if (face === null)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis,
        value: pad,
        reason: "the named pad has no finite receiving face",
        fix: "give the pad a finite outline or positive width and depth",
      });
    const outward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      face.frame.rotation,
      HUMAN_MATERIAL_CONTACT_NORMAL,
    );
    const locate: ReturnType<typeof prepareHumanMaterialContactPoint> =
      prepareHumanMaterialContactPoint(face);
    const palm: ReturnType<typeof AutoMovieMotionHumanHandFrame.prepareOf> =
      AutoMovieMotionHumanHandFrame.prepareOf(body, side, "palm", "flat");
    const handBone: AutoMovieHumanoidBone = `${side}Hand`;
    const fingers: AutoMovieHumanoidBone[] = body.colliders.bones.filter(
      (bone: AutoMovieHumanoidBone): boolean =>
        bone.startsWith(side) && HUMAN_ARM_CLEARANCE_DIGITS.test(bone),
    );
    const identity: ReturnType<typeof AutoMovieEngineQuaternion.identity> =
      AutoMovieEngineQuaternion.identity();
    const localPalm: IAutoMovieMotionHumanHand.IFrame =
      HumanHand.prepareOffset(body, side, "palm", "flat")();
    // Leave room for the palm heel and fingers beyond the anatomical socket.
    const reach: ReturnType<ReturnType<typeof prepareHandReach>> =
      prepareHandReach(body, side, "palm", "flat")(context.entry.posture);
    const standoff: number = Math.max(0, reach(identity, localPalm.normal));
    const query: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeFaceContact> =
      AutoMovieEnginePhysics.preparePhysicalShapeFaceContact(
        { position: { x: 0, y: 0, z: 0 }, rotation: identity },
        face.outline,
      );
    const palmContact: ReturnType<typeof prepareHumanMaterialContactBody> =
      prepareHumanMaterialContactBody(body, [handBone], query);
    const fingerContact: ReturnType<typeof prepareHumanMaterialContactBody> =
      prepareHumanMaterialContactBody(body, fingers, query);
    return {
      side,
      bones: [handBone, ...fingers],
      target: {
        type: "offset",
        of: { type: "site", entity: pad.prop, site: pad.site },
        transform: { position: { x: 0, y: standoff, z: 0 }, rotation: identity },
      },
      check(shown: IAutoMovieResolvedBones): IAutoMovieMotionHumanContactWindow.IMaterial {
        const hand: IAutoMovieMotionHumanHand.IFrame = palm(shown);
        const bearing: ReturnType<typeof locate> = locate(hand.point);
        const gap: number =
          bearing === undefined ? Infinity : AutoMovieEngineVector3.length(bearing.point);
        const opposition: number = AutoMovieEngineVector3.dot(hand.normal, outward);
        const material: ReturnType<typeof palmContact> =
          palmContact(shown, face.frame);
        const digit: ReturnType<typeof fingerContact> =
          fingerContact(shown, face.frame);
        if (
          material === undefined ||
          gap > AutoMovieEngineFilmTolerance.SITE ||
          opposition > OPPOSITION ||
          material.clearance > AutoMovieEngineFilmTolerance.SITE ||
          Math.min(material.clearance, digit?.clearance ?? Infinity) <
            -AutoMovieEngineFilmTolerance.RIGID
        )
          throw new AutoMovieMotionHumanRefusal({
            kind: "reach",
            axis,
            value: pad,
            reason: `the displayed palm at ${set} s misses the pad outline or contact bounds (${gap} m along the face, normal dot ${opposition}, palm clearance ${material?.clearance ?? "off face"}, finger clearance ${digit?.clearance ?? "off face"})`,
            fix: "place and face the pad so the palm can lie flat on it from the planted stance",
          });
        return material;
      },
    };
  }
}

interface IBracePalm {
  side: AutoMovieHumanSide;
  bones: readonly AutoMovieHumanoidBone[];
  target: IAutoMovieMotionFrameTarget;
  check(shown: IAutoMovieResolvedBones): IAutoMovieMotionHumanContactWindow.IMaterial;
}
