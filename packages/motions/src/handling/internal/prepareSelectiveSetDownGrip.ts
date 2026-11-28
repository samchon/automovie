import {
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematicsChains,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePhysicalShape,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanPropFrame } from "../../perform/internal/HumanPropFrame";
import { HumanArmTrajectoryTerms } from "../../posture/internal/HumanArmTrajectoryTerms";
import { HumanColliderPlacement } from "../../posture/internal/HumanColliderPlacement";
import { HumanHand } from "../../posture/internal/HumanHand";
import { poseBones } from "../../posture/internal/poseBones";
import { HumanGrip } from "./HumanGrip";
import { prepareZipperPinch } from "./prepareZipperPinch";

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
  const rest: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
    poseBones(body, neutral);
  const wrist: IAutoMovieRigidTransform = HumanPropFrame.bone(
    rest.get(wristName)!,
  );
  const palm: ReturnType<typeof HumanHand.offset> = HumanHand.offset(
    body,
    side,
    "palm",
    "flat",
  );
  const thumb: readonly AutoMovieHumanoidBone[] = HumanGrip.bones(
    side,
    "Thumb",
  );
  const index: readonly AutoMovieHumanoidBone[] = HumanGrip.bones(
    side,
    "Index",
  );
  const retaining: readonly IAutoMovieCurlChainUntilContact.IChain[] = (
    ["Ring", "Little"] as const
  ).map(
    (digit): IAutoMovieCurlChainUntilContact.IChain =>
      HumanGrip.chain(body, side, digit),
  );
  const ring: readonly AutoMovieHumanoidBone[] = retaining[0]!.bones;
  const little: readonly AutoMovieHumanoidBone[] = retaining[1]!.bones;
  const pinch: ReturnType<typeof prepareZipperPinch> = prepareZipperPinch(
    body,
    side,
    2 * selected.halfExtents.x,
  );
  const pinchBones: Set<AutoMovieHumanoidBone> = new Set([...thumb, ...index]);
  const pinchJoints: IAutoMovieJointPose[] = Object.entries(pinch.joints)
    .filter(([bone]): boolean => pinchBones.has(bone as AutoMovieHumanoidBone))
    .map(
      ([bone, axes]): IAutoMovieJointPose => ({
        bone: bone as AutoMovieHumanoidBone,
        flexion: axes[0],
        abduction: axes[1],
        twist: axes[2],
      }),
    );
  const facing: IAutoMovieVector3 =
    Math.abs(AutoMovieEngineVector3.dot(pinch.normal, palm.forward)) < 0.9
      ? palm.forward
      : palm.normal;
  const selectedCenter: IAutoMovieRigidTransform = {
    position: pinch.contact,
    rotation: HumanHand.align(
      { normal: X, forward: Z },
      { normal: pinch.normal, forward: facing },
    ),
  };
  const selectedLocal: IAutoMovieRigidTransform = HumanPropFrame.parent(
    selectedCenter,
    selected.transform,
  );
  const selectedWorld: IAutoMovieRigidTransform = HumanPropFrame.compose(
    wrist,
    selectedLocal,
  );
  const palmBody: HumanColliderPlacement.IPlaced | undefined =
    HumanColliderPlacement(body, rest).find(
      (p): boolean => p.bone === wristName,
    );
  if (palmBody === undefined) return undefined;

  const mid: IAutoMovieVector3 = AutoMovieEngineVector3.lerp(
    HumanPropFrame.relative(wrist, HumanPropFrame.bone(rest.get(ring[0]!)!))
      .position,
    HumanPropFrame.relative(wrist, HumanPropFrame.bone(rest.get(little[0]!)!))
      .position,
    0.5,
  );
  // Use opposed side faces so the tabletop can still support the box at closure.
  const retainedRotation: IAutoMovieRigidTransform["rotation"] =
    HumanHand.align(
      { normal: X, forward: Y },
      {
        normal: palm.normal,
        forward: AutoMovieEngineVector3.scale(palm.forward, -1),
      },
    );
  const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    wrist.rotation,
    palm.normal,
  );
  for (const fraction of [0.55, 0.7, 0.85, 1]) {
    const along: IAutoMovieVector3 = AutoMovieEngineVector3.lerp(
      palm.point,
      mid,
      fraction,
    );
    const retainedLocal: IAutoMovieRigidTransform = HumanPropFrame.parent(
      { position: along, rotation: retainedRotation },
      retained.transform,
    );
    const origin: IAutoMovieRigidTransform = HumanPropFrame.compose(
      wrist,
      retainedLocal,
    );
    const withPalm: IAutoMovieRigidTransform | undefined = touchPalm(
      origin,
      normal,
      retained,
      palmBody,
      body.measure.hand,
    );
    if (withPalm === undefined) continue;
    const closed: IAutoMovieCurlChainUntilContact.IResult =
      AutoMovieEngineKinematicsChains.curlChainUntilContact({
        skeleton: body.skeleton,
        pose: { ...neutral, joints: pinchJoints },
        chains: retaining,
        colliders: [
          { frame: withPalm, shape: retained },
          { frame: selectedWorld, shape: selected },
        ],
        topology: body.topology,
        resolution: body.poseResolution,
        jointAxes: AutoMovieEngineHumanoidJointAxes,
        restFrames: AutoMovieEngineHumanoidRestFrame,
      });
    const joints: IAutoMovieMotionHumanPosture["joints"] = Object.fromEntries(
      closed.pose.joints.map(
        (joint): [AutoMovieHumanoidBone, readonly [number, number, number]] => [
          joint.bone,
          [joint.flexion ?? 0, joint.abduction ?? 0, joint.twist ?? 0],
        ],
      ),
    );
    const posed: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
      poseBones(body, closed.pose);
    const measure: prepareSelectiveSetDownGrip.IMeasure =
      prepareSelectiveSetDownGrip.measure(body, side, posed);
    if (
      measure.selected(selected, selectedWorld) &&
      measure.retained(retained, withPalm) &&
      measure.clear(selected, selectedWorld) &&
      measure.clear(retained, withPalm) &&
      AutoMovieEnginePhysics.physicalShapePairDistance(
        selectedWorld,
        selected,
        withPalm,
        retained,
      ) > prepareSelectiveSetDownGrip.CONTACT
    )
      return {
        selected: selectedLocal,
        retained: HumanPropFrame.relative(wrist, withPalm),
        joints,
      };
  }
  return undefined;
}

export namespace prepareSelectiveSetDownGrip {
  export type IBox = IAutoMoviePhysicalShape.IBox;

  export interface IGrip {
    selected: IAutoMovieRigidTransform;
    retained: IAutoMovieRigidTransform;
    joints: IAutoMovieMotionHumanPosture["joints"];
  }

  export interface IMeasure {
    selected(shape: IBox, frame: IAutoMovieRigidTransform): boolean;
    retained(shape: IBox, frame: IAutoMovieRigidTransform): boolean;
    clear(
      shape: IAutoMoviePhysicalShape,
      frame: IAutoMovieRigidTransform,
    ): boolean;
  }

  export const CONTACT: number = HumanArmTrajectoryTerms.TOLERANCE / 1000;

  export function measure(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  ): IMeasure {
    const parts: readonly HumanColliderPlacement.IPlaced[] =
      HumanColliderPlacement(body, bones);
    const thumb: readonly AutoMovieHumanoidBone[] = HumanGrip.bones(
      side,
      "Thumb",
    );
    const index: readonly AutoMovieHumanoidBone[] = HumanGrip.bones(
      side,
      "Index",
    );
    const ring: readonly AutoMovieHumanoidBone[] = HumanGrip.bones(
      side,
      "Ring",
    );
    const little: readonly AutoMovieHumanoidBone[] = HumanGrip.bones(
      side,
      "Little",
    );
    return {
      selected: (shape: IBox, frame: IAutoMovieRigidTransform): boolean => {
        const outward: IAutoMovieVector3 =
          AutoMovieEngineQuaternion.rotateVector(
            HumanPropFrame.compose(frame, shape.transform).rotation,
            X,
          );
        return (
          (hasFace(parts, thumb, shape, frame, outward) &&
            hasFace(
              parts,
              index,
              shape,
              frame,
              AutoMovieEngineVector3.scale(outward, -1),
            )) ||
          (hasFace(parts, index, shape, frame, outward) &&
            hasFace(
              parts,
              thumb,
              shape,
              frame,
              AutoMovieEngineVector3.scale(outward, -1),
            ))
        );
      },
      retained: (shape: IBox, frame: IAutoMovieRigidTransform): boolean => {
        const outward: IAutoMovieVector3 =
          AutoMovieEngineQuaternion.rotateVector(
            HumanPropFrame.compose(frame, shape.transform).rotation,
            X,
          );
        const palm: HumanColliderPlacement.IPlaced | undefined = parts.find(
          (p): boolean => p.bone === `${side}Hand`,
        );
        return (
          palm !== undefined &&
          gap(palm, frame, shape) <= CONTACT &&
          hasFace(parts, ring, shape, frame, outward) &&
          hasFace(parts, little, shape, frame, outward)
        );
      },
      clear: (
        shape: IAutoMoviePhysicalShape,
        frame: IAutoMovieRigidTransform,
      ): boolean =>
        parts.every((part): boolean => gap(part, frame, shape) >= -ROUNDING),
    };
  }
}

const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const ROUNDING: number = 1e-7;

function touchPalm(
  origin: IAutoMovieRigidTransform,
  normal: IAutoMovieVector3,
  shape: prepareSelectiveSetDownGrip.IBox,
  palm: HumanColliderPlacement.IPlaced,
  length: number,
): IAutoMovieRigidTransform | undefined {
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
  let inside: number = -length;
  let outside: number = length;
  if (gap(palm, at(inside), shape) > 0) inside = 0;
  if (gap(palm, at(inside), shape) > 0 || gap(palm, at(outside), shape) <= 0)
    return undefined;
  // Retain the first exterior pose. The exact palm solid sets the seat depth.
  for (let i: number = 0; i < 32; ++i) {
    const middle: number = (inside + outside) / 2;
    if (gap(palm, at(middle), shape) <= 0) inside = middle;
    else outside = middle;
  }
  return at(outside);
}

function gap(
  segment: HumanColliderPlacement.IPlaced,
  frame: IAutoMovieRigidTransform,
  shape: IAutoMoviePhysicalShape,
): number {
  return Math.min(
    ...segment.shapes.map((s): number =>
      AutoMovieEnginePhysics.physicalShapePairDistance(
        segment.pose,
        s,
        frame,
        shape,
      ),
    ),
  );
}

function hasFace(
  parts: readonly HumanColliderPlacement.IPlaced[],
  digit: readonly AutoMovieHumanoidBone[],
  shape: prepareSelectiveSetDownGrip.IBox,
  frame: IAutoMovieRigidTransform,
  outward: IAutoMovieVector3,
): boolean {
  return parts.some(
    (part): boolean =>
      digit.includes(part.bone) &&
      part.shapes.some((segment): boolean => {
        if (segment.kind !== "capsule") return false;
        const capsule: IAutoMovieRigidTransform = HumanPropFrame.compose(
          part.pose,
          segment.transform,
        );
        const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          capsule.rotation,
          { x: 0, y: segment.halfLength, z: 0 },
        );
        const nearest: ReturnType<
          typeof AutoMovieEnginePhysics.physicalShapeNearest
        > = AutoMovieEnginePhysics.physicalShapeNearest(
          frame,
          shape,
          AutoMovieEngineVector3.subtract(capsule.position, axis),
          AutoMovieEngineVector3.add(capsule.position, axis),
          [segment.radius, segment.radius],
        );
        return (
          nearest.distance <= prepareSelectiveSetDownGrip.CONTACT &&
          nearest.distance >= -ROUNDING &&
          AutoMovieEngineVector3.dot(nearest.normal, outward) > 1 - 1e-6
        );
      }),
  );
}
