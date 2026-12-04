import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
  AutoMovieEngineKinematicsChains,
  AutoMovieEngineMath,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanDigit,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieHumanDigitGoal,
  IAutoMovieHumanLimbGoalAxisRange,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBox,
  IAutoMoviePhysicalShapeCapsule,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_GRIP_PAD } from "../../compose/internal/HUMAN_GRIP_PAD";
import type { IHumanGripPressed } from "../../compose/internal/IHumanGripPressed";
import { prepareHumanGripBones } from "../../compose/internal/prepareHumanGripBones";
import { prepareHumanGripChain } from "../../compose/internal/prepareHumanGripChain";
import { searchHumanArmPlannedAxis } from "../../compose/internal/searchHumanArmPlannedAxis";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../posture/internal/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { HUMAN_DIGIT_COUPLING } from "../../posture/internal/HUMAN_DIGIT_COUPLING";
import { HumanHand } from "../../posture/internal/HumanHand";
import { HumanHandShape } from "../../posture/internal/HumanHandShape";
import type { IHumanColliderPlacementPlaced } from "../../posture/internal/IHumanColliderPlacementPlaced";
import {
  prepareAlignHumanHandSurface,
} from "../../posture/internal/prepareAlignHumanHandSurface";
import { prepareFitHumanDigits } from "../../posture/internal/prepareFitHumanDigits";
import { prepareHumanColliderPlacement } from "../../posture/internal/prepareHumanColliderPlacement";
import { prepareHumanCollidersPlaced } from "../../posture/internal/prepareHumanCollidersPlaced";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareSolveHumanPinch } from "../../posture/internal/prepareSolveHumanPinch";
import { HumanPrehension } from "./HumanPrehension";

/*
 * One hand's two-item grip on the neutral wrist: an opposed thumb and index
 * pad pinch on the selected box, and the retained box stored on the ulnar side,
 * held against the palm by the ring and little fingers (in-hand
 * manipulation with stabilization: Exner 1992, "In-hand manipulation skills",
 * in Case-Smith and Pehoski, Development of Hand Skills in the Child, AOTA,
 * where the ulnar digits keep an object stored in the hand while the radial
 * digits work another).
 *
 * Every digit contact is the digit's pad, its surface region as the body
 * defines it, fitted by the digit fit (`HumanDigitFit`); the pad lies on the
 * phalanx's collider, so what the fit lays on a face is what the contact
 * measure (`measure`) reads touching it.
 *
 * The pinch is pad to pad (Napier 1956, J. Bone Joint Surg. 38-B:902, the
 * precision grip; Cutkosky 1989, IEEE Trans. Robot. Autom. 5:269): each pad is
 * fitted onto its face across the pinch's axis (`solveHumanPinch`),
 * and the box is then placed on the distal capsules as they were reached: its
 * faces on the two planes tangent to both capsules, whose normal is the one
 * direction square to both capsule axes, centred between the capsules, then
 * slid along the faces toward the fingertips past the rest of the hand and,
 * since it rests on a support until lifted, until the thumb and index stand
 * behind its face toward the fingertips. The pads open from closed to the
 * peak aperture for the width
 * (`HumanPrehension.aperture`), bisected until those planes lie the box's width
 * apart within the contact tolerance.
 *
 * The retained box lies against the palm in the distal palm at the ring and
 * little fingers' bases, its far face square to the palm. The ring pad is
 * fitted onto that face's half on its own side and lifted off it by the least
 * opening at which its distal phalanx clears the box, bisected as the pinch's
 * opening is, so it touches the face and passes into nothing: the palm and the
 * ring pad on opposed faces hold the box (`measure`'s `retained`). The little
 * and middle fingers curl until each touches what it meets or its range ends,
 * tucked, passing into nothing.
 */
export function prepareSelectiveSetDownGrip(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  selected: prepareSelectiveSetDownGrip.IBox,
  retained: prepareSelectiveSetDownGrip.IBox,
): prepareSelectiveSetDownGrip.IGrip | undefined {
  const wristName: AutoMovieHumanoidBone = `${side}Hand`;
  const neutral: IAutoMoviePose = {
    skeleton: body.skeleton.id,
    root: null,
    joints: [],
  };
  const placeBones: ReturnType<typeof preparePoseBones> =
    preparePoseBones(body);
  const rest: IAutoMovieResolvedBones = placeBones(neutral);
  const placement: ReturnType<typeof prepareHumanColliderPlacement> =
    prepareHumanColliderPlacement(body);
  const restParts: readonly IHumanColliderPlacementPlaced[] = placement(rest);
  const fitDigits: ReturnType<typeof prepareFitHumanDigits> =
    prepareFitHumanDigits(body);
  const gripBones: ReturnType<typeof prepareHumanGripBones> =
    prepareHumanGripBones(side);
  const gripChain: ReturnType<typeof prepareHumanGripChain> =
    prepareHumanGripChain(body, side);
  const measureOf: ReturnType<typeof prepareSelectiveSetDownGrip.prepareMeasure> =
    prepareSelectiveSetDownGrip.prepareMeasure(body, side);
  const wrist: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.bone(
    rest[AutoMovieEngineBoneIndex[wristName]]!,
  );
  const flat: IAutoMoviePose = {
    ...neutral,
    joints: joints(HumanHandShape(side, "flat")),
  };
  const pinch: IPinch | undefined = opposedPads(body, side, selected, flat);
  if (pinch === undefined) return undefined;
  const pinchedPose: IAutoMoviePose = pinch.pose;
  // While the pinch works alone, the fingers that do not pinch tuck out of its
  // way into the fist, as a tip pinch keeps them: only the thumb and the index
  // take part (Feix et al. 2016, IEEE Trans. Hum.-Mach. Syst. 46(1):66, the
  // tip pinch's two virtual fingers; `HUMAN_GRIP_TUCKED`). Each curls to its own
  // range's end, so none reaches down toward the pinched item and the support
  // under it; where that fist would pass into the item, each curls only until
  // it meets it.
  const tuckChains: IAutoMovieCurlChainUntilContact.IChain[] = [
    gripChain("Middle"),
    gripChain("Ring"),
    gripChain("Little"),
  ];
  const curlTucked: ReturnType<
    typeof AutoMovieEngineKinematicsChains.prepareCurlChainUntilContact
  > = AutoMovieEngineKinematicsChains.prepareCurlChainUntilContact({
    skeleton: body.skeleton,
    chains: tuckChains,
    topology: body.topology,
    resolution: body.poseResolution,
    jointAxes: AutoMovieEngineHumanoidJointAxes,
    restFrames: AutoMovieEngineHumanoidRestFrame,
  });
  function tuck(
    colliders: IAutoMovieCurlChainUntilContact.ICollider[],
  ): IAutoMovieCurlChainUntilContact.IResult {
    return curlTucked(pinch!.pose, colliders);
  }
  const fist: IAutoMovieCurlChainUntilContact.IResult = tuck([]);
  const tucked: IAutoMovieCurlChainUntilContact.IResult = measureOf(
    placeBones(fist.pose),
  ).clear(selected, pinch.frame)
    ? fist
    : tuck([{ frame: pinch.frame, shape: selected }]);
  const ulnarBones: readonly AutoMovieHumanoidBone[] = [
    ...gripBones("Middle"),
    ...gripBones("Ring"),
    ...gripBones("Little"),
  ];

  const palmBody: IHumanColliderPlacementPlaced | undefined = restParts.find(
    (p): boolean => p.bone === wristName,
  );
  if (palmBody === undefined) return undefined;
  const palm: IAutoMovieMotionHumanHand.IFrame = HumanHand.prepareOffset(
    body,
    side,
    "palm",
    "flat",
  )();
  const inWrist: ReturnType<typeof AutoMovieEngineRigidTransform.prepareRelative> =
    AutoMovieEngineRigidTransform.prepareRelative(wrist);
  function base(digit: "Index" | "Ring" | "Little"): IAutoMovieVector3 {
    return inWrist(
      AutoMovieEngineRigidTransform.bone(
        rest[AutoMovieEngineBoneIndex[gripBones(digit)[0]!]]!,
      ),
    ).position;
  }
  // The little finger and the middle curl into the fist until each touches the
  // stored item or its range ends, tucked.
  const curlChains: IAutoMovieCurlChainUntilContact.IChain[] = [
    gripChain("Middle"),
    gripChain("Little"),
  ];
  // The distal palm at the ring and little fingers' bases, between them.
  const bases: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
    base("Ring"),
    base("Little"),
  )(0.5);
  // Across the palm toward the thumb: from the little finger's base to the
  // index finger's, square to the palm.
  const toIndex: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    base("Index"),
    base("Little"),
  );
  const radial: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.addScaled(
      toIndex,
      palm.normal,
      -AutoMovieEngineVector3.dot(toIndex, palm.normal),
    ),
  );
  // The palm and the ulnar pads take opposed side faces, and the box's own up
  // points across the palm toward the thumb: resting on the table at closure,
  // the box leaves the pinched one above it on the hand's radial side.
  const retainedRotation: IAutoMovieRigidTransform["rotation"] =
    prepareAlignHumanHandSurface({ normal: X, forward: Y })({
      normal: palm.normal,
      forward: radial,
    });
  const ringBones: readonly AutoMovieHumanoidBone[] = gripBones("Ring").filter(
    (
      value: AutoMovieHumanoidBone,
      at: number,
      list: readonly AutoMovieHumanoidBone[],
    ): boolean => list.indexOf(value) === at,
  );
  const ringPose = preparePoseBones(body, ringBones);
  const ringPlacement = prepareHumanCollidersPlaced(body, ringBones);
  const ringThickness: number =
    2 * prepareCapsule(restParts)(`${side}RingDistal`).radius;
  // The stored item's depth along the palm, a share from the palm's centre (0)
  // to the bases (1): the bases first, the distal palm the item is stored in
  // (Exner 1992), then toward the centre, coarse to fine nearest the bases
  // first (`searchHumanArmPlannedAxis`, the planner's own search), the
  // grip's own contacts (`measure`) the only judge; a finger shorter or
  // thinner than another reaches the item only nearer the palm's centre.
  const alongPalm: ReturnType<typeof AutoMovieEngineVector3.prepareLerp> =
    AutoMovieEngineVector3.prepareLerp(palm.point, bases);
  const atWrist: ReturnType<typeof AutoMovieEngineRigidTransform.prepareCompose> =
    AutoMovieEngineRigidTransform.prepareCompose(wrist);
  const inRetained: ReturnType<typeof AutoMovieEngineRigidTransform.prepareParent> =
    AutoMovieEngineRigidTransform.prepareParent(retained.transform);
  // The little finger and the middle curl into the fist until each touches the
  // stored item or its range ends, tucked; they do not reach toward the
  // pinched item, whose support lies below the pads (`measure` refuses a curl
  // that passes into either item).
  const curlStored: ReturnType<
    typeof AutoMovieEngineKinematicsChains.prepareCurlChainUntilContact
  > = AutoMovieEngineKinematicsChains.prepareCurlChainUntilContact({
    skeleton: body.skeleton,
    chains: curlChains,
    topology: body.topology,
    resolution: body.poseResolution,
    jointAxes: AutoMovieEngineHumanoidJointAxes,
    restFrames: AutoMovieEngineHumanoidRestFrame,
  });
  const storedAt = (
    depth: number,
    acrossPalm: number,
  ): prepareSelectiveSetDownGrip.IGrip | undefined => {
    const stored: IAutoMovieVector3 = alongPalm(depth);
    const pocket: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      stored,
      radial,
      acrossPalm,
    );
    const withPalm: IAutoMovieRigidTransform | undefined = touchPalm(
      atWrist(inRetained({ position: pocket, rotation: retainedRotation })),
      AutoMovieEngineQuaternion.rotateVector(wrist.rotation, palm.normal),
      retained,
      palmBody,
      body.measure.hand,
    );
    if (withPalm === undefined) return undefined;
    const box: IAutoMovieRigidTransform =
      AutoMovieEngineRigidTransform.prepareCompose(withPalm)(
        retained.transform,
      );
    const out: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      box.rotation,
      X,
    );
    const across: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      box.rotation,
      Y,
    );
    const face: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      box.position,
      out,
      retained.halfExtents.x,
    );
    // The ring pad on the middle of the far face's half toward the thumb, its
    // own side. Find the exterior of the ring's solid at that face. The
    // nominal target can leave it short of the face, and an intermediate
    // phalanx can meet the box before the distal one.
    const spot: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      face,
      across,
      retained.halfExtents.y / 2,
    );
    function laid(opening: number): IAutoMoviePose {
      return fitDigits(pinchedPose, {
        [`${side}Ring`]: {
          point: AutoMovieEngineVector3.addScaled(spot, out, opening),
          normal: out,
          surface: "pad",
          contact: true,
        },
      } satisfies Partial<
        Record<AutoMovieHumanDigit, IAutoMovieHumanDigitGoal>
      >);
    }
    function sunk(opening: number): boolean {
      return ringPlacement(ringPose(laid(opening))).some(
        (part: IHumanColliderPlacementPlaced): boolean =>
          gap(part, withPalm!, retained) < 0,
      );
    }
    if (sunk(ringThickness)) return undefined;
    const held: IAutoMoviePose = laid(
      sunk(-ringThickness)
        ? exterior(sunk, -ringThickness, ringThickness)
        : -ringThickness,
    );
    const closed: IAutoMovieCurlChainUntilContact.IResult = curlStored(held, [
      { frame: withPalm, shape: retained },
    ]);
    const measure: prepareSelectiveSetDownGrip.IMeasure = measureOf(
      placeBones(closed.pose),
    );
    if (
      !measure.selected(selected, pinch.frame) ||
      !measure.retained(retained, withPalm) ||
      !measure.clear(selected, pinch.frame) ||
      !measure.clear(retained, withPalm) ||
      AutoMovieEnginePhysics.preparePhysicalShapePairDistance(
        selected,
        retained,
      )(pinch.frame, withPalm) <= prepareSelectiveSetDownGrip.CONTACT
    )
      return undefined;
    return {
      selected: inWrist(pinch.frame),
      retained: inWrist(withPalm),
      joints: angles(closed.pose.joints),
      tucked: angles(
        tucked.pose.joints.filter((joint: IAutoMovieJointPose): boolean =>
          ulnarBones.includes(joint.bone),
        ),
      ),
    };
  };
  function gripAt(
    depth: number,
  ): prepareSelectiveSetDownGrip.IGrip | undefined {
    // Prefer the centre line, then move across the palm up to the box's
      // width. A candidate must still touch the palm and the ring pad.
    let candidate: prepareSelectiveSetDownGrip.IGrip | undefined;
    for (const share of [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2, -2]) {
      candidate = storedAt(depth, share * retained.halfExtents.y);
      if (candidate !== undefined) break;
    }
    return candidate;
  }
  const depth: IAutoMovieHumanLimbGoalAxisRange = {
    from: 1,
    to: 0,
    resolution:
      prepareSelectiveSetDownGrip.CONTACT /
      AutoMovieEngineVector3.distance(palm.point, bases),
    unit: "share",
  };
  const first: prepareSelectiveSetDownGrip.IGrip | undefined = gripAt(
    depth.from,
  );
  return first ?? searchHumanArmPlannedAxis(depth, gripAt).trial;
}

export namespace prepareSelectiveSetDownGrip {
  export type IBox = IAutoMoviePhysicalShapeBox;

  /** A box held between the actual opposed pads, in the wrist's frame. */
  export function pinch(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    shape: IBox,
  ): Pick<IAutoMovieMotionHumanHand.IPinched, "joints" | "item"> | undefined {
    const fit = opposedPads(body, side, shape, {
      skeleton: body.skeleton.id,
      root: null,
      joints: joints(HumanHandShape(side, "flat")),
    });
    if (fit === undefined) return undefined;
    const wrist = `${side}Hand` as const;
    const shown = preparePoseBones(body, [wrist])(fit.pose)[
      AutoMovieEngineBoneIndex[wrist]
    ]!;
    const item = AutoMovieEngineRigidTransform.prepareRelative(
      AutoMovieEngineRigidTransform.bone(shown),
    )(fit.frame);
    const shaped: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const joint of fit.pose.joints)
      shaped[joint.bone] = [
        joint.flexion ?? 0,
        joint.abduction ?? 0,
        joint.twist ?? 0,
      ];
    return { item, joints: shaped };
  }

  export interface IGrip {
    selected: IAutoMovieRigidTransform;
    retained: IAutoMovieRigidTransform;
    joints: IAutoMovieMotionHumanPosture["joints"];

    /* The middle, ring and little fingers tucked while the pinch works alone. */
    tucked: IAutoMovieMotionHumanPosture["joints"];
  }

  export interface IMeasure {
    selected(
      shape: IBox,
      frame: IAutoMovieRigidTransform,
      axis?: IAutoMovieVector3,
    ): boolean;
    pinchGaps(
      shape: IBox,
      frame: IAutoMovieRigidTransform,
      axis: IAutoMovieVector3,
    ): string;
    retained(
      shape: IBox,
      frame: IAutoMovieRigidTransform,
      axis?: IAutoMovieVector3,
    ): boolean;
    clear(
      shape: IAutoMoviePhysicalShape,
      frame: IAutoMovieRigidTransform,
      pressed?: IHumanGripPressed,
    ): boolean;
    clearanceFailure(
      shape: IAutoMoviePhysicalShape,
      frame: IAutoMovieRigidTransform,
      pressed: IHumanGripPressed,
    ): string | undefined;
  }

  export const CONTACT: number = HUMAN_ARM_TRAJECTORY_TOLERANCE / 1000;

  /*
   * The pinch's pads: the thumb's and the index's distal phalanges, whose pulp
   * may bear on the support under a pinched item (`HUMAN_GRIP_PAD`).
   */
  export function pads(
    side: AutoMovieHumanSide,
  ): readonly AutoMovieHumanoidBone[] {
    return [`${side}ThumbDistal`, `${side}IndexDistal`];
  }

  /*
   * The grip's contacts as a hand's posed colliders show them.
   *
   * - `selected`: the thumb and index pads each on one of the box's two
   *   opposed grip faces, within the contact tolerance and on the face itself.
   * - `retained`: the item stored in the hand by its ulnar digits (Exner 1992,
   *   "In-hand manipulation skills", in Case-Smith and Pehoski, Development of
   *   Hand Skills in the Child, AOTA: the ulnar digits keep an object stored
   *   in the hand while the radial digits work another). The palm touches the
   *   box and the ring pad lies on its far face, each within the contact
   *   tolerance: two soft contacts on opposed faces, the line between them
   *   along both faces' normals, hold a body in force closure, the patches'
   *   friction resisting the turn about that line (Lynch and Park 2017,
   *   Modern Robotics, section 12.2.3). The little finger is tucked, curled
   *   until it meets what it meets or its range ends, and need not touch:
   *   Exner's ulnar digits are the hand's stability side, not a contact the
   *   hold needs, and what the hand must not do is pass into the item
   *   (`clear`). For either grip the axis is local to the box's shape and
   *   defaults to the positive x axis of the original fitted frame.
   * - `clear`: no part of the hand inside a solid, strictly: the depth of
   *   rounding alone is let through, and a `pressed` part may sink its `by`
   *   deeper (a pad bearing on the support, `HUMAN_GRIP_PAD`).
   */
  export function prepareMeasure(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
  ): (bones: IAutoMovieResolvedBones) => IMeasure {
    const measured: (
      parts: readonly IHumanColliderPlacementPlaced[],
    ) => IMeasure = prepareMeasured(side);
    const placement: ReturnType<typeof prepareHumanColliderPlacement> =
      prepareHumanColliderPlacement(body);
    return (bones: IAutoMovieResolvedBones): IMeasure =>
      measured(placement(bones));
  }
}

/*
 * Prepare the grip's contacts (`prepareSelectiveSetDownGrip.prepareMeasure`)
 * over a hand's placed colliders.
 */
function prepareMeasured(
  side: AutoMovieHumanSide,
): (
  parts: readonly IHumanColliderPlacementPlaced[],
) => prepareSelectiveSetDownGrip.IMeasure {
  const gripBones: ReturnType<typeof prepareHumanGripBones> =
    prepareHumanGripBones(side);
  const thumb: readonly AutoMovieHumanoidBone[] = gripBones("Thumb");
  const index: readonly AutoMovieHumanoidBone[] = gripBones("Index");
  const ring: readonly AutoMovieHumanoidBone[] = gripBones("Ring");
  return (
    parts: readonly IHumanColliderPlacementPlaced[],
  ): prepareSelectiveSetDownGrip.IMeasure => {
    return {
      selected: (
        shape: prepareSelectiveSetDownGrip.IBox,
        frame: IAutoMovieRigidTransform,
        axis: IAutoMovieVector3 = X,
      ): boolean => {
        const negative: IAutoMovieVector3 = AutoMovieEngineVector3.scale(axis, -1);
        return (
          (hasFace(parts, thumb, shape, frame, axis) &&
            hasFace(parts, index, shape, frame, negative)) ||
          (hasFace(parts, index, shape, frame, axis) &&
            hasFace(parts, thumb, shape, frame, negative))
        );
      },
      pinchGaps: (shape, frame, axis): string => {
        const positive = prepareGripFace(shape, frame, axis);
        const negative = prepareGripFace(
          shape,
          frame,
          AutoMovieEngineVector3.scale(axis, -1),
        );
        function gaps(digit: readonly AutoMovieHumanoidBone[]): string {
          return [positive, negative].map((face): string => {
            let distance: number = Infinity;
            for (const part of parts)
              if (digit.includes(part.bone))
                for (const segment of part.shapes)
                  if (segment.kind === "capsule")
                    distance = Math.min(
                      distance,
                      face(segment)(part.pose)?.clearance ?? Infinity,
                    );
            return distance === Infinity
              ? "outside face"
              : `${(1000 * distance).toFixed(3)} mm`;
          }).join(" / ");
        }
        return `thumb ${gaps(thumb)}, index ${gaps(index)} (positive / negative face)`;
      },
      retained: (
        shape: prepareSelectiveSetDownGrip.IBox,
        frame: IAutoMovieRigidTransform,
        axis: IAutoMovieVector3 = X,
      ): boolean => {
        const palm: IHumanColliderPlacementPlaced | undefined = parts.find(
          (p): boolean => p.bone === `${side}Hand`,
        );
        return (
          palm !== undefined &&
          gap(palm, frame, shape) <= prepareSelectiveSetDownGrip.CONTACT &&
          hasFace(parts, ring, shape, frame, axis)
        );
      },
      clear: (
        shape: IAutoMoviePhysicalShape,
        frame: IAutoMovieRigidTransform,
        pressed?: IHumanGripPressed,
      ): boolean =>
        parts.every(
          (part): boolean =>
            gap(part, frame, shape) +
              (pressed?.bones.includes(part.bone) === true ? pressed.by : 0) >=
            -ROUNDING,
        ),
      clearanceFailure: (shape, frame, pressed): string | undefined => {
        let margin: number = -ROUNDING;
        let failure: string | undefined;
        for (const part of parts) {
          const depth: number = pressed.bones.includes(part.bone)
            ? pressed.by
            : 0;
          for (const collider of part.shapes) {
            const distance: number =
              AutoMovieEnginePhysics.preparePhysicalShapePairDistance(
                collider,
                shape,
              )(part.pose, frame);
            const remaining: number = distance + depth;
            if (remaining >= margin) continue;
            margin = remaining;
            failure =
              `${part.bone} (${collider.id ?? collider.kind}) has ${(1000 * distance).toFixed(3)} mm signed gap to ${shape.id ?? shape.kind}` +
              ` with ${(1000 * depth).toFixed(3)} mm allowed penetration`;
          }
        }
        return failure;
      },
    };
  };
}

const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const ROUNDING: number = 1e-7;

/* The pinch on the selected box: the digits as fitted and the box's frame. */
interface IPinch {
  pose: IAutoMoviePose;
  frame: IAutoMovieRigidTransform;
}

/* A distal phalanx's capsule in world space. */
interface ICapsule {
  centre: IAutoMovieVector3;
  axis: IAutoMovieVector3;
  radius: number;
  halfLength: number;
}

/*
 * Fit the thumb and index pads onto the two faces of the selected box and
 * place the box on the reached capsules (see `prepareSelectiveSetDownGrip`).
 * Every opening is fitted from the zipper pinch's seed, so the opening it
 * bisects is one continuous family of poses.
 */
function opposedPads(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  selected: prepareSelectiveSetDownGrip.IBox,
  flat: IAutoMoviePose,
): IPinch | undefined {
  const kit: IKit = prepareKit(body, side, selected);
  const seed: IAutoMovieMotionHumanHand.IPinched = prepareSolveHumanPinch(
    body,
    side,
  )({ type: "width", width: kit.width });
  const first: IPinch | undefined = fitOpposed(
    kit,
    body,
    side,
    selected,
    flat,
    seed,
  );
  if (first !== undefined) return first;

  // A tightly folded index can occlude the faces its distal pad reaches.
  // Anchor the index at another legal bend and fit the thumb opposite it.
  const [proximal, intermediate] = kit.indexBones;
  const bends: [number, number][] = [];
  for (const base of samples(proximal!))
    for (const middle of samples(intermediate!)) bends.push([base, middle]);
  const base: number = seed.joints[proximal!]?.[0] ?? 0;
  const middle: number = seed.joints[intermediate!]?.[0] ?? 0;
  bends.sort(
    (a, b) =>
      Math.hypot(a[0] - base, a[1] - middle) -
      Math.hypot(b[0] - base, b[1] - middle),
  );
  for (const bend of bends) {
    const fit: IPinch | undefined = fitOpposed(
      kit,
      body,
      side,
      selected,
      flat,
      seed,
      bend,
    );
    if (fit !== undefined) return fit;
  }
  return undefined;

  function samples(bone: AutoMovieHumanoidBone): number[] {
    const joint = body.skeleton.bones.find((record) => record.bone === bone);
    const flexion = AutoMovieEngineKinematics.getConstraint(
      bone,
      joint?.constraint ?? null,
    )?.flexion;
    if (flexion === undefined || flexion === null) return [];
    // The coarse search initializes a fit. Admission uses the exact
    // contact and collider checks for each candidate.
    const step: number = 5;
    const lower: number = Math.ceil(flexion.min / step);
    const upper: number = Math.floor(flexion.max / step);
    return Array.from(
      { length: upper - lower + 1 },
      (_, i) => (lower + i) * step,
    );
  }
}

/* What the pinch's fits share: the box's width and the hand's digits. */
interface IKit {
  width: number;
  indexBones: readonly AutoMovieHumanoidBone[];
  pinchBones: readonly AutoMovieHumanoidBone[];
  pads: readonly AutoMovieHumanoidBone[];
  measured: (
    parts: readonly IHumanColliderPlacementPlaced[],
  ) => prepareSelectiveSetDownGrip.IMeasure;
  placeBones: ReturnType<typeof preparePoseBones>;
  placement: ReturnType<typeof prepareHumanColliderPlacement>;
  fitDigits: ReturnType<typeof prepareFitHumanDigits>;
  facing: IAutoMovieVector3;
}

function prepareKit(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  selected: prepareSelectiveSetDownGrip.IBox,
): IKit {
  const gripBones: ReturnType<typeof prepareHumanGripBones> =
    prepareHumanGripBones(side);
  const indexBones: readonly AutoMovieHumanoidBone[] = gripBones("Index");
  return {
    width: 2 * selected.halfExtents.x,
    indexBones,
    pinchBones: [...gripBones("Thumb"), ...indexBones],
    pads: prepareSelectiveSetDownGrip.pads(side),
    measured: prepareMeasured(side),
    placeBones: preparePoseBones(body),
    placement: prepareHumanColliderPlacement(body),
    fitDigits: prepareFitHumanDigits(body),
    facing: HumanHand.prepareOffset(body, side, "palm", "flat")().forward,
  };
}

function fitOpposed(
  kit: IKit,
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  selected: prepareSelectiveSetDownGrip.IBox,
  flat: IAutoMoviePose,
  seed: IAutoMovieMotionHumanHand.IPinched,
  bend?: readonly [number, number],
): IPinch | undefined {
  const {
    width,
    indexBones,
    pinchBones,
    pads,
    measured,
    placeBones,
    placement,
    fitDigits,
    facing: palmFacing,
  } = kit;
  const digits: IAutoMovieJointPose[] = joints(seed.joints).filter(
    (joint): boolean => pinchBones.includes(joint.bone),
  );
  if (bend !== undefined) {
    const flexions: readonly number[] = [
      ...bend,
      bend[1] * HUMAN_DIGIT_COUPLING,
    ];
    for (const [i, bone] of indexBones.entries())
      digits.find((joint) => joint.bone === bone)!.flexion = flexions[i]!;
  }
  const start: IAutoMoviePose = {
    ...flat,
    joints: merged(flat.joints, digits),
  };
  const startBones = placeBones(start);
  const wrist: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.bone(
    startBones[AutoMovieEngineBoneIndex[`${side}Hand`]]!,
  );
  let axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineQuaternion.rotateVector(wrist.rotation, seed.axis),
  );
  let centre: IAutoMovieVector3 = AutoMovieEngineRigidTransform.prepareCompose(
    wrist,
  )({
    position: seed.contact,
    rotation: AutoMovieEngineQuaternion.identity(),
  }).position;
  if (bend !== undefined) {
    const pad =
      body.surfaces.regions[
        side === "right" ? "indexPadRight" : "indexPadLeft"
      ];
    const bone: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.bone(
      startBones[AutoMovieEngineBoneIndex[pad.bone]]!,
    );
    axis = AutoMovieEngineQuaternion.rotateVector(bone.rotation, pad.normal);
    centre = AutoMovieEngineVector3.addScaled(
      AutoMovieEngineRigidTransform.prepareCompose(bone)({
        position: pad.point,
        rotation: AutoMovieEngineQuaternion.identity(),
      }).position,
      axis,
      width / 2,
    );
  }

  // The pads asked `opening` beyond the box's half width on either side, each
  // facing against its face's outward normal, and the distance between the
  // planes tangent to both reached capsules.
  const thumbNormal: IAutoMovieVector3 = AutoMovieEngineVector3.scale(axis, 1);
  const indexNormal: IAutoMovieVector3 = AutoMovieEngineVector3.scale(axis, -1);
  const spread: number = bend === undefined ? 1 : 2;
  function reached(opening: number): IReached {
    function on(normal: IAutoMovieVector3): IAutoMovieHumanDigitGoal {
      return {
        point: AutoMovieEngineVector3.addScaled(
          centre,
          normal,
          width / 2 + opening * spread,
        ),
        normal,
        surface: "pad",
        contact: true,
      };
    }
    const pose: IAutoMoviePose = fitDigits(start, {
      [`${side}Thumb`]: on(thumbNormal),
      ...(bend === undefined ? { [`${side}Index`]: on(indexNormal) } : {}),
    } satisfies Partial<Record<AutoMovieHumanDigit, IAutoMovieHumanDigitGoal>>);
    const capsuleOf: ReturnType<typeof prepareCapsule> = prepareCapsule(
      placement(placeBones(pose)),
    );
    const a: ICapsule = capsuleOf(`${side}ThumbDistal`);
    const b: ICapsule = capsuleOf(`${side}IndexDistal`);
    const between: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      a.centre,
      b.centre,
    );
    // The one direction square to both capsule axes; parallel axes leave the
    // line between the capsules, square to them.
    let normal: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
      a.axis,
      b.axis,
    );
    if (AutoMovieEngineVector3.length(normal) < PARALLEL)
      normal = AutoMovieEngineVector3.addScaled(
        between,
        a.axis,
        -AutoMovieEngineVector3.dot(between, a.axis),
      );
    normal = AutoMovieEngineVector3.normalize(normal);
    if (AutoMovieEngineVector3.dot(normal, between) < 0)
      normal = AutoMovieEngineVector3.scale(normal, -1);
    const upper: number =
      AutoMovieEngineVector3.dot(normal, a.centre) - a.radius;
    const lower: number =
      AutoMovieEngineVector3.dot(normal, b.centre) + b.radius;
    return { pose, normal, upper, lower, a, b };
  }

  // The opening from the pads closed on the pinch's centre to the peak
  // aperture for the width, bisected for planes the box's width apart plus
  // half the contact tolerance; both pads move with the opening, so the planes'
  // distance changes about twice as fast, and an opening resolved to half the
  // tolerance leaves each pad within it of its face.
  const goal: number = width + prepareSelectiveSetDownGrip.CONTACT;
  const closedOpening: number = -width / 2;
  const peakOpening: number = (HumanPrehension.aperture(width) - width) / 2;
  if (
    gapOf(reached(closedOpening)) >= goal ||
    gapOf(reached(peakOpening)) < goal
  )
    return undefined;
  const pinched: IReached = reached(
    AutoMovieEngineMath.bracketedBisection(
      (opening: number): boolean => gapOf(reached(opening)) < goal,
      closedOpening,
      peakOpening,
      prepareSelectiveSetDownGrip.CONTACT / 2,
    ),
  );
  const apart: number = gapOf(pinched);
  if (apart < width || apart > width + 2 * prepareSelectiveSetDownGrip.CONTACT)
    return undefined;

  // The box's faces on the two tangent planes, equally inside the tolerance,
  // centred between the two capsules, its depth axis along the palm's
  // forward direction.
  const level: number = (pinched.upper + pinched.lower) / 2;
  const mid: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
    pinched.a.centre,
    pinched.b.centre,
  )(0.5);
  const origin: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    mid,
    pinched.normal,
    level - AutoMovieEngineVector3.dot(pinched.normal, mid),
  );
  const facing: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    wrist.rotation,
    palmFacing,
  );
  const forward: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.addScaled(
      facing,
      pinched.normal,
      -AutoMovieEngineVector3.dot(facing, pinched.normal),
    ),
  );
  const rotation: IAutoMovieQuaternion = prepareAlignHumanHandSurface({
    normal: X,
    forward: Z,
  })({ normal: pinched.normal, forward });
  const posed: IAutoMovieResolvedBones = placeBones(pinched.pose);
  const pinchedParts: readonly IHumanColliderPlacementPlaced[] =
    placement(posed);
  const capsuleOf: ReturnType<typeof prepareCapsule> =
    prepareCapsule(pinchedParts);
  const measure: prepareSelectiveSetDownGrip.IMeasure =
    measured(pinchedParts);
  // The flexed index's middle phalanx angles toward the face its pad lies
  // on, so the box slides along the face toward the fingertips by the least
  // distance that clears every other part of the hand, bisected within the
  // face's own half width that way, where the pads still bear on it.
  const index: IAutoMovieVector3 = capsuleOf(`${side}IndexIntermediate`).centre;
  const toward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    pinched.b.centre,
    index,
  );
  const distal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.addScaled(
      toward,
      pinched.normal,
      -AutoMovieEngineVector3.dot(toward, pinched.normal),
    ),
  );
  const reach: number =
    Math.abs(
      AutoMovieEngineVector3.dot(
        distal,
        AutoMovieEngineQuaternion.rotateVector(rotation, Y),
      ),
    ) *
      selected.halfExtents.y +
    Math.abs(
      AutoMovieEngineVector3.dot(
        distal,
        AutoMovieEngineQuaternion.rotateVector(rotation, Z),
      ),
    ) *
      selected.halfExtents.z;
  const inSelected: ReturnType<typeof AutoMovieEngineRigidTransform.prepareParent> =
    AutoMovieEngineRigidTransform.prepareParent(selected.transform);
  function placed(slide: number): IAutoMovieRigidTransform {
    return inSelected({
      position: AutoMovieEngineVector3.addScaled(origin, distal, slide),
      rotation,
    });
  }
  function touching(slide: number): boolean {
    return !measure.clear(selected, placed(slide));
  }
  let cleared: number = 0;
  if (touching(0)) {
    if (touching(reach)) return undefined;
    cleared = AutoMovieEngineMath.bracketedBisection(
      touching,
      0,
      reach,
      prepareSelectiveSetDownGrip.CONTACT / 2,
    );
  }
  // The pinched item rests on a support under one of its faces until it is
  // lifted: the face the fingertips point at, of the four around the pinch's
  // axis (the one whose outward normal lies most along `distal`), so a spin
  // of the pinch about that axis can set the item flat on it. The pinch's
  // digits stay behind that face's plane: the box slides on toward the
  // fingertips by the least distance that leaves every phalanx of the thumb
  // and index the contact tolerance behind it, the pads bearing on the faces'
  // upper part as a fingertip pinch takes a small item off a table, the pads'
  // pulp alone pressing the support (a grasp whose digits pass into the
  // support is no grasp: Miller and Allen 2004, IEEE Robot. Autom. Mag.
  // 11(4):110).
  const resting: { normal: IAutoMovieVector3; extent: number } = [
    { axis: Y, extent: selected.halfExtents.y },
    { axis: Z, extent: selected.halfExtents.z },
  ]
    .flatMap((face): { normal: IAutoMovieVector3; extent: number }[] => {
      const out: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        rotation,
        face.axis,
      );
      return [
        { normal: out, extent: face.extent },
        { normal: AutoMovieEngineVector3.scale(out, -1), extent: face.extent },
      ];
    })
    .reduce((a, b) =>
      AutoMovieEngineVector3.dot(b.normal, distal) >
      AutoMovieEngineVector3.dot(a.normal, distal)
        ? b
        : a,
    );
  // Each phalanx's reach past the face's plane it must keep: the contact
  // tolerance behind it, but the pads (the distal phalanges), which bear on
  // the support as the item is taken off it, may sink into it by the pulp's
  // own yield (`prepareSelectiveSetDownGrip.pads`, `HUMAN_GRIP_PAD`).
  const ahead: number = Math.max(
    ...pinchBones.map((bone: AutoMovieHumanoidBone): number => {
      const phalanx: ICapsule = capsuleOf(bone);
      return (
        AutoMovieEngineVector3.dot(phalanx.centre, resting.normal) +
        Math.abs(AutoMovieEngineVector3.dot(phalanx.axis, resting.normal)) *
          phalanx.halfLength +
        phalanx.radius +
        (pads.includes(bone)
          ? -HUMAN_GRIP_PAD
          : prepareSelectiveSetDownGrip.CONTACT)
      );
    }),
  );
  // The face's plane moves along its normal by the slide's share along it.
  const supported: number =
    (ahead -
      AutoMovieEngineVector3.dot(origin, resting.normal) -
      resting.extent) /
    AutoMovieEngineVector3.dot(distal, resting.normal);
  const slide: number = Math.max(cleared, supported);
  if (slide > reach || touching(slide)) return undefined;
  const frame: IAutoMovieRigidTransform = placed(slide);
  return measure.selected(selected, frame)
    ? { pose: pinched.pose, frame }
    : undefined;
}
/* One opening of the pinch: its pose, the tangent planes and the capsules. */
interface IReached {
  pose: IAutoMoviePose;
  normal: IAutoMovieVector3;
  upper: number;
  lower: number;
  a: ICapsule;
  b: ICapsule;
}

function gapOf(reached: IReached): number {
  return reached.upper - reached.lower;
}

/*
 * Prepare to read a phalanx's capsule from a hand's placed colliders.
 */
function prepareCapsule(
  parts: readonly IHumanColliderPlacementPlaced[],
): (bone: AutoMovieHumanoidBone) => ICapsule {
  return (bone: AutoMovieHumanoidBone): ICapsule => {
    // Every phalanx has a capsule collider (`HumanColliderPlacement`).
    const part: IHumanColliderPlacementPlaced = parts.find(
      (p): boolean => p.bone === bone,
    )!;
    const shape: IAutoMoviePhysicalShapeCapsule = part.shapes.find(
      (s): s is IAutoMoviePhysicalShapeCapsule => s.kind === "capsule",
    )!;
    const frame: IAutoMovieRigidTransform =
      AutoMovieEngineRigidTransform.prepareCompose(part.pose)(shape.transform);
    return {
      centre: frame.position,
      axis: AutoMovieEngineQuaternion.rotateVector(frame.rotation, Y),
      radius: shape.radius,
      halfLength: shape.halfLength,
    };
  };
}

/* Capsule axes closer to parallel than this sine share no unique square. */
const PARALLEL: number = 1e-9;

function joints(
  shape: IAutoMovieMotionHumanPosture["joints"],
): IAutoMovieJointPose[] {
  return (Object.keys(shape) as AutoMovieHumanoidBone[]).map(
    (bone: AutoMovieHumanoidBone): IAutoMovieJointPose => {
      const [flexion, abduction, twist] = shape[bone]!;
      return { bone, flexion, abduction, twist };
    },
  );
}

function angles(
  list: readonly IAutoMovieJointPose[],
): IAutoMovieMotionHumanPosture["joints"] {
  return Object.fromEntries(
    list.map(
      (
        joint: IAutoMovieJointPose,
      ): [AutoMovieHumanoidBone, readonly [number, number, number]] => [
        joint.bone,
        [joint.flexion ?? 0, joint.abduction ?? 0, joint.twist ?? 0],
      ],
    ),
  );
}

/* A pose's joints with later entries replacing earlier ones bone by bone. */
function merged(
  base: readonly IAutoMovieJointPose[],
  over: readonly IAutoMovieJointPose[],
): IAutoMovieJointPose[] {
  const last = (joint: IAutoMovieJointPose): IAutoMovieJointPose =>
    [...over]
      .reverse()
      .find(
        (later: IAutoMovieJointPose): boolean => later.bone === joint.bone,
      ) ?? joint;
  return [
    ...base.map(last),
    ...over.filter(
      (joint: IAutoMovieJointPose, at: number): boolean =>
        !base.some((kept) => kept.bone === joint.bone) &&
        !over
          .slice(at + 1)
          .some(
            (later: IAutoMovieJointPose): boolean => later.bone === joint.bone,
          ),
    ),
  ];
}

/*
 * The box moved along the palm's normal from `origin` until it just touches
 * the palm's solid: bisected within a hand's length either side, the first
 * place outside the palm kept.
 */
function touchPalm(
  origin: IAutoMovieRigidTransform,
  normal: IAutoMovieVector3,
  shape: prepareSelectiveSetDownGrip.IBox,
  palm: IHumanColliderPlacementPlaced,
  length: number,
): IAutoMovieRigidTransform | undefined {
  const pairs: readonly ReturnType<
    typeof AutoMovieEnginePhysics.preparePhysicalShapePairDistance
  >[] = palm.shapes.map((part) =>
    AutoMovieEnginePhysics.preparePhysicalShapePairDistance(part, shape),
  );
  function at(distance: number): IAutoMovieRigidTransform {
    return {
      rotation: origin.rotation,
      position: AutoMovieEngineVector3.addScaled(
        origin.position,
        normal,
        distance,
      ),
    };
  }
  function gapAt(distance: number): number {
    const frame: IAutoMovieRigidTransform = at(distance);
    let least: number = Infinity;
    for (const pair of pairs) least = Math.min(least, pair(palm.pose, frame));
    return least;
  }
  let inside: number = -length;
  const outside: number = length;
  if (gapAt(inside) > 0) inside = 0;
  if (gapAt(inside) > 0 || gapAt(outside) <= 0) return undefined;
  return at(exterior((distance) => gapAt(distance) <= 0, inside, outside));
}

/* Retain the non-intersecting endpoint while bisecting a contact. */
function exterior(
  sunk: (opening: number) => boolean,
  inside: number,
  outside: number,
): number {
  for (let i: number = 0; i < 24; ++i) {
    const middle: number = (inside + outside) / 2;
    if (sunk(middle)) inside = middle;
    else outside = middle;
  }
  return outside;
}

function gap(
  segment: IHumanColliderPlacementPlaced,
  frame: IAutoMovieRigidTransform,
  shape: IAutoMoviePhysicalShape,
): number {
  return Math.min(
    ...segment.shapes.map((s): number =>
      AutoMovieEnginePhysics.preparePhysicalShapePairDistance(s, shape)(
        segment.pose,
        frame,
      ),
    ),
  );
}

function hasFace(
  parts: readonly IHumanColliderPlacementPlaced[],
  digit: readonly AutoMovieHumanoidBone[],
  shape: prepareSelectiveSetDownGrip.IBox,
  frame: IAutoMovieRigidTransform,
  axis: IAutoMovieVector3,
): boolean {
  const box: IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.prepareCompose(frame)(shape.transform);
  const outward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    box.rotation,
    axis,
  );
  let face: ReturnType<typeof prepareGripFace> | undefined;
  return parts.some(
    (part): boolean =>
      digit.includes(part.bone) &&
      part.shapes.some((segment): boolean => {
        if (segment.kind !== "capsule") return false;
        const capsule: IAutoMovieRigidTransform =
          AutoMovieEngineRigidTransform.prepareCompose(part.pose)(
            segment.transform,
          );
        const span: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          capsule.rotation,
          { x: 0, y: segment.halfLength, z: 0 },
        );
        const nearest: ReturnType<
          ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeNearest>
        > = AutoMovieEnginePhysics.preparePhysicalShapeNearest(shape, [
          segment.radius,
          segment.radius,
        ])(
          frame,
          AutoMovieEngineVector3.subtract(capsule.position, span),
          AutoMovieEngineVector3.add(capsule.position, span),
        );
        if (
          nearest.distance > prepareSelectiveSetDownGrip.CONTACT ||
          nearest.distance < -ROUNDING
        )
          return false;
        if (AutoMovieEngineVector3.dot(nearest.normal, outward) > 1 - 1e-6)
          return true;
        // The global nearest feature can be an adjacent face or edge. A
        // pad can still bear on the stipulated finite face within the gap.
        face ??= prepareGripFace(shape, frame, axis);
        const onFace = face(segment)(part.pose);
        return (
          onFace !== undefined &&
          onFace.clearance >= -ROUNDING &&
          onFace.clearance <= prepareSelectiveSetDownGrip.CONTACT
        );
      }),
  );
}

/* Bind the finite material face, with face-local Y directed out of the box. */
function prepareGripFace(
  shape: prepareSelectiveSetDownGrip.IBox,
  frame: IAutoMovieRigidTransform,
  axis: IAutoMovieVector3,
): ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeFaceContact> {
  const forward: IAutoMovieVector3 = Math.abs(axis.x) > 0.5 ? Z : X;
  const across: IAutoMovieVector3 = AutoMovieEngineVector3.cross(axis, forward);
  function extent(direction: IAutoMovieVector3): number {
    return (
      Math.abs(direction.x) * shape.halfExtents.x +
      Math.abs(direction.y) * shape.halfExtents.y +
      Math.abs(direction.z) * shape.halfExtents.z
    );
  }
  const x: number = extent(across);
  const z: number = extent(forward);
  const box: IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.prepareCompose(frame)(shape.transform);
  const pose: IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.prepareCompose(box)({
      position: AutoMovieEngineVector3.scale(axis, extent(axis)),
      rotation: prepareAlignHumanHandSurface({ normal: Y, forward: Z })({
        normal: axis,
        forward,
      }),
    });
  return AutoMovieEnginePhysics.preparePhysicalShapeFaceContact(pose, [
    { x: -x, y: 0, z: -z },
    { x, y: 0, z: -z },
    { x, y: 0, z },
    { x: -x, y: 0, z },
  ]);
}
