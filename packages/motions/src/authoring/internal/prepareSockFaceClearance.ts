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

const vector: typeof AutoMovieEngineVector3 = AutoMovieEngineVector3;
const refinement: number = AutoMovieEngineFilmTolerance.REFINEMENT;
const thickness: number = refinement / 2;
const padding: IAutoMovieVector3 = { x: thickness, y: thickness, z: thickness };
const paddingAxes: readonly IAutoMovieVector3[] = [
  { x: thickness, y: 0, z: 0 },
  { x: 0, y: thickness, z: 0 },
  { x: 0, y: 0, z: thickness },
];
const identity: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
const certify: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeGjk> =
  AutoMovieEnginePhysics.preparePhysicalShapeGjk(refinement);

/** Read exact signed contact unless the displayed pair is proved separate. */
export function prepareSockFaceClearance(
  endpoints: readonly IAutoMovieVector3[],
  sweep: IAutoMoviePropBox,
): SockFaceClearance {
  const position: IAutoMovieVector3 = vector.mean(endpoints);
  const pose: IAutoMovieRigidTransform = { position, rotation: identity.rotation };
  // Translate and pad the extrema in the exact order used for the vertices.
  // Each component operation is monotone, so this encloses the whole cloud.
  const padded: IAutoMoviePropBox = {
    min: vector.add(
      position,
      vector.subtract(vector.subtract(sweep.min, position), padding),
    ),
    max: vector.add(
      position,
      vector.add(vector.subtract(sweep.max, position), padding),
    ),
  };
  let points: readonly IAutoMovieVector3[] | undefined;
  let vertices: AutoMovieEnginePhysicsGjkTypes.ISolid | undefined;
  let cloth: IPlacedFace | undefined;
  return (probe, limb): number | undefined => {
    // Each bound concerns the one displayed rigid placement.
    if (sockFaceBoundsGap(padded, limb.bounds) >= refinement) return undefined;
    points ??= paddedFacePoints(endpoints, position);
    vertices ??= {
      points: points.map(
        (point): IAutoMovieVector3 => vector.add(position, point),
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

/** The largest directed gap between two boxes in the passage frame. */
export function sockFaceBoundsGap(
  a: IAutoMoviePropBox,
  b: IAutoMoviePropBox,
): number {
  return Math.max(
    a.min.x - b.max.x,
    b.min.x - a.max.x,
    a.min.y - b.max.y,
    b.min.y - a.max.y,
    a.min.z - b.max.z,
    b.min.z - a.max.z,
  );
}

/** The centered input points shared by the separation proof and exact hull. */
function paddedFacePoints(
  endpoints: readonly IAutoMovieVector3[],
  centre: IAutoMovieVector3,
): IAutoMovieVector3[] {
  return endpoints.flatMap(
    (endpoint): IAutoMovieVector3[] => {
      const point: IAutoMovieVector3 = vector.subtract(endpoint, centre);
      return paddingAxes.flatMap((axis): IAutoMovieVector3[] => [
        vector.add(point, axis),
        vector.subtract(point, axis),
      ]);
    },
  );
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
      transform: identity,
      points: hull.vertices,
      hull: { ...hull, buried: 0 },
    });
  return { geometry, bounds: geometry.bounds(pose) };
}

interface IPlacedFace {
  geometry: ISockFaceProbe["geometry"];
  bounds: IAutoMoviePropBox;
}

export interface ISockFaceProbe {
  geometry: ReturnType<typeof AutoMovieEnginePhysics.prepareShapeContact>;
  placeSolid(pose: IAutoMovieRigidTransform): AutoMovieEnginePhysicsGjkTypes.ISolid;
}

export interface ISockObservedSolid {
  pose: IAutoMovieRigidTransform;
  bounds: IAutoMoviePropBox;
  solid?: AutoMovieEnginePhysicsGjkTypes.ISolid;
}

/** Undefined denotes a proved clear pair. */
export type SockFaceClearance = (
  probe: ISockFaceProbe,
  limb: ISockObservedSolid,
) => number | undefined;
