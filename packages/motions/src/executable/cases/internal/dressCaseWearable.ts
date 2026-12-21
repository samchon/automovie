import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryTransform,
} from "@automovie/geometry";
import type {
  IAutoMovieAffordance,
  IAutoMovieBody,
  IAutoMovieMotionPerformance,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { rigidCaptureProp } from "./rigidCaptureProp";

/*
 * The turn about the vertical an item faces by, degrees to its quaternion.
 */
const FACING: (degrees: number) => IAutoMovieQuaternion =
  AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });

export interface IDressWearableSpec {
  readonly modelId: string;
  readonly facingDegrees: number;
  readonly material: "felt" | "acetate";
  readonly bodyPosition: IAutoMovieVector3;
  readonly bodyHalfExtents: IAutoMovieVector3;
  readonly holdFrame: IAutoMovieAffordance["frame"];
  readonly wearFrame: IAutoMovieAffordance["frame"];
}

export const HAT_WEARABLE_SPEC: IDressWearableSpec = {
  modelId: "hat",
  facingDegrees: 0,
  material: "felt",
  bodyPosition: { x: 0, y: 0.06, z: 0 },
  bodyHalfExtents: { x: 0.15, y: 0.06, z: 0.15 },
  holdFrame: AutoMovieGeometryTransform.of(
    { x: -0.13, y: 0.002, z: 0 },
    AutoMovieGeometryMath.quaternionFromBasis(
      { x: 0, y: 0, z: 1 },
      { x: 0, y: 1, z: 0 },
      { x: -1, y: 0, z: 0 },
    ),
  ),
  wearFrame: AutoMovieGeometryTransform.of(
    { x: 0, y: 0.11, z: 0 },
    AutoMovieGeometryMath.quaternionFromBasis(
      { x: 0, y: 0, z: 1 },
      { x: 0, y: -1, z: 0 },
      { x: 1, y: 0, z: 0 },
    ),
  ),
};

export const GLASSES_WEARABLE_SPEC: IDressWearableSpec = {
  modelId: "glasses",
  facingDegrees: 180,
  material: "acetate",
  bodyPosition: { x: 0, y: 0.02, z: 0 },
  bodyHalfExtents: { x: 0.07, y: 0.02, z: 0.002 },
  holdFrame: AutoMovieGeometryTransform.of(
    { x: 0, y: 0.02, z: 0 },
    AutoMovieGeometryMath.quaternionFromBasis(
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 0, z: 1 },
      { x: 0, y: -1, z: 0 },
    ),
  ),
  wearFrame: AutoMovieGeometryTransform.of(
    { x: 0, y: 0.016, z: -0.002 },
    AutoMovieGeometryMath.quaternionFromBasis(
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 0, z: -1 },
      { x: 0, y: 1, z: 0 },
    ),
  ),
};

/*
 * A rigid wearable fixture staged from its explicit geometric descriptor.
 */
export function dressCaseWearable(
  spec: IDressWearableSpec,
  at: IAutoMovieVector3,
  body: IAutoMovieBody,
): IAutoMovieMotionPerformance.IProp {
  const hold: IAutoMovieAffordance = {
    id: "hold",
    kind: "handle",
    symmetry: "none",
    frame: spec.holdFrame,
    extent: null,
    grip: "precision",
    aperture: 0.004,
  };
  return rigidCaptureProp(
    {
      id: "item",
      location: { file: "packages/motions/src/executable/cases/internal/dressCaseWearable.ts", line: 92, column: 7 },
      frame: { position: at, rotation: FACING(spec.facingDegrees) },
      points: {},
    },
    spec.modelId,
    body,
    [
      {
        id: "body",
        material: spec.material,
        transform: {
          position: spec.bodyPosition,
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
        kind: "box",
        halfExtents: spec.bodyHalfExtents,
      },
    ],
    [
      hold,
      {
        id: "wear",
        kind: "socket",
        frame: spec.wearFrame,
        extent: null,
      },
    ],
  );
}
