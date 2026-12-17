import type {
  AutoMovieVector3Tuple,
  IAutoMovieMesh,
} from "@automovie/interface";

import type { IHumanBrowField } from "./IHumanBrowField";
import type { IHumanBrowRidge } from "./IHumanBrowRidge";
import type { IHumanBrowSkin } from "./IHumanBrowSkin";
import type { IHumanBrowSurface } from "./IHumanBrowSurface";

/**
 * Bind a frontal paint field to material vertices. Each vertex keeps the
 * best projected incident triangle so a posed tangent can be reconstructed
 * with the same barycentric differential as the skin itself.
 */
export function prepareHumanBrowField(
  skin: IHumanBrowSkin,
  surface: IHumanBrowSurface,
  side: "left" | "right",
  ridge: IHumanBrowRidge,
  thickness: number,
): IHumanBrowField {
  const { medial, centre, tail, front, floor, triangles }: IHumanBrowRidge = ridge;
  // The medial cap radius is half the authored head width. Clip it to
  // the sagittal plane to keep the two sides independent.
  const cap: number = Math.min(ridge.cap, 0.009 * thickness / 2);
  const start: number = medial.lateral - cap;
  const { indices, positions }: IHumanBrowSurface = surface;
  const sign: number = side === "right" ? 1 : -1;
  const support: Map<number, number> = new Map();
  function area(offset: number): number {
    const a: number = 3 * indices[offset]!;
    const b: number = 3 * indices[offset + 1]!;
    const c: number = 3 * indices[offset + 2]!;
    return (positions[b +
      1]! -
      positions[a +
      1]!) * (positions[c +
      2]! -
      positions[a +
      2]!) -
      (positions[c +
        1]! -
        positions[a +
        1]!) * (positions[b +
        2]! -
        positions[a +
        2]!);
  }
  for (const offset of triangles) {
    const projected: number = area(offset);
    if (!(projected > 0 && Number.isFinite(projected))) continue;
    for (let corner: number = 0; corner < 3; ++corner) {
      const vertex: number = indices[offset + corner]!;
      const i: number = vertex * 3;
      const z: number = sign * positions[i + 2]!;
      if (z <= start || z >= tail.lateral ||
          positions[i]! <= front || positions[i + 1]! <= floor) continue;
      const prior: number | undefined = support.get(vertex);
      if (prior === undefined || area(prior) < projected)
        support.set(vertex, offset);
    }
  }
  const rows: number[] = [];
  const mask: number[] = [];
  const corners: number[] = [];
  const derivatives: number[] = [];
  for (
    const vertex of
    [...support.keys()].sort((a: number, b: number): number => a - b)
  ) {
    const z: number = sign * positions[3 * vertex + 2]!;
    const first: boolean = z < centre.lateral;
    const a: number = first ? start : centre.lateral;
    const b: number = first ? centre.lateral : tail.lateral;
    const t: number = (z - a) / (b - a);
    const height: number = z < medial.lateral
      ? medial.height
      : ridge.height.at(z);
    // IAutoMovieHumanBrowAppearance documents 9 mm at the medial
    // canthus and 2 mm at the tail. Linear taper over the measured
    // support is a pilot convention.
    const span: number = Math.max(0, z - medial.lateral) /
      (tail.lateral -
      medial.lateral);
    const width: number = (0.009 * (1 - span) + 0.002 * span) * thickness;
    const v: number = (positions[3 * vertex + 1]! - height) / (width / 2);
    const head: number = z < medial.lateral ? (medial.lateral - z) / cap : 0;
    const radius2: number = v * v + head * head;
    if (!(radius2 < 1)) continue;
    // Rajput, 2021, doi:10.1055/s-0041-1739253 describes upward
    // medial growth, converging middle rows and a descending tail.
    // Linear blends between those chart directions are conventional,
    // not observed follicle counts, lengths or individual growth angles.
    const outward: number = first ? t : 1;
    const up: number = first ? 1 - t - t * v : -(1 - t) * v - t;
    const reach: number = first ? 1 - t : t;
    // The head fades quadratically from the eye centre. The tail has
    // a narrowing width as well, so use the ellipse's chord fraction
    // there. Both branches have zero slope at the centre.
    // Directional attenuation uses the squared transverse distance of
    // the chart offset from the local growth line. At the middle of
    // the centreline the brush has unit opacity.
    const cross: number = v * outward;
    const fade: number = first
      ? 1 - reach * reach
      : Math.sqrt(1 - reach * reach);
    const opacity: number = fade * Math.sqrt(1 - radius2) *
      (1 - cross * cross / (outward * outward + up * up));
    const offset: number = support.get(vertex)!;
    const i: number = 3 * indices[offset]!;
    const j: number = 3 * indices[offset + 1]!;
    const k: number = 3 * indices[offset + 2]!;
    const determinant: number = area(offset);
    const dz: number = sign * outward;
    rows.push(vertex);
    mask.push(opacity);
    corners.push(i, j, k);
    derivatives.push(
      (up * (positions[k + 2]! - positions[i + 2]!) - dz * (positions[k + 1]! - positions[i + 1]!)) / determinant,
      (dz * (positions[j + 1]! - positions[i + 1]!) - up * (positions[j + 2]! - positions[i + 2]!)) / determinant,
    );
  }
  if (rows.length === 0)
    throw new Error(side + " brow has no supported skin samples");
  const revision: string = skin.revision;
  const owner: IAutoMovieMesh = skin.bodyMesh;
  const count: number = positions.length;
  const faces: Uint32Array = Uint32Array.from(corners);
  const weights: Float64Array = Float64Array.from(derivatives);
  return {
    vertices: Uint32Array.from(rows),
    envelope: Float64Array.from(mask),
    direction(
      current: IHumanBrowSkin,
      posed: ArrayLike<number>,
      row: number,
    ): AutoMovieVector3Tuple {
      if (
        current !== skin || current.bodyMesh !== owner || current.revision !== revision || posed.length !== count
      )
        throw new Error("Brow direction needs its original skin generation");
      if (!Number.isInteger(row) || row < 0 || 3 * row >= faces.length)
        throw new RangeError("Invalid brow paint row");
      const i: number = faces[3 * row]!;
      const j: number = faces[3 * row + 1]!;
      const k: number = faces[3 * row + 2]!;
      const u: number = weights[2 * row]!;
      const v: number = weights[2 * row + 1]!;
      const ax: number = posed[j]! - posed[i]!;
      const ay: number = posed[j + 1]! - posed[i + 1]!;
      const az: number = posed[j + 2]! - posed[i + 2]!;
      const bx: number = posed[k]! - posed[i]!;
      const by: number = posed[k + 1]! - posed[i + 1]!;
      const bz: number = posed[k + 2]! - posed[i + 2]!;
      // A collapsed chart can still carry a nonzero vector along its
      // surviving edge. Such a vector has no unique surface tangent plane.
      const area: number = Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx);
      if (!(area > 0 && Number.isFinite(area)))
        throw new Error("Degenerate posed brow triangle");
      const x: number = u * ax + v * bx;
      const y: number = u * ay + v * by;
      const z: number = u * az + v * bz;
      const length: number = Math.hypot(x, y, z);
      if (!(length > 0 && Number.isFinite(length)))
        throw new Error("Degenerate posed brow tangent");
      return [x / length, y / length, z / length];
    },
  };
}
