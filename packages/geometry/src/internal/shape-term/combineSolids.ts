import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieMesh,
  IAutoMovieModelReader,
  IAutoMovieSolidCombination as Solid,
} from "@automovie/interface";

import { adjacentFloat64, asinBinary64, sinBinary64 } from "../binary64/binary64Operations";
import {
  type IMotionKeyFraction,
  addMotionKeyFractions as add,
  compareMotionKeyFractions as compare,
  multiplyMotionKeyFractions as multiply,
  roundMotionKeyFraction as rounded,
  subtractMotionKeyFractions as subtract,
  toMotionKeyFraction as exact,
} from "../exact-polynomials/motionKeyFraction";
import { familyFinding } from "../family/familyFinding";
import { exactSignedVolume } from "../mesh-inspection/exactSignedVolume";
import { inspectMeshTopology } from "../mesh-inspection/inspectMeshTopology";
import { measureMeshPieces } from "../mesh-inspection/measureMeshPieces";
import { weldMeshCorners } from "../mesh-topology/weldMeshCorners";
import { compareCodeUnits } from "../text-order/compareCodeUnits";
import type { ISolidRegion } from "./ISolidRegion";

type Point = Solid.Point;
type Finding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;
type Triple = [number, number, number];

interface IBound {
  name: string;
  shape: Solid.IBox | Solid.ICylinder;
  min: Triple;
  max: Triple;
  axis: number;
}

interface IPlane {
  // A constant, or a signed radius whose graph is sign * sqrt(radius² - z²).
  value: number;
  round: boolean;
}

interface ICell {
  members: Set<string>;
  inside: boolean;
}

interface IStrip {
  name: string;
  low: number[];
  high: number[];
}

const AXES: string = "xyz";

function square(x: IMotionKeyFraction): IMotionKeyFraction {
  return multiply(x, x);
}

/** Compare squared radial distances on the original dyadic coordinates, including exact contact. */
function radialSign(p: Point, q: Point, a: number, b: number, r: IMotionKeyFraction): number {
  return compare(add(
    square(subtract(exact(p[a]!), exact(q[a]!))),
    square(subtract(exact(p[b]!), exact(q[b]!))),
  ), square(r));
}

function evaluate(term: Solid.Term, members: Set<string>): boolean {
  if (term.type === "operand") return members.has(term.name);
  if (term.type === "union") return term.children.some((child) => evaluate(child, members));
  return term.children.every((child, i) =>
    evaluate(child, members) === (term.type === "intersection" || i === 0));
}

/** Follow an actual truth change through the operation tree. Operand order breaks coincident ties. */
function source(term: Solid.Term, left: Set<string>, right: Set<string>): string {
  if (term.type === "operand") return term.name;
  return source(term.children.find((child) => evaluate(child, left) !== evaluate(child, right))!, left, right);
}

/**
 * Regularized set operations by sections. Between consecutive events the
 * open cells keep the same order. Only opposite occupancy across a face
 * emits a strip. The query reads the closure of these same occupied cells.
 */
export function combineSolids(
  input: Solid,
  regions?: ISolidRegion[],
  onPair?: (a: string, b: string) => void,
): Solid.IAnswer {
  const errors: Finding[] = [];
  const fail = (kind: Finding["kind"], path: readonly (string | number)[], reason: string): void => {
    errors.push(familyFinding("model.solid", kind, path, null, reason,
      "Use closed operands with a certifiable boundary, or keep the operands separate."));
  };
  const separate = (): Solid.IAnswer => ({
    success: false, errors, value: { operands: input.operands },
  });
  const referenced = new Set<string>();
  function read(term: Solid.Term, path: readonly (string | number)[]): void {
    if (term.type === "operand") {
      if (!term.name || !Object.hasOwn(input.operands, term.name))
        fail("reference", [...path, "name"], "Unknown solid operand " + term.name + ".");
      else referenced.add(term.name);
    } else {
      if (term.children.length < 2) fail("range", [...path, "children"], "Expected at least two operands.");
      term.children.forEach((child, i) => read(child, [...path, "children", i]));
    }
  }
  read(input.term, ["term"]);
  if (!(input.deviation > 0 && Number.isFinite(input.deviation)))
    fail("range", ["deviation"], "Expected a positive finite drawing deviation.");
  const bounds: IBound[] = [];
  for (const name of referenced) {
    const shape = input.operands[name]!;
    const path = ["operands", name];
    if (shape.type === "mesh") {
      try {
        const topology = inspectMeshTopology(shape.mesh);
        if (topology.boundaryEdges || !topology.triangles)
          fail("closure", path, "An open surface cannot bound a solid.");
        else fail("unsupported", path, "No certified intersection chart for this mesh.");
      } catch {
        fail("range", path, "Invalid mesh buffers.");
      }
      continue;
    }
    const axis = shape.type === "box" ? -1 : AXES.indexOf(shape.axis);
    const min: Triple = [0, 0, 0], max: Triple = [0, 0, 0];
    for (let i = 0; i < 3; ++i) {
      if (shape.type === "box") {
        min[i] = shape.min[i]!;
        max[i] = shape.max[i]!;
      } else {
        const extent = axis === i ? shape.height / 2 : shape.radius;
        min[i] = shape.center[i]! - extent;
        max[i] = shape.center[i]! + extent;
      }
    }
    if (!min.every((v, i) => Number.isFinite(v) && Number.isFinite(max[i]) && v < max[i]!))
      fail("range", path, "Each operand needs finite ordered bounds with positive extent.");
    else if (shape.type === "cylinder" && (
      compare(subtract(exact(shape.center[axis]!), exact(min[axis]!)), multiply(exact(shape.height), exact(0.5))) ||
      compare(subtract(exact(max[axis]!), exact(shape.center[axis]!)), multiply(exact(shape.height), exact(0.5)))
    ))
      fail("undecided", path, "The axial end planes cannot be represented in this frame.");
    else bounds.push({ name, shape, min, max, axis });
  }
  if (errors.length) return separate();

  // Sweep closed bounds before constructing any common face arrangement.
  const parent = bounds.map((_, i) => i);
  function root(i: number): number {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]!]!;
      i = parent[i]!;
    }
    return i;
  }
  bounds.sort((a, b) => a.min[0] - b.min[0] || compareCodeUnits(a.name, b.name));
  for (const [i, a] of bounds.entries())
    for (let j = i + 1; j < bounds.length; ++j) {
      const b = bounds[j]!;
      if (b.min[0] > a.max[0]) break;
      if (a.min.some((v, k) => v > b.max[k]! || a.max[k]! < b.min[k]!)) continue;
      onPair?.(a.name, b.name);
      if (a.shape.type === "cylinder" && b.shape.type === "cylinder" && a.axis === b.axis) {
        const sign = radialSign(a.shape.center, b.shape.center, (a.axis + 1) % 3, (a.axis + 2) % 3,
          add(exact(a.shape.radius), exact(b.shape.radius)));
        // Distinct interiors can be evaluated separately. A tangential union
        // would have a nonmanifold contact, while a cut changes no material.
        if (sign > 0) continue;
        if (sign === 0) {
          if (bounds.length === 2 && evaluate(input.term, new Set([a.name])) &&
            evaluate(input.term, new Set([b.name])))
            fail("contact", ["term"], "Tangent cylinders have no manifold joined boundary.");
          else if (bounds.length !== 2)
            fail("undecided", ["term"], "Tangency in a larger arrangement requires another chart.");
          continue;
        }
      }
      parent[root(i)] = root(j);
    }
  if (errors.length) return separate();
  const groups = new Map<number, IBound[]>();
  for (const [i, bound] of bounds.entries()) {
    const key = root(i);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(bound);
  }

  const wall = input.wall;
  const openings = wall?.open ?? [];
  const opened = new Set(openings.map((entry) => entry.face));
  if (wall) {
    const unionOnly = (node: Solid.Term): boolean => node.type === "operand" ||
      (node.type === "union" && node.children.every(unionOnly));
    if (input.term.type !== "union" || !unionOnly(input.term) ||
      bounds.some((b) => b.shape.type !== "box") || groups.size !== 1)
      fail("unsupported", ["wall"], "An offset requires a joined box union filling one cuboid.");
    if (!(wall.thickness > 0 && Number.isFinite(wall.thickness)))
      fail("range", ["wall", "thickness"], "Expected a positive finite wall thickness.");
    if (errors.length) return separate();
  }

  const positions: number[] = [], indices: number[] = [];
  const ranges: Solid.IRange[] = [];
  const vertices = new Map<number, Map<number, Map<number, number>>>();
  let volume = 0;
  function vertex(p: Point): number {
    const [x, y, z] = p;
    let plane = vertices.get(x);
    if (!plane) vertices.set(x, plane = new Map());
    let line = plane.get(y);
    if (!line) plane.set(y, line = new Map());
    let id = line.get(z);
    if (id === undefined) {
      id = positions.length / 3;
      line.set(z, id);
      positions.push(...p);
    }
    return id;
  }

  function publish(loop: Point[], operand: string, face: string): void {
    const v = [...new Set(loop.map(vertex))];
    if (v.length < 3) return;
    const first = indices.length / 3;
    for (let i = 2; i < v.length; ++i) indices.push(v[0]!, v[i - 1]!, v[i]!);
    const last = ranges.at(-1);
    if (last && last.operand === operand && last.face === face)
      ranges[ranges.length - 1] = { operand, face, first: last.first, count: indices.length / 3 - last.first };
    else ranges.push({ operand, face, first, count: v.length - 2 });
  }

  for (const group of groups.values()) {
    if (group.length === 1 && !evaluate(input.term, new Set([group[0]!.name]))) continue;
    cover(group);
  }
  if (errors.length) return separate();
  if (!indices.length) {
    fail("range", ["term"], "The regularized solid is empty.");
    return separate();
  }
  if (!(volume > 0 && Number.isFinite(volume)) || !positions.every(Number.isFinite)) {
    fail("undecided", ["term"], "The volume or drawing is outside the representable range.");
    return separate();
  }
  const mesh: IAutoMovieMesh = { positions, indices, normals: null, uvs: null, skin: null };
  const welded = weldMeshCorners(mesh, "combined solid", "exact-position");
  const pieces = measureMeshPieces(mesh, false, welded);
  if (welded.degenerate.length || pieces.some((piece) => !piece.manifold ||
    !piece.consistentlyWound || piece.boundaryLoops || piece.genus === null) ||
    pieces.reduce((n, piece) => n + piece.vertices, 0) !== positions.length / 3) {
    fail("closure", ["term"], "The boundary has a collapsed face, open edge or nonmanifold contact.");
    return separate();
  }
  const components = pieces.length === 1 ? 1 : countComponents(positions, indices);
  if (!components || (input.single && components !== 1)) {
    fail("conflict", ["single"], "Expected one connected solid, received " + components + ".");
    return separate();
  }
  const handles = pieces.reduce((n, piece) => n + piece.genus!, 0);
  return { success: true, value: { mesh, ranges, components, volume, handles } };

  function cover(group: IBound[]): void {
    const cylinders = group.filter((b): b is IBound & { shape: Solid.ICylinder } => b.shape.type === "cylinder");
    const z = [2, 0, 1].find((i) => cylinders.every((b) => b.axis !== i));
    if (z === undefined) {
      fail("unsupported", ["term"], "Three independent cylinder axes require another intersection chart.");
      return;
    }
    const axes: Triple = [(z + 1) % 3, (z + 2) % 3, z];
    const center: Triple = [0, 0, 0];
    for (const i of axes) {
      const radial = cylinders.filter((b) => b.axis !== i);
      if (!radial.length) continue;
      center[i] = radial[0]!.shape.center[i]!;
      for (const b of radial)
        if (b.shape.center[i] !== center[i]) {
          fail("undecided", ["operands", b.name],
            "Offset cylinder axes require an additional curved intersection chart.");
          return;
        }
    }
    const radii = [...new Set(cylinders.map((c) => c.shape.radius))].sort((a, b) => a - b);
    for (const b of cylinders) {
      const scale = Math.max(...b.min.map(Math.abs), ...b.max.map(Math.abs));
      if (input.deviation < 32 * Number.EPSILON * scale ||
        b.shape.radius < 1e-150 || b.shape.radius > 1e150) {
        fail("undecided", ["operands", b.name], "The drawing resolution is not representable in this frame.");
        return;
      }
    }
    const planes: IPlane[][] = [];
    const cavity: IStrip = { name: "", low: [], high: [] };
    const strips: IStrip[] = group.map(({ name }) => ({ name, low: [], high: [] }));
    for (const [k, axis] of axes.entries()) {
      const lines = new Map<number, IPlane>();
      const radial = cylinders.filter((c) => c.axis !== axis);
      const greatest = radial.reduce((r, b) => Math.max(r, b.shape.radius), 0);
      if (greatest) lines.set(0, { value: 0, round: false });
      for (const b of group) {
        const arc = b.shape.type === "cylinder" && b.axis !== axis;
        for (const sign of [-1, 1]) {
          const endpoint = sign < 0 ? b.min[axis]! : b.max[axis]!;
          const value = arc && b.shape.type === "cylinder" ? sign * b.shape.radius : endpoint - center[axis]!;
          // Inside a varying radial interval, a noncentral plane would
          // introduce two more events at z = ±sqrt(r² - value²).
          if (!arc && greatest && (k === 2 || value !== 0) && Math.abs(value) <= greatest) {
            fail("undecided", ["operands", b.name],
              "An end plane or box face cuts through a circular sweep interval.");
            return;
          }
          if (!Number.isFinite(value) || (!arc && compare(add(exact(value), exact(center[axis]!)), exact(endpoint)))) {
            fail("undecided", ["operands", b.name], "The local frame cannot preserve an endpoint.");
            return;
          }
          lines.set(value, { value, round: arc && k < 2 });
        }
      }
      if (wall) {
        // Insert the two offsets of each joined exterior plane only once.
        // A proof that every resulting elementary box was occupied follows below.
        const lo = group.reduce((v, b) => Math.min(v, b.min[axis]!), Infinity);
        const hi = group.reduce((v, b) => Math.max(v, b.max[axis]!), -Infinity);
        const cutLow = opened.has(AXES[axis]! + "-");
        const cutHigh = opened.has(AXES[axis]! + "+");
        const a = cutLow ? lo : lo + wall.thickness;
        const b = cutHigh ? hi : hi - wall.thickness;
        if (!(a < b && (cutLow || a > lo) && (cutHigh || b < hi))) {
          fail("range", ["wall", "thickness"], "No positive cavity or representable wall on " + AXES[axis] + ".");
          return;
        }
        cavity.low.push(a);
        cavity.high.push(b);
        lines.set(a, { value: a, round: false });
        lines.set(b, { value: b, round: false });
      }
      const ordered = [...lines.values()].sort((a, b) => a.value - b.value);
      planes.push(ordered);
      if (wall) {
        cavity.low[k] = ordered.findIndex((line) => line.value === cavity.low[k]);
        cavity.high[k] = ordered.findIndex((line) => line.value === cavity.high[k]);
      }
      for (const [i, b] of group.entries()) {
        const curved = b.shape.type === "cylinder" && b.axis !== axis;
        const low = curved && b.shape.type === "cylinder" ? -b.shape.radius : b.min[axis]! - center[axis]!;
        const high = curved && b.shape.type === "cylinder" ? b.shape.radius : b.max[axis]! - center[axis]!;
        strips[i]!.low.push(ordered.findIndex((line) => line.value === low));
        strips[i]!.high.push(ordered.findIndex((line) => line.value === high));
      }
    }
    const [nx, ny, nz] = planes.map((lines) => lines.length - 1) as Triple;
    if (nx * ny * nz > 1000000) {
      fail("undecided", ["term"], "Too many intersecting section intervals to certify.");
      return;
    }

    // At an outer pole all smaller circular intervals coalesce. Omit
    // those zero-width columns, retaining their common centre line.
    const occupied = new Map<number, ICell>();
    const exposed = new Map<string, Set<string>>();
    const key = (i: number, j: number, k: number): number => (k * ny + j) * nx + i;
    const sections: number[][][] = [];
    for (let k = 0; k < nz; ++k) {
      const low = planes[2]![k]!.value, high = planes[2]![k + 1]!.value;
      const height = Math.max(Math.abs(low), Math.abs(high));
      let slab: readonly [number, number] | undefined;
      const lines = [0, 1].map((axis) => planes[axis]!.flatMap((p, i) =>
        p.round && Math.abs(p.value) < height ? [] : [i]));
      sections.push(lines);
      let active = false;
      let boxVolume = 0;
      const terms = new Map<string, number>();
      for (let m = 0; m + 1 < lines[0]!.length; ++m)
        for (let n = 0; n + 1 < lines[1]!.length; ++n) {
          const i = lines[0]![m]!, j = lines[1]![n]!;
          const a = lines[0]![m + 1]!, b = lines[1]![n + 1]!;
          const members = new Set<string>();
          for (const strip of strips)
            if (strip.low[0]! <= i && a <= strip.high[0]! && strip.low[1]! <= j && b <= strip.high[1]! &&
              strip.low[2]! <= k && k < strip.high[2]!) members.add(strip.name);
          let inside = evaluate(input.term, members);
          if (wall) {
            if (!inside) {
              fail("unsupported", ["wall"], "The joined exterior does not fill one cuboid.");
              return;
            }
            if (openings.length) {
              const owner = source(input.term, members, new Set());
              let visible = exposed.get(owner);
              if (!visible) exposed.set(owner, visible = new Set());
              if (i === 0) visible.add("x-");
              if (j === 0) visible.add("y-");
              if (k === 0) visible.add("z-");
              if (a === nx) visible.add("x+");
              if (b === ny) visible.add("y+");
              if (k + 1 === nz) visible.add("z+");
            }
            inside = [i, j, k].some((index, d) =>
              index < cavity.low[d]! || index >= cavity.high[d]!);
          }
          const cell = { members, inside };
          occupied.set(key(i, j, k), cell);
          if (!inside) continue;
          active = true;
          const x0 = planes[0]![i]!, x1 = planes[0]![a]!, y0 = planes[1]![j]!, y1 = planes[1]![b]!;
          if (!radii.length) {
            // Form differences before products. Corner products may erase
            // the entire width of a small box far from the origin.
            boxVolume += (x1.value - x0.value) * (y1.value - y0.value) * (high - low);
          } else {
            for (const x of [i, a])
              for (const y of [j, b]) {
                const id = x + ":" + y;
                terms.set(id, (terms.get(id) ?? 0) + ((x === i) === (y === j) ? 1 : -1));
              }
          }
          if (regions) {
            // The first and last representable points of the closed slab.
            slab ??= [rounded(add(exact(low), exact(center[z])), 1),
              rounded(add(exact(high), exact(center[z])), -1)];
            const [z0, z1] = slab;
            const min: Triple = [0, 0, 0], max: Triple = [0, 0, 0];
            min[z] = z0;
            max[z] = z1;
            min[axes[0]] = extent(center[axes[0]], x0, false);
            max[axes[0]] = extent(center[axes[0]], x1, true);
            min[axes[1]] = extent(center[axes[1]], y0, false);
            max[axes[1]] = extent(center[axes[1]], y1, true);
            regions.push({
              min, max,
              contains: (point) => point[z]! >= z0 && point[z]! <= z1 &&
                side(point, center, axes[0], z, x0) >= 0 && side(point, center, axes[0], z, x1) <= 0 &&
                side(point, center, axes[1], z, y0) >= 0 && side(point, center, axes[1], z, y1) <= 0,
            });
          }
        }
      if (!active) continue;
      const contribution = radii.length ? integrate(terms, planes, low, high) : boxVolume;
      if (!(contribution > 0)) {
        fail("undecided", ["term"], "The curved section requires an unresolved mixed-radius integral.");
        return;
      }
      volume += contribution;
    }

    for (const [index, entry] of openings.entries())
      if (!exposed.get(entry.operand)?.has(entry.face))
        fail("reference", ["wall", "open", index], "The named face is not exposed on the joined exterior.");
    if (errors.length) return;
    const outside: ICell = { members: new Set(), inside: false };
    for (let k = 0; k < nz; ++k) {
      const [xs, ys] = sections[k]!;
      const low = planes[2]![k]!.value, high = planes[2]![k + 1]!.value;
      const levels = sampleLevels(low, high, radii, input.deviation);
      if (!levels) {
        fail("undecided", ["deviation"], "The requested circular drawing cannot be resolved.");
        return;
      }
      for (let m = 0; m + 1 < xs!.length; ++m)
        for (let n = 0; n + 1 < ys!.length; ++n) {
          const i = xs![m]!, j = ys![n]!;
          const cell = occupied.get(key(i, j, k))!;
          if (!cell.inside) continue;
          const x = [i, xs![m + 1]!], y = [j, ys![n + 1]!];
          for (const d of [0, 1, 2])
            for (const sign of [-1, 1]) {
              const step = [m, n, k];
              step[d]! += sign;
              const [p, q, t] = step as Triple;
              let neighbor = outside;
              if (p >= 0 && q >= 0 && t >= 0 && p + 1 < xs!.length && q + 1 < ys!.length && t < nz) {
                if (d === 2 && cylinders.length) {
                  // A cylinder has no transverse cap in the sweep direction.
                  // Circular intervals close to a point here. The remaining
                  // nonzero strips are continuous across this section.
                  const h = sign < 0 ? low : high;
                  if (radii.includes(Math.abs(h))) continue;
                }
                neighbor = occupied.get(key(xs![p]!, ys![q]!, t)) ?? outside;
              }
              if (neighbor.inside) continue;
              const inner = wall !== undefined && neighbor !== outside;
              let owner = cell;
              if (inner) {
                const projection: Triple = [i, j, k];
                projection[d] = sign > 0 ? 0 : [nx, ny, nz][d]! - 1;
                owner = occupied.get(key(...projection))!;
              }
              const name = source(input.term, owner.members, inner ? outside.members : neighbor.members);
              const axis = axes[d]!;
              const operand = group.find((b) => b.name === name)!;
              const forward = inner ? sign < 0 : cell.members.has(name) === (sign > 0);
              const face = operand.axis < 0 ? AXES[axis]! + (forward ? "+" : "-")
                : operand.axis === axis ? (forward ? "end" : "start") : "wall";
              const start = d === 2 ? (sign < 0 ? 0 : levels.length - 2) : 0;
              const end = d === 2 ? start + 1 : levels.length - 1;
              for (let s = start; s < end; ++s) {
                const loop: Point[] = [];
                for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]] as const) {
                  const corner: Triple = [0, 0, 0];
                  corner[d] = sign > 0 ? 1 : 0;
                  corner[(d + 1) % 3] = u;
                  corner[(d + 2) % 3] = v;
                  const h = levels[s + corner[2]]!;
                  const point: Triple = [0, 0, 0];
                  point[axes[0]] = center[axes[0]] + coordinate(planes[0]![x[corner[0]]!]!, h);
                  point[axes[1]] = center[axes[1]] + coordinate(planes[1]![y[corner[1]]!]!, h);
                  point[z] = center[z] + h;
                  loop.push(point);
                }
                publish(sign < 0 ? loop.reverse() : loop, name, face);
              }
            }
        }
    }
  }
}

/** A circular side stays between its centre and signed radius, including both poles. */
function extent(center: number, plane: IPlane, high: boolean): number {
  if (!plane.round) return center + plane.value;
  const displacement = high ? Math.max(0, plane.value) : Math.min(0, plane.value);
  return adjacentFloat64(center + displacement, high);
}

function coordinate(plane: IPlane, h: number): number {
  if (!plane.round) return plane.value;
  const radius = Math.abs(plane.value);
  return Math.sign(plane.value) * Math.sqrt((radius - h) * (radius + h));
}

/** Sign of a point relative to a section plane without rounding its circular intercept. */
function side(p: Point, center: Point, axis: number, z: number, plane: IPlane): number {
  if (!plane.round) return p[axis]! - (center[axis]! + plane.value);
  const sign = Math.sign(plane.value);
  if (sign * (p[axis]! - center[axis]!) < 0) return -sign;
  return sign * radialSign(p, center, axis, z, exact(Math.abs(plane.value)));
}

/**
 * A circular seam may move along both transverse axes. Bound its chord
 * error by sqrt(2) r Δθ² / 8. Merge the cuts of all active circles so
 * adjacent faces have identical samples even across different radii.
 */
function sampleLevels(low: number, high: number, radii: number[], deviation: number): number[] | null {
  const cuts = new Set([low, high]);
  for (const r of radii) {
    if (low < -r || high > r) continue;
    const a = asinBinary64(low / r), b = asinBinary64(high / r);
    const count = Math.ceil((b - a) * Math.sqrt(Math.SQRT2 * r / (4 * deviation)));
    if (!Number.isFinite(count) || count > 65536) return null;
    for (let i = 1; i < count; ++i) {
      const h = r * sinBinary64(a + (b - a) * i / count);
      if (!(low < h && h < high)) return null;
      cuts.add(h);
    }
  }
  return [...cuts].sort((a, b) => a - b);
}

/**
 * Expand the signed rectangle corners before integration. Equal and
 * opposite mixed terms cancel as integers. A surviving product of two
 * different circular square roots needs an elliptic integral.
 */
function integrate(terms: Map<string, number>, planes: IPlane[][], low: number, high: number): number {
  const mixed = new Map<string, number>();
  let sum = 0;
  for (const [id, count] of terms) {
    if (!count) continue;
    const [i, j] = id.split(":").map(Number);
    const x = planes[0]![i!]!, y = planes[1]![j!]!;
    if (!x.round && !y.round) {
      sum += count * x.value * y.value * (high - low);
      continue;
    }
    const r = Math.abs(x.round ? x.value : y.value);
    if (x.round && y.round) {
      const coefficient = count * Math.sign(x.value) * Math.sign(y.value);
      const other = Math.abs(y.value);
      if (r !== other) {
        const key = Math.min(r, other) + ":" + Math.max(r, other);
        mixed.set(key, (mixed.get(key) ?? 0) + coefficient);
      } else sum += coefficient * (high - low) *
        (r * r - (high * high + high * low + low * low) / 3);
    } else {
      const primitive = (h: number): number =>
        (h * Math.sqrt((r - h) * (r + h)) + r * r * asinBinary64(h / r)) / 2;
      const coefficient = x.round ? Math.sign(x.value) * y.value : x.value * Math.sign(y.value);
      sum += count * coefficient * (primitive(high) - primitive(low));
    }
  }
  for (const coefficient of mixed.values()) if (coefficient) return NaN;
  return sum;
}

/** Inner shells bound voids. Count only the outward ones as connected material. */
function countComponents(positions: number[], indices: number[]): number {
  const parents = Array.from({ length: positions.length / 3 }, (_, i) => i);
  function root(i: number): number {
    while (parents[i] !== i) {
      parents[i] = parents[parents[i]!]!;
      i = parents[i]!;
    }
    return i;
  }
  for (let i = 0; i < indices.length; i += 3) {
    const a = root(indices[i]!);
    parents[root(indices[i + 1]!)] = a;
    parents[root(indices[i + 2]!)] = a;
  }
  const shells = new Map<number, number[]>();
  for (const i of indices) {
    const id = root(i);
    if (!shells.has(id)) shells.set(id, []);
    shells.get(id)!.push(i);
  }
  let count = 0;
  for (const shell of shells.values()) if (exactSignedVolume(positions, shell) > 0) count++;
  return count;
}
