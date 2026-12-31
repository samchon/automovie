import type {
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentCollisionShape,
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

import { orient3d } from "../binary64/orient3d";
import { buildPhysicalHullFaces } from "../convex-hull/physical-hull/buildPhysicalHullFaces";
import { placedExtent } from "../family/placedExtent";
import type { IModelForm } from "../model-form/IModelForm";
import { convexCell } from "../model-form/convexCell";
import { primitiveForm } from "../model-form/primitiveForm";
import { restExtent } from "../model-runtime/restExtent";
import { inverse, prepareCompose, preparePoint } from "../rigid-transforms/rigidTransform";
import { of } from "../rigid-transforms/transform/of";
import { prepareCrossingShare } from "../surface-tree/prepareCrossingShare";
import { addScaled, boxCorners, cross, length, mean, scale, subtract } from "../vectors/vector3";
import type { IEnvironmentState } from "./IEnvironmentState";
import { environmentFrame } from "./environmentFrame";
import { environmentShape } from "./environmentShape";

type Hull = IAutoMoviePhysicalHullFaces.IHull;
type Point = IAutoMovieVector3;

/** Partition each real solid in its placement frame and publish the same cells to all readers. */
export function subtractHostCells(
  state: IEnvironmentState, placements: IAutoMovieEnvironment.IPlacement[],
  cutters: ReadonlyMap<string, Point[][]>,
): void {
  if (!cutters.size) return;
  const indices = new Map(placements.map((p, i) => [p.id, i]));
  const pieces = new Map<string, IAutoMovieEnvironmentCollisionShape[]>();
  for (const shape of state.collisions) {
    if (!cutters.has(shape.entryId)) continue;
    let group = pieces.get(shape.entryId);
    if (!group) pieces.set(shape.entryId, group = []);
    group.push(shape);
  }
  const changed = new Set<string>();
  const solids: IAutoMovieEnvironmentCollisionShape[] = [];
  const obstacles: IEnvironmentState.ISweeps["obstacles"] = [];
  for (const [i, drawing] of state.drawings.entries()) {
    const id = drawing.placement;
    const group = pieces.get(id);
    const index = indices.get(id);
    if (!group || index === undefined) continue;
    const placement = placements[index]!;
    const local = inverse(placement.frame);
    const toLocal = preparePoint(local);
    const tools = cutters.get(id)!.map((points) => points.map(toLocal));
    const boxes = tools.map(axisBox);
    let cuts: Plane[][] | undefined;
    const forms: IModelForm[] = [];
    let removed = false;
    for (const shape of group) {
      const g = shape.geometry;
      if (g.kind !== "box" && g.kind !== "hull") continue;
      const points = g.kind === "box" ? boxCorners(scale(g.halfExtents, -1), g.halfExtents) : g.points;
      const place = preparePoint(prepareCompose(local)(shape.frame));
      const vertices = points.map(place);
      const box = axisBox(vertices);
      if (box && boxes.every((b) => b !== null)) {
        let rows = [box];
        for (const tool of boxes) rows = rows.flatMap((row) => {
          const rest = subtractBox(row, tool!);
          if (rest[0] !== row) removed = true;
          return rest;
        });
        for (const { min, max } of rows) forms.push(primitiveForm({
          type: "box", width: max.x - min.x, height: max.y - min.y, depth: max.z - min.z,
        }, of(mean([min, max]), environmentFrame().rotation)));
        continue;
      }
      cuts ??= tools.map((tool) => buildPhysicalHullFaces(tool, false).faces.map(({ loop }) => facePlane(loop)));
      let cells = [buildPhysicalHullFaces(vertices, false)];
      for (const cut of cuts) {
        if (!cut.length) continue;
        cells = cells.flatMap((cell) => {
          const rest = difference(cell, cut);
          if (rest[0] !== cell) removed = true;
          return rest;
        });
      }
      for (const cell of cells) {
        const form = residual(cell);
        if (form) forms.push(form);
      }
    }
    if (!removed) continue;
    changed.add(id);
    const frame = placement.frame;
    const parts = forms.map((form, j) => {
      const name = "cut-" + j;
      const shape = { ...form.solid!, id: name, transform: {
        position: form.frame.translation, rotation: form.frame.rotation,
      } };
      const solid = environmentShape(id, name, 0, frame, shape, true, group[0]!.material);
      solids.push(solid);
      obstacles.push({ node: id, bounds: solid.bounds,
        box: shape.kind === "box" ? { ...shape, transform: solid.frame } : null });
      return { id: name, name, geometry: form.geometry, transform: form.frame,
        material: drawing.model.parts[0]!.material, attachedBone: null };
    });
    state.drawings[i] = { ...drawing, model: { ...drawing.model, parts } };
    const extent = parts.length ? restExtent(parts) : null;
    if (extent) state.extents?.set(id, extent);
    else state.extents?.delete(id);
    placements[index] = { ...placement, anchoredParts: parts.map((p) => p.id),
      bounds: extent ? placedExtent(extent, of(frame.position, frame.rotation)) : null };
  }
  replace(state.collisions, solids, (s) => changed.has(s.entryId));
  replace(state.sweeps.obstacles, obstacles, (s) => changed.has(s.node));

  function replace<T>(rows: T[], added: T[], remove: (row: T) => boolean): void {
    let count = 0;
    for (const row of rows) if (!remove(row)) rows[count++] = row;
    rows.length = count;
    for (const row of added) rows.push(row);
  }
}

/** Three corners of a cutter face as flat XYZ triples, counter clockwise seen from outside. */
type Plane = readonly [
  ax: number, ay: number, az: number, bx: number, by: number, bz: number, cx: number, cy: number, cz: number,
];

/**
 * The widest triangle of the fan of a face carries its plane.
 *
 * Corners that rounding leaves almost on one line stand within the weld distance of the face, but a
 * plane through them can lean to any side of it.
 */
function facePlane(loop: readonly Point[]): Plane {
  const a = loop[0]!;
  let b = loop[1]!;
  let c = loop[2]!;
  let widest = length(cross(subtract(b, a), subtract(c, a)));
  for (let i = 3; i < loop.length; ++i) {
    const area = length(cross(subtract(loop[i - 1]!, a), subtract(loop[i]!, a)));
    if (area <= widest) continue;
    widest = area;
    b = loop[i - 1]!;
    c = loop[i]!;
  }
  return [a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z];
}

/** The first cutter plane a point lies outside assigns its unique residual cell. */
function difference(source: Hull, cut: readonly Plane[]): Hull[] {
  let inside = source;
  const rest: Hull[] = [];
  for (const plane of cut) {
    // Only the sign is exact. Its size does not measure the distance from the plane.
    const sides = new Map<Point, number>();
    const positive: Point[] = [];
    const negative: Point[] = [];
    const on: Point[] = [];
    for (const p of inside.vertices) {
      const side = -orient3d(...plane, p.x, p.y, p.z);
      sides.set(p, side);
      if (side > 0) positive.push(p);
      else if (side < 0) negative.push(p);
      else on.push(p);
    }
    if (!negative.length) return [source];
    if (!positive.length) continue;
    for (const { loop } of inside.faces) {
      for (const [index, a] of loop.entries()) {
        const b = loop[(index + 1) % loop.length]!;
        // Adjacent faces traverse each edge in opposite directions.
        if (sides.get(a)! > 0 && sides.get(b)! < 0) {
          const share = prepareCrossingShare([a.x, a.y, a.z, b.x, b.y, b.z, b.x, b.y, b.z], 0, plane, 0)(0);
          on.push(addScaled(a, subtract(b, a), share));
        }
      }
    }
    const outside = buildPhysicalHullFaces([...positive, ...on], false);
    if (outside.faces.length) rest.push(outside);
    inside = buildPhysicalHullFaces([...negative, ...on], false);
    if (!inside.faces.length) return [source];
  }
  return rest;
}

function residual(cell: Hull): IModelForm | null {
  if (cell.faces.length === 6 && cell.vertices.length === 8 &&
      cell.faces.every(({ normal: n }) => Number(n.x !== 0) + Number(n.y !== 0) + Number(n.z !== 0) === 1)) {
    const center = mean(cell.vertices);
    const extent = (axis: keyof Point): number => {
      const values = cell.vertices.map((p) => p[axis]);
      return Math.max(...values) - Math.min(...values);
    };
    return primitiveForm({ type: "box", width: extent("x"), height: extent("y"), depth: extent("z") },
      of(center, environmentFrame().rotation));
  }
  return convexCell(cell.vertices);
}

type Box = { min: Point; max: Point };

/** Keep exact coordinate intervals through clipping. Hull welding can collapse a thin residual. */
function axisBox(points: readonly Point[]): Box | null {
  if (points.length !== 8) return null;
  const min = { ...points[0]! };
  const max = { ...points[0]! };
  for (const axis of ["x", "y", "z"] as const) {
    const values = new Set(points.map((point) => point[axis]));
    if (values.size !== 2) return null;
    min[axis] = Math.min(...values);
    max[axis] = Math.max(...values);
  }
  let corners = 0;
  for (const p of points) {
    const index = (p.x === max.x ? 4 : 0) + (p.y === max.y ? 2 : 0) + (p.z === max.z ? 1 : 0);
    corners |= 1 << index;
  }
  return corners === 255 ? { min, max } : null;
}

function subtractBox(source: Box, tool: Box): Box[] {
  const rest: Box[] = [];
  let { min, max } = source;
  for (const axis of ["x", "y", "z"] as const) {
    const low = tool.min[axis];
    const high = tool.max[axis];
    if (high <= min[axis] || low >= max[axis]) return [source];
    if (low > min[axis]) {
      rest.push({ min, max: { ...max, [axis]: low } });
      min = { ...min, [axis]: low };
    }
    if (high < max[axis]) {
      rest.push({ min: { ...min, [axis]: high }, max });
      max = { ...max, [axis]: high };
    }
  }
  return rest;
}
