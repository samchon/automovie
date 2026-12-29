import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieRigSolid,
  IAutoMovieRigSolidGround,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISolidSize } from "./ISolidSize";
import { boundPoints } from "./boundPoints";
import { boxCorners } from "./boxCorners";

const { hypot } = AutoMovieGeometryMath;
const { rotateVector } = AutoMovieGeometryQuaternion;
const { preparePoint } = AutoMovieGeometryRigidTransform;
const { dot: vDot, length: vLength, scale: vScale, subtract: vSubtract } = AutoMovieGeometryVector3;

/**
 * Describe a solid by points with a ball or a disc on each.
 *
 * It is exact for a ball, a capsule, a box, a cylinder and a hull. The points of a mesh
 * have no limit in number, so the box around them in the axes of the link stands for them.
 */
export function measureSolid(
  solid: Exclude<IAutoMovieRigSolid, IAutoMovieRigSolidGround>,
): ISolidSize {
  const place: (point: IAutoMovieVector3) => IAutoMovieVector3 = preparePoint(
    solid.transform,
  );
  const pack = (points: readonly IAutoMovieVector3[]): Float64Array => Float64Array.from(
    points.map(place).flatMap(({ x, y, z }) => [x, y, z]),
  );
  switch (solid.kind) {
    case "sphere":
      return widen(pack([{ x: 0, y: 0, z: 0 }]), solid.radius);
    case "capsule":
      return widen(
        pack([
          { x: 0, y: solid.halfLength, z: 0 },
          { x: 0, y: -solid.halfLength, z: 0 },
        ]),
        solid.radius,
      );
    case "box": {
      const { x, y, z } = solid.halfExtents;
      const corners: Float64Array = boxCorners([-x, -y, -z], [x, y, z]);
      return widen(
        pack(
          Array.from({ length: 8 }, (_, at) => ({
            x: corners[3 * at]!,
            y: corners[3 * at + 1]!,
            z: corners[3 * at + 2]!,
          })),
        ),
        0,
      );
    }
    case "hull":
      return widen(pack(solid.points), 0);
    case "mesh": {
      const { positions } = solid;
      const { least, most } = boundPoints(
        pack(
          Array.from({ length: positions.length / 3 }, (_, at) => ({
            x: positions[3 * at]!,
            y: positions[3 * at + 1]!,
            z: positions[3 * at + 2]!,
          })),
        ),
      );
      return widen(boxCorners(least, most), 0);
    }
    case "cylinder": {
      const ends: readonly IAutoMovieVector3[] = [solid.halfLength, -solid.halfLength].map(
        (y) => ({ x: 0, y, z: 0 }),
      );
      const axis: IAutoMovieVector3 = rotateVector(
        solid.transform.rotation,
        { x: 0, y: 1, z: 0 },
      );
      const lever: number = Math.max(...ends.map(place).map((end) => {
        const along: number = vDot(end, axis);
        const across: number = vLength(vSubtract(end, vScale(axis, along)));
        return hypot(along, across + solid.radius);
      }));
      return {
        points: pack(ends),
        radius: 0,
        disc: { axis, radius: solid.radius },
        lever,
        arm: lever,
      };
    }
  }
}

function widen(points: Float64Array, radius: number): ISolidSize {
  let longest: number = 0;
  for (let at: number = 0; at < points.length; at += 3)
    longest =
      Math.max(longest, hypot(points[at]!, points[at + 1]!, points[at + 2]!));
  let bounds: Float64Array | undefined;
  if (points.length > 12) {
    let minX: number = points[0]!;
    let maxX: number = minX;
    let minY: number = points[1]!;
    let maxY: number = minY;
    let minZ: number = points[2]!;
    let maxZ: number = minZ;
    for (let at: number = 3; at < points.length; at += 3) {
      const px: number = points[at]!;
      const py: number = points[at + 1]!;
      const pz: number = points[at + 2]!;
      if (px < minX) minX = px;
      else if (px > maxX) maxX = px;
      if (py < minY) minY = py;
      else if (py > maxY) maxY = py;
      if (pz < minZ) minZ = pz;
      else if (pz > maxZ) maxZ = pz;
    }
    bounds = Float64Array.of(
      0.5 * (minX + maxX),
      0.5 * (minY + maxY),
      0.5 * (minZ + maxZ),
      0.5 * (maxX - minX) + 4 * Number.EPSILON * (Math.abs(minX) + Math.abs(maxX)),
      0.5 * (maxY - minY) + 4 * Number.EPSILON * (Math.abs(minY) + Math.abs(maxY)),
      0.5 * (maxZ - minZ) + 4 * Number.EPSILON * (Math.abs(minZ) + Math.abs(maxZ)),
    );
  }
  return {
    points,
    radius,
    disc: null,
    lever: longest + radius,
    arm: longest,
    ...(bounds !== undefined && { bounds }),
  };
}
