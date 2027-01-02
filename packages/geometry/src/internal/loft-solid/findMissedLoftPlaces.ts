import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import { prepareNearestSurfacePoint } from "../mesh-nearest/prepareNearestSurfacePoint";
import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftFaceBound } from "./ILoftFaceBound";
import type { ILoftMesh } from "./ILoftMesh";
import { isSameLoftFrame } from "./isSameLoftFrame";
import { leaveLoftFrame } from "./leaveLoftFrame";
import { prepareLoftReach } from "./prepareLoftReach";
import { pruneLoftComposition } from "./pruneLoftComposition";
import { slopeLoftReading } from "./slopeLoftReading";

/**
 * Find places of the joined surface that no face of a mesh lies near.
 *
 * Every piece of the surface runs along a part or along the round between parts. So the
 * places are read on the parts, at most a detail of the part from each other, and are
 * brought onto the joined surface. What is buried or cut away there does not count.
 *
 * A place counts only where the surface is proved to pass it, and where every face is
 * farther than the tolerance from that surface. So each is a miss. A piece between the
 * places can still be missed without a word.
 *
 * @param symmetric The mesh and the tree are their own reflection across x = 0, so only
 *   the places on one side are read and counted.
 */
export function findMissedLoftPlaces(
  tree: ILoftComposition,
  { indices, positions }: Pick<ILoftMesh, "indices" | "positions">,
  symmetric: boolean,
  tolerance: number,
  prepared?: {
    readonly loftReach?: ReturnType<typeof prepareLoftReach>;
    readonly nearest?: ReturnType<typeof prepareNearestSurfacePoint>;
  },
): ILoftFaceBound["missed"] {
  const { read, reach } = prepared?.loftReach ?? prepareLoftReach(tree, tolerance);
  const nearest = prepared?.nearest ?? prepareNearestSurfacePoint(positions, indices);
  let count: number = 0;
  let at: ILoftFaceBound["missed"]["at"] = null;
  const ask = (place: AutoMovieVector3Tuple, detail: number): void => {
    if (symmetric && place[0] < 0) return;
    const limit: number = Math.max(2 * tolerance, detail);
    const spread: number = limit + tolerance;
    // The place moves by the limit at most, and the surface is looked for within the tolerance of it.
    let near: ILoftComposition | null = pruneLoftComposition(tree, ...place, spread, limit);
    const reading: ILoftComposition.IReading | null = near && read(near, place, limit);
    if (near === null || reading === null || reading.distance <= -limit) return;
    const out: AutoMovieVector3Tuple | null = AutoMovieGeometrySolidVector.unit(slopeLoftReading(reading));
    if (out === null) return;
    const landed: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(place, AutoMovieGeometrySolidVector.scale(out, -reading.distance));
    // A cut can land farther than the limit, beyond the spread the first shortening holds.
    if (reading.distance > limit)
      near = pruneLoftComposition(tree, ...landed, spread, limit);
    const { within } = reach(near, landed, out);
    if (within > tolerance || nearest(landed, { within: tolerance + within }) !== null) return;
    ++count;
    at ??= landed;
  };
  for (const { solid: { detail, positions: p, triangles }, frame } of listPlaced(tree))
    for (let k: number = 0; k < triangles.length; k += 3) {
      const [a, b, c]: AutoMovieVector3Tuple[] = [0, 1, 2].map((i) => {
        const o: number = 3 * triangles[k + i]!;
        return leaveLoftFrame(frame, p[o]!, p[o + 1]!, p[o + 2]!);
      });
      const longest: number = Math.max(AutoMovieGeometrySolidVector.distance(a!, b!), AutoMovieGeometrySolidVector.distance(b!, c!), AutoMovieGeometrySolidVector.distance(c!, a!));
      const parts: number = Math.max(1, Math.ceil(longest / detail));
      const middle = (u: number, v: number): AutoMovieVector3Tuple =>
        AutoMovieGeometrySolidVector.combine([[1 - (u + v) / parts, a!], [u / parts, b!], [v / parts, c!]]);
      for (let i: number = 0; i < parts; ++i)
        for (let j: number = 0; i + j < parts; ++j) {
          ask(middle(i + 1 / 3, j + 1 / 3), detail);
          if (i + j + 1 < parts) ask(middle(i + 2 / 3, j + 2 / 3), detail);
        }
    }
  return { count, at };
}

/** Parts of a tree, each once where it stands twice in one place. */
function listPlaced(tree: ILoftComposition): ILoftComposition.IPart[] {
  const parts: ILoftComposition.IPart[] = [];
  const walk = (node: ILoftComposition): void => {
    if (node.type !== "part") node.children.forEach(walk);
    else if (!parts.some(({ solid, frame }) => solid === node.solid && isSameLoftFrame(frame, node.frame)))
      parts.push(node);
  };
  walk(tree);
  return parts;
}
