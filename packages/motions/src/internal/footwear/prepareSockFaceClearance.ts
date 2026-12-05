import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEnginePhysicalHullFaces,
  AutoMovieEnginePhysics,
  type AutoMovieEnginePhysicsGjkTypes,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePropBox,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISockFaceProbe } from "./ISockFaceProbe";
import type { ISockObservedSolid } from "./ISockObservedSolid";
import type { SockFaceClearance } from "./SockFaceClearance";
import { sockFaceBoundsGap } from "./sockFaceBoundsGap";

/** Half the film's refinement, the face's padding on each side. */
const THICKNESS: number = AutoMovieEngineFilmTolerance.REFINEMENT / 2;

/** The padding on all three axes, for the swept face's bounds. */
const PADDING: IAutoMovieVector3 = { x: THICKNESS, y: THICKNESS, z: THICKNESS };

/** The padding along each axis, added and subtracted at every endpoint. */
const PADDING_AXES: readonly IAutoMovieVector3[] = [
  { x: THICKNESS, y: 0, z: 0 },
  { x: 0, y: THICKNESS, z: 0 },
  { x: 0, y: 0, z: THICKNESS },
];

/** The identity placement of the swept face's own collider. */
const IDENTITY: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/**
 * Read exact signed contact between a limb solid and one swept sock face,
 * unless the displayed pair is proved separate.
 *
 * The face's endpoint vertices, padded by half the film's refinement, bound
 * every point the face sweeps between two cloth samples. The padded box, a
 * separating plane for the padded points, and only then the exact hull are
 * tried in turn, each prepared on first need.
 */
export function prepareSockFaceClearance(
  endpoints: readonly IAutoMovieVector3[],
  sweep: IAutoMoviePropBox,
  certify: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeGjk>,
): SockFaceClearance {
  const refinement: number = AutoMovieEngineFilmTolerance.REFINEMENT;
  const position: IAutoMovieVector3 = AutoMovieEngineVector3.mean(endpoints);
  const pose: IAutoMovieRigidTransform = {
    position,
    rotation: IDENTITY.rotation,
  };
  // Translate and pad the extrema in the exact order used for the vertices.
  // Each component operation is monotone, so this encloses the whole cloud.
  const padded: IAutoMoviePropBox = {
    min: AutoMovieEngineVector3.add(
      position,
      AutoMovieEngineVector3.subtract(
        AutoMovieEngineVector3.subtract(sweep.min, position),
        PADDING,
      ),
    ),
    max: AutoMovieEngineVector3.add(
      position,
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.subtract(sweep.max, position),
        PADDING,
      ),
    ),
  };
  let points: readonly IAutoMovieVector3[] | undefined;
  let vertices: AutoMovieEnginePhysicsGjkTypes.ISolid | undefined;
  let cloth: IPlacedFace | undefined;
  return (
    probe: ISockFaceProbe,
    limb: ISockObservedSolid,
  ): number | undefined => {
    // Each bound concerns the one displayed rigid placement.
    if (sockFaceBoundsGap(padded, limb.bounds) >= refinement) return undefined;
    points ??= paddedFacePoints(endpoints, position);
    vertices ??= {
      points: points.map(
        (point: IAutoMovieVector3): IAutoMovieVector3 =>
          AutoMovieEngineVector3.add(position, point),
      ),
      radius: 0,
    };
    const solid: AutoMovieEnginePhysicsGjkTypes.ISolid = (limb.solid ??=
      probe.placeSolid(limb.pose));
    // A separating plane for the whole point cloud also clears its hull.
    if (certify(solid, vertices).lower >= refinement) return undefined;
    cloth ??= prepareSweptFace(points, pose);
    return AutoMovieEnginePhysics.readShapePairContact(
      probe.geometry,
      cloth.geometry,
      limb.pose,
      pose,
      [limb.bounds, cloth.bounds],
    ).distance;
  };
}

/** The endpoints about their centre, each padded both ways on every axis. */
function paddedFacePoints(
  endpoints: readonly IAutoMovieVector3[],
  centre: IAutoMovieVector3,
): IAutoMovieVector3[] {
  return endpoints.flatMap((endpoint: IAutoMovieVector3): IAutoMovieVector3[] => {
    const point: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      endpoint,
      centre,
    );
    return PADDING_AXES.flatMap(
      (axis: IAutoMovieVector3): IAutoMovieVector3[] => [
        AutoMovieEngineVector3.add(point, axis),
        AutoMovieEngineVector3.subtract(point, axis),
      ],
    );
  });
}

/** Bind exact contact for an uncertified pair's padded swept face. */
function prepareSweptFace(
  points: readonly IAutoMovieVector3[],
  pose: IAutoMovieRigidTransform,
): IPlacedFace {
  const hull: IAutoMoviePhysicalHullFaces.IHull =
    AutoMovieEnginePhysicalHullFaces.build(points);
  // Only the surface vertices are part of the admitted collider.
  const geometry: ISockFaceProbe["geometry"] =
    AutoMovieEnginePhysics.prepareShapeContact({
      id: "sock-face",
      material: "cloth",
      kind: "hull",
      transform: IDENTITY,
      points: hull.vertices,
      hull: { ...hull, buried: 0 },
    });
  return { geometry, bounds: geometry.bounds(pose) };
}

/** The swept face's exact contact geometry at its placement. */
interface IPlacedFace {
  /** The face hull's exact contact geometry. */
  geometry: ISockFaceProbe["geometry"];

  /** The face hull's bounds at its placement. */
  bounds: IAutoMoviePropBox;
}
