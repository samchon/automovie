import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBox,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type {
  IHumanColliderPlacementPlaced,
} from "../../collider-placement/IHumanColliderPlacementPlaced";
import {
  prepareAlignHumanHandSurface,
} from "../../hand-kinematics/prepareAlignHumanHandSurface";
import { prepareHumanGripBones } from "../../pickup/prepareHumanGripBones";
import type { IHumanGripPressed } from "../IHumanGripPressed";
import type {
  ISelectiveSetDownGripMeasure,
} from "../ISelectiveSetDownGripMeasure";
import { SELECTIVE_SET_DOWN_CONTACT } from "../SELECTIVE_SET_DOWN_CONTACT";
import { X } from "./X";
import { Y } from "./Y";
import { Z } from "./Z";
import { gap } from "./gap";

/**
 * Prepare the grip's contacts (`prepareSelectiveSetDownGripMeasure`)
 * over a hand's placed colliders.
 */
export function prepareMeasured(
  side: AutoMovieHumanSide,
): (
  parts: readonly IHumanColliderPlacementPlaced[],
) => ISelectiveSetDownGripMeasure {
  const gripBones: ReturnType<typeof prepareHumanGripBones> =
    prepareHumanGripBones(side);
  const thumb: readonly AutoMovieHumanoidBone[] = gripBones("Thumb");
  const index: readonly AutoMovieHumanoidBone[] = gripBones("Index");
  const ring: readonly AutoMovieHumanoidBone[] = gripBones("Ring");
  return (
    parts: readonly IHumanColliderPlacementPlaced[],
  ): ISelectiveSetDownGripMeasure => {
    return {
      selected: (
        shape: IAutoMoviePhysicalShapeBox,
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
                      (face.success ? face.value(segment)(part.pose)?.clearance : undefined) ?? Infinity,
                    );
            return distance === Infinity
              ? "outside face"
              : `${(1000 * distance).toFixed(3)} mm`;
          }).join(" / ");
        }
        return `thumb ${gaps(thumb)}, index ${gaps(index)} (positive / negative face)`;
      },
      retained: (
        shape: IAutoMoviePhysicalShapeBox,
        frame: IAutoMovieRigidTransform,
        axis: IAutoMovieVector3 = X,
      ): boolean => {
        const palm: IHumanColliderPlacementPlaced | undefined = parts.find(
          (p): boolean => p.bone === `${side}Hand`,
        );
        return (
          palm !== undefined &&
          gap(palm, frame, shape) <= SELECTIVE_SET_DOWN_CONTACT &&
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

const ROUNDING: number = 1e-7;

function hasFace(
  parts: readonly IHumanColliderPlacementPlaced[],
  digit: readonly AutoMovieHumanoidBone[],
  shape: IAutoMoviePhysicalShapeBox,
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
          nearest.distance > SELECTIVE_SET_DOWN_CONTACT ||
          nearest.distance < -ROUNDING
        )
          return false;
        if (AutoMovieEngineVector3.dot(nearest.normal, outward) > 1 - 1e-6)
          return true;
        // The global nearest feature can be an adjacent face or edge. A
        // pad can still bear on the stipulated finite face within the gap.
        face ??= prepareGripFace(shape, frame, axis);
        const onFace: ReturnType<ReturnType<NonNullable<ReturnType<typeof prepareGripFace>["value"]>>> | undefined = face.success ? face.value(segment)(part.pose) : undefined;
        return (
          onFace !== undefined &&
          onFace.clearance >= -ROUNDING &&
          onFace.clearance <= SELECTIVE_SET_DOWN_CONTACT
        );
      }),
  );
}

/** Bind the finite material face, with face-local Y directed out of the box. */
function prepareGripFace(
  shape: IAutoMoviePhysicalShapeBox,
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
