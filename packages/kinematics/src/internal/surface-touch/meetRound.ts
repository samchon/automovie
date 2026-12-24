import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryRotationOperations,
  AutoMovieGeometrySurfaceGapOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISurfacePoints } from "../motion-measuring/ISurfacePoints";
import { touchSurface } from "../motion-measuring/touchSurface";
import type { IRoundTouch } from "./IRoundTouch";
import type { ITouchPair } from "./ITouchPair";

type Body = AutoMovieGeometrySurfaceGapOperations.ISurfaceGapBody;

const STILL: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
const [ALONG_X, UPWARD, ALONG_Z]: readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3] = [
  { x: 1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 },
  { x: 0, y: 0, z: 1 },
];

/** The buffers of each pair that was read, which every reading of it uses again. */
const WORKSPACES: WeakMap<Body, WeakMap<Body, AutoMovieGeometrySurfaceGapOperations.ISurfaceGapWorkspace>> = new WeakMap();

/**
 * Find where a surface touches the one under it.
 *
 * Over a flat surface that is its lowest point over the whole plane. Over any other one both
 * nearest points count, or the shortest way out where they overlap, and the plane of touch
 * stands square to the line between them.
 *
 * @param pair Both surfaces, or `null` over a plane.
 * @param surface The upper one by its points.
 * @param at The frame of the upper one seen from the frame of the lower one, whose `+Y` is
 *   square to a plane.
 */
export function meetRound(
  pair: ITouchPair | null,
  surface: Pick<ISurfacePoints, "points" | "disc" | "radius">,
  at: IAutoMovieRigidTransform,
): IRoundTouch {
  const { inverse, rotateVector } = AutoMovieGeometryQuaternion;
  const { addScaled, subtract } = AutoMovieGeometryVector3;
  if (pair === null) {
    const arm: IAutoMovieVector3 = addScaled(
      rotateVector(
        at.rotation,
        touchSurface(surface, rotateVector(inverse(at.rotation), UPWARD)),
      ),
      UPWARD,
      -surface.radius,
    );
    return {
      distance: at.position.y + arm.y,
      arm,
      up: UPWARD,
      level: [ALONG_X, ALONG_Z],
      bounded: true,
    };
  }
  const { under, over } = pair;
  const gap: AutoMovieGeometrySurfaceGapOperations.ISurfaceGap = AutoMovieGeometrySurfaceGapOperations.createSurfaceGap();
  AutoMovieGeometrySurfaceGapOperations.readSurfaceGap(
    under.body,
    under.at ?? STILL,
    over.body,
    over.at === null
      ? at
      : AutoMovieGeometryRigidTransform.prepareCompose(at)(over.at),
    Infinity,
    workspaceOf(under.body, over.body),
    gap,
  );
  const up: IAutoMovieVector3 = { ...gap.normal };
  const lean: IAutoMovieQuaternion = AutoMovieGeometryRotationOperations.shortestArcBetween(
    UPWARD,
    up,
  );
  return {
    distance: gap.distance,
    arm: subtract(gap.pointB, at.position),
    up,
    level: [rotateVector(lean, ALONG_X), rotateVector(lean, ALONG_Z)],
    bounded: gap.least,
  };
}

function workspaceOf(
  under: Body,
  over: Body,
): AutoMovieGeometrySurfaceGapOperations.ISurfaceGapWorkspace {
  const own: WeakMap<Body, AutoMovieGeometrySurfaceGapOperations.ISurfaceGapWorkspace> = WORKSPACES.get(under) ??
    new WeakMap();
  WORKSPACES.set(under, own);
  const work: AutoMovieGeometrySurfaceGapOperations.ISurfaceGapWorkspace = own.get(over) ??
    AutoMovieGeometrySurfaceGapOperations.createSurfaceGapWorkspace([under, over]);
  own.set(over, work);
  return work;
}
