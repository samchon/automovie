import type {
  IAutoMoviePhysicalShape,
  IAutoMovieTransform,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { writeSineCosine } from "../binary64/binary64Operations/writeSineCosine";
import { prepareVertices } from "../convex-hull/planarHull/prepareVertices";
import { compose } from "../rigid-transforms/transform/compose";
import { of } from "../rigid-transforms/transform/of";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { add } from "../vectors/vector3";
import type { IProjectedPhysicalShape } from "./IProjectedPhysicalShape";

/** Sides of the polygon about a circle. It passes the circle by at most 0.87 % of the radius. */
const CIRCLE_SIDES: number = 24;

/**
 * Project a placed solid along `+Z` of a frame onto its XY plane, with its extent along `Z`.
 *
 * Boxes and hulls project exactly. A round silhouette becomes the polygon about it, so that
 * a passage beside it is never stated wider than it is.
 *
 * @param toFrame The space in which the shape stands to the frame of the plane.
 */
export function projectPhysicalShapeToXY(
  shape: IAutoMoviePhysicalShape,
  toFrame: IAutoMovieTransform,
): IProjectedPhysicalShape {
  const { translation, rotation }: IAutoMovieTransform = compose(
    toFrame,
    of(shape.transform.position, shape.transform.rotation),
  );
  const reach: number =
    shape.kind === "sphere" || shape.kind === "capsule" ? shape.radius : 0;
  const centers: readonly IAutoMovieVector3[] = corners(shape).map((corner) =>
    add(translation, rotateVector(rotation, corner)),
  );
  const depths: readonly number[] = centers.map(({ z }) => z);
  return {
    ring: prepareVertices("x", "y")(reach === 0 ? centers.map(flat) : round()),
    near: Math.min(...depths) - reach,
    far: Math.max(...depths) + reach,
  };

  function round(): IAutoMovieVector2[] {
    const outer: number = reach / cosBinary64(Math.PI / CIRCLE_SIDES);
    const turn: Float64Array = new Float64Array(2);
    const points: IAutoMovieVector2[] = [];
    for (let i: number = 0; i < CIRCLE_SIDES; ++i) {
      writeSineCosine((2 * Math.PI * i) / CIRCLE_SIDES, turn, 0);
      for (const { x, y } of centers)
        points.push({ x: x + outer * turn[1]!, y: y + outer * turn[0]! });
    }
    return points;
  }
}

function flat({ x, y }: IAutoMovieVector3): IAutoMovieVector2 {
  return { x, y };
}

/** The points whose hull, grown by the radius of the shape, is the shape. */
function corners(shape: IAutoMoviePhysicalShape): readonly IAutoMovieVector3[] {
  switch (shape.kind) {
    case "sphere":
      return [{ x: 0, y: 0, z: 0 }];
    case "capsule":
      return [-1, 1].map((side) => ({ x: 0, y: side * shape.halfLength, z: 0 }));
    case "box": {
      const { x, y, z } = shape.halfExtents;
      return [-x, x].flatMap((a) =>
        [-y, y].flatMap((b) => [-z, z].map((c) => ({ x: a, y: b, z: c }))),
      );
    }
    case "hull":
      return shape.points;
  }
}
