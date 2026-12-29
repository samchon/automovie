import type {
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";
import type { IModelForm } from "../model-form/IModelForm";
import { convexCell } from "../model-form/convexCell";
import { readPhysicalBoxCorner } from "../physical-shape/pair/readPhysicalBoxCorner";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";

/**
 * Join convex solids that hold together into as few as fill the same space.
 *
 * Two of them are one where their common hull has just the volume of both, so
 * they share a whole side and nothing between them is filled. A solid that is
 * joined is tried against all others again, so bricks become rows and rows a wall.
 */
export function joinCells(forms: readonly IModelForm[]): IModelForm[] {
  const joined: IJoined[] = [];
  for (const form of forms) {
    let cell: IJoined = makeJoined(form, corners(form));
    for (let i: number = joined.length - 1; i >= 0; --i) {
      const both: IJoined | null = join(joined[i]!, cell);
      if (both === null) continue;
      cell = both;
      joined.splice(i, 1);
      i = joined.length;
    }
    joined.push(cell);
  }
  return joined.map(({ form }: IJoined): IModelForm => form);
}

interface IJoined {
  readonly form: IModelForm;

  /** Corners in the pattern's frame, none for a round solid, which joins nothing. */
  readonly points: readonly IAutoMovieVector3[];
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
  readonly minZ: number;
  readonly maxZ: number;
}

function makeJoined(form: IModelForm, points: readonly IAutoMovieVector3[]): IJoined {
  let minX: number = Infinity;
  let maxX: number = -Infinity;
  let minY: number = Infinity;
  let maxY: number = -Infinity;
  let minZ: number = Infinity;
  let maxZ: number = -Infinity;
  for (let i: number = 0; i < points.length; ++i) {
    const p: IAutoMovieVector3 = points[i]!;
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
    if (p.z < minZ) minZ = p.z;
    if (p.z > maxZ) maxZ = p.z;
  }
  return { form, points, minX, maxX, minY, maxY, minZ, maxZ };
}

function join(a: IJoined, b: IJoined): IJoined | null {
  if (!a.points.length || !b.points.length || !meet(a, b))
    return null;
  const form: IModelForm | null = convexCell([...a.points, ...b.points]);
  if (!form?.cell) return null;
  const { radius, tolerance } = form.cell.hull;
  // Corners that are off by the weld distance change the volume by at most that
  // much over the surface, which the sphere around the hull bounds.
  const slack: number = 4 * Math.PI * radius * radius * tolerance;
  return Math.abs(form.cell.volume - filled(a.form) - filled(b.form)) <= slack
    ? makeJoined(form, form.cell.points)
    : null;
}

/** What the corners of a solid enclose, which for a round one is less than its volume. */
function filled({ cell, volume }: IModelForm): number {
  return cell?.volume ?? volume;
}

/** Whether the cached boxes around two solids come as near as rounding tells. */
function meet(a: IJoined, b: IJoined): boolean {
  const rx: number = Math.max(-a.minX, a.maxX, -b.minX, b.maxX);
  if (Math.max(a.minX, b.minX) - Math.min(a.maxX, b.maxX) > weldDistance(rx))
    return false;
  const ry: number = Math.max(-a.minY, a.maxY, -b.minY, b.maxY);
  if (Math.max(a.minY, b.minY) - Math.min(a.maxY, b.maxY) > weldDistance(ry))
    return false;
  const rz: number = Math.max(-a.minZ, a.maxZ, -b.minZ, b.maxZ);
  return Math.max(a.minZ, b.minZ) - Math.min(a.maxZ, b.maxZ) <= weldDistance(rz);
}

function corners({ solid, frame }: IModelForm): readonly IAutoMovieVector3[] {
  const own: readonly IAutoMovieVector3[] = solid ? cornersOf(solid) : [];
  return own.map(
    preparePoint({ position: frame.translation, rotation: frame.rotation }),
  );
}

function cornersOf(
  solid: IAutoMoviePhysicalShape,
): readonly IAutoMovieVector3[] {
  if (solid.kind === "hull") return solid.points;
  if (solid.kind !== "box") return [];
  return [0, 1, 2, 3, 4, 5, 6, 7].map((corner: number): IAutoMovieVector3 =>
    readPhysicalBoxCorner(solid.halfExtents, corner),
  );
}
