import type { IAutoMovieMesh, IAutoMovieVector3 } from "@automovie/interface";

import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { cross } from "../vectors/vector3/cross";
import { dot } from "../vectors/vector3/dot";
import { length } from "../vectors/vector3/length";
import { subtract } from "../vectors/vector3/subtract";
import type { IFacePlane } from "./IFacePlane";
import type { IFlatFaceBuffers } from "./IFlatFaceBuffers";
import { appendFlatFace } from "./appendFlatFace";
import { facePlane } from "./facePlane";

export function buildPolyhedron(
  faces: ReadonlyArray<readonly IAutoMovieVector3[]>,
): IAutoMovieMesh {
  if (faces.length === 0) throw new Error("polyhedron needs at least one face");
  const buffers: IFlatFaceBuffers = {
    positions: [],
    normals: [],
    uvs: [],
    indices: [],
  };
  faces.forEach((corners: readonly IAutoMovieVector3[], face: number): void => {
    if (corners.length < 3)
      throw new Error(`polyhedron face[${face}] needs at least three corners`);
    const { normal, rounding, tilt }: IFacePlane = facePlane(corners, face);
    const origin: IAutoMovieVector3 = corners[0]!;
    // Both corners move by their rounding on three axes, and the plane turns.
    if (
      corners.some((corner: IAutoMovieVector3): boolean => {
        const arm: IAutoMovieVector3 = subtract(corner, origin);
        return (
          Math.abs(dot(arm, normal)) >
          2 * Math.sqrt(3) * rounding + tilt * length(arm)
        );
      })
    )
      throw new Error(`polyhedron face[${face}] is not planar`);
    const closing: IAutoMovieVector3 = subtract(
      corners[0]!,
      corners[corners.length - 1]!,
    );
    let incoming: IAutoMovieVector3 = closing;
    let turning: number = 0;
    for (let index: number = 0; index < corners.length; ++index) {
      const outgoing: IAutoMovieVector3 =
        index + 1 === corners.length
          ? closing
          : subtract(corners[index + 1]!, corners[index]!);
      const turn: number = dot(cross(incoming, outgoing), normal);
      // Two ends of each edge move, so a straight corner can seem to turn back
      // by this much area.
      const straight: number =
        2 * Math.sqrt(3) * rounding * (length(incoming) + length(outgoing));
      // Own cross-product dot can overflow binary64 on large coordinates.
      if (turn < -straight || turn === Infinity)
        throw new Error(`polyhedron face[${face}] must be convex`);
      turning += atan2Binary64(Math.max(0, turn), dot(incoming, outgoing));
      incoming = outgoing;
    }
    // A closed planar ring turns a whole number of times; one turn is 2 pi,
    // so anything past 3 pi winds at least twice and its fan overlaps itself.
    if (turning > 3 * Math.PI)
      throw new Error(`polyhedron face[${face}] must be convex`);
    appendFlatFace(buffers, corners, normal, face);
  });
  return { ...buffers, skin: null };
}
