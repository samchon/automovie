import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  type AutoMovieEnginePhysicsFaceContactTypes,
} from "@automovie/engine";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeQuadrupedFooting } from "../../animals/AutoMovieArchetypeQuadrupedFooting";

/*
 * The actual lowest part surface over the named finite world XZ patch.
 */
/**
 * Prepare one material surface's clearance reader for a part whose local
 * solid the caller prepared with `solid`.
 */
export function prepareQuadrupedFootingClip(
  plane: AutoMovieArchetypeQuadrupedFooting.IPlane,
  frame: IAutoMovieTransform,
): (
  solid: AutoMovieEnginePhysicsFaceContactTypes.Shape | undefined,
) => (pose: IAutoMovieRigidTransform) => number {
  const outline: IAutoMovieVector3[] = [];
  for (const [x, z] of [
    [plane.x[0], plane.z[0]],
    [plane.x[1], plane.z[0]],
    [plane.x[1], plane.z[1]],
    [plane.x[0], plane.z[1]],
  ] as const)
    outline.push(
      AutoMovieArchetypeFrame.point(frame, {
        x,
        y:
          plane.origin.y +
          (x - plane.origin.x) * plane.slope.x +
          (z - plane.origin.z) * plane.slope.z,
        z,
      }),
    );
  const face: IAutoMovieRigidTransform = {
    position: plane.origin,
    rotation: AutoMovieEngineQuaternion.inverse(frame.rotation),
  };
  const column: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    frame.rotation,
    {
      x: 0,
      y: 1,
      z: 0,
    },
  );
  const contact = AutoMovieEnginePhysics.preparePhysicalShapeFaceContact(
    face,
    outline,
    column,
  );
  return (solid: AutoMovieEnginePhysicsFaceContactTypes.Shape | undefined): (
    pose: IAutoMovieRigidTransform,
  ) => number => {
    if (solid === undefined) return (): number => Infinity;
    const sample = contact(solid);
    return (pose: IAutoMovieRigidTransform): number =>
      sample(pose)?.clearance ?? Infinity;
  };
}
