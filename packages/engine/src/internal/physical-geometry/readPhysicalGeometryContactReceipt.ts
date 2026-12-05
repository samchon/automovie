import type {
  IAutoMovieContactReceipt,
  IAutoMoviePhysicalShapeBounds,
  IAutoMoviePhysicalShapePairContact,
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

type Collider = IAutoMoviePreparePhysicalGeometry.ICollider;
type Shape = Omit<Collider, "pose">;
type Bounds = IAutoMoviePhysicalShapeBounds.IResult;

/**
 * The shared broad-phase test and exact receipt, with the narrow-phase witness
 * read only inside the prediction margin.
 */
export function readPhysicalGeometryContactReceipt(
  a: Shape,
  b: Shape,
  t: number,
  prediction: number,
  boundsA: Bounds,
  boundsB: Bounds,
  witness: () => IAutoMoviePhysicalShapePairContact,
): IAutoMovieContactReceipt | null {
  if (
    AXES.some(
      (axis: keyof IAutoMovieVector3): boolean =>
        Math.max(
          boundsA.min[axis] - boundsB.max[axis],
          boundsB.min[axis] - boundsA.max[axis],
        ) > prediction,
    )
  )
    return null;
  const measured: IAutoMoviePhysicalShapePairContact = witness();
  if (measured.distance > prediction) return null;
  return {
    id: `geometry:${a.body}/${a.bone}/${a.shape.id}:${b.body}/${b.bone}/${b.shape.id}:${t}`,
    source: "geometric",
    start: t,
    end: t,
    a: {
      body: a.body,
      bone: a.bone,
      shape: a.shape.id,
      material: a.shape.material,
    },
    b: {
      body: b.body,
      bone: b.bone,
      shape: b.shape.id,
      material: b.shape.material,
    },
    point: AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.add(measured.pointA, measured.pointB),
      0.5,
    ),
    normal: measured.normal,
    impulse: null,
    separation: measured.distance,
    compression: Math.max(0, -measured.distance),
  };
}

const AXES: readonly (keyof IAutoMovieVector3)[] = ["x", "y", "z"];
