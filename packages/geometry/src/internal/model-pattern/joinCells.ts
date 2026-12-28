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
    let cell: IJoined = { form, points: corners(form) };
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
}

function join(a: IJoined, b: IJoined): IJoined | null {
  if (!a.points.length || !b.points.length || !meet(a.points, b.points))
    return null;
  const form: IModelForm | null = convexCell([...a.points, ...b.points]);
  if (!form?.cell) return null;
  const { radius, tolerance } = form.cell.hull;
  // Corners that are off by the weld distance change the volume by at most that
  // much over the surface, which the sphere around the hull bounds.
  const slack: number = 4 * Math.PI * radius * radius * tolerance;
  return Math.abs(form.cell.volume - filled(a.form) - filled(b.form)) <= slack
    ? { form, points: form.cell.points }
    : null;
}

/** What the corners of a solid enclose, which for a round one is less than its volume. */
function filled({ cell, volume }: IModelForm): number {
  return cell?.volume ?? volume;
}

/** Whether the boxes around two solids come as near as rounding tells. */
function meet(
  a: readonly IAutoMovieVector3[],
  b: readonly IAutoMovieVector3[],
): boolean {
  return (["x", "y", "z"] as const).every((axis): boolean => {
    const [low, high] = span(a, axis);
    const [least, most] = span(b, axis);
    const reach: number = Math.max(-low, high, -least, most);
    return Math.max(low, least) - Math.min(high, most) <= weldDistance(reach);
  });
}

function span(
  points: readonly IAutoMovieVector3[],
  axis: "x" | "y" | "z",
): readonly [number, number] {
  let [low, high] = [Infinity, -Infinity];
  for (const point of points)
    [low, high] = [Math.min(low, point[axis]), Math.max(high, point[axis])];
  return [low, high];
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
