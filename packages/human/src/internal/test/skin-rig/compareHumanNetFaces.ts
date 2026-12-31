import { AutoMovieGeometrySolidVector, type AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

type Skin = Pick<AutoMovieGeometryLoftAssembly.IMesh, "positions" | "normals">;

interface IFace {
  area: AutoMovieVector3Tuple;
  out: AutoMovieVector3Tuple;
  dots: number[];
}

interface IWitness {
  offset: number;
  vertices: number[];
  before: number[];
  after: number[];
  moved: number;
  rotated: number;
}

interface IChanges {
  positionsOnly: number;
  normalsOnly: number;
  either: number;
  together: number;
}

interface IComparison {
  kept: number;
  resolved: number;
  added: number;
  changes: IChanges;
  first: IWitness | null;
}

/**
 * Compare turned faces by their offsets in the same index buffer.
 *
 * For a new reversal, exchange just the positions or just the normals. Each
 * count says which exchanges reproduce the reversal, without assigning its
 * cause to either the contour or the transfer. The first witness gives twice
 * the signed projected area at each corner in square millimetres.
 */
export function compareHumanNetFaces(
  indices: Uint32Array, source: Skin, target: Skin, original: readonly number[], turned: readonly number[],
): IComparison {
  const was: ReadonlySet<number> = new Set(original);
  const changes: IChanges = { positionsOnly: 0, normalsOnly: 0, either: 0, together: 0 };
  let kept: number = 0;
  const read = (from: Float64Array, id: number): AutoMovieVector3Tuple =>
    [from[3 * id]!, from[3 * id + 1]!, from[3 * id + 2]!];
  const at = (offset: number): IWitness => {
    const vertices: number[] = [indices[offset]!, indices[offset + 1]!, indices[offset + 2]!];
    const face = ({ positions, normals }: Skin): IFace => {
      const [a, b, c]: AutoMovieVector3Tuple[] = vertices.map((id) => read(positions, id));
      const area: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(AutoMovieGeometrySolidVector.sub(b!, a!), AutoMovieGeometrySolidVector.sub(c!, a!));
      const corners: AutoMovieVector3Tuple[] = vertices.map((id) => read(normals, id));
      const out: AutoMovieVector3Tuple = corners.reduce((sum, n) => AutoMovieGeometrySolidVector.add(sum, n));
      return { area, out, dots: corners.map((n) => AutoMovieGeometrySolidVector.dot(area, n)) };
    };
    const before: IFace = face(source);
    const after: IFace = face(target);
    return {
      offset, vertices, before: before.dots, after: after.dots,
      moved: AutoMovieGeometrySolidVector.dot(after.area, before.out), rotated: AutoMovieGeometrySolidVector.dot(before.area, after.out),
    };
  };
  let first: IWitness | null = null;
  for (const offset of turned) {
    if (was.has(offset)) {
      ++kept;
      continue;
    }
    const witness: IWitness = at(offset);
    first ??= witness;
    const moved: boolean = witness.moved <= 0;
    const rotated: boolean = witness.rotated <= 0;
    if (moved && rotated) ++changes.either;
    else if (moved) ++changes.positionsOnly;
    else if (rotated) ++changes.normalsOnly;
    else ++changes.together;
  }
  return { kept, resolved: original.length - kept, added: turned.length - kept, changes, first };
}
