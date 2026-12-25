import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { DEG2RAD } from "../rotation/quaternion/DEG2RAD";
import type { ILoftCell } from "./ILoftCell";
import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftCrossing } from "./ILoftCrossing";
import type { ILoftFrame } from "./ILoftFrame";
import type { ILoftMesh } from "./ILoftMesh";
import type { ILoftSolidReading } from "./ILoftSolidReading";
import { enterLoftFrame } from "./enterLoftFrame";
import { findTurnedLoftFaces } from "./findTurnedLoftFaces";
import { groupLoftSheets } from "./groupLoftSheets";
import { isSameLoftFrame } from "./isSameLoftFrame";
import { leaveLoftFrame } from "./leaveLoftFrame";
import { pruneLoftComposition } from "./pruneLoftComposition";
import { readLoftComposition } from "./readLoftComposition";
import { readLoftSolid } from "./readLoftSolid";
import { reflectLoftFrame } from "./reflectLoftFrame";
import { unfoldLoftFaces } from "./unfoldLoftFaces";

/**
 * Sizes from the middle of a cell that its pruned composition covers: half the
 * diagonal, and one more for a vertex that moves out of its cell.
 */
const BESIDE: number = Math.sqrt(3) / 2 + 1;

/** Share of a reading below which a part does not ask for its own fineness there. ESTIMATE: a fiftieth of a skin shows no detail. */
const LIGHT: number = 0.02;

function octaveOf(size: number): number {
  let level: number = 0;
  for (let s: number = size; s > 1; s /= 2) ++level;
  return level;
}

/**
 * Sizes of a cell over the finest detail of its parts: the largest on a flat skin, the
 * largest where the skin turns, and the largest where two sheets lie close. They are
 * two octaves up, none, and two octaves down. A cell of just that size stays: sizes are
 * the finest detail times powers of two, which a double holds without rounding.
 */
const COARSE = { flat: 4, turning: 1, parting: 1 / 4 } as const;

/**
 * Share of a cell by which a distance at its corner may leave the plane through its
 * middle. ESTIMATE: beyond half a cell another sheet lies in it, and the tenth more is
 * the bend of one sheet.
 */
const PLANE: number = 0.6;

/** Cosines of the turns within a cell at which it shrinks, at which it holds two sheets, and at which it holds a crease. ESTIMATES. */
const TURN = {
  bent: cosBinary64(10 * DEG2RAD),
  opposed: 0.5,
  creased: cosBinary64(40 * DEG2RAD),
} as const;

/** Part of an edge that each end keeps when a crossing is guessed, so that a guess always cuts something off. */
const RIM: number = 0.05;

/** Weight of the spring that holds a vertex, for each plane that pulls it. One twentieth leaves the planes to decide wherever they do. */
const SPRING: number = 0.05;

/** Share of the finest cell within which a vertex lies on the surface. */
const LANDED: number = 0.01;

/** Most steps that bring a vertex onto the surface. A blend is steeper or flatter than a distance by a part only, so each step leaves a part of the way. */
const STEPS: number = 4;

/** Rounds in which vertices even out. Each carries a vertex half the way to the middle of those beside it, so three leave an eighth. */
const ROUNDS: number = 3;

/**
 * Contour a composition into one closed mesh.
 *
 * Dual contouring on an octree (Ju, Losasso, Schaefer and Warren 2002): every
 * smallest edge that crosses the surface makes a face between the cells around
 * it, so cells of different sizes meet without a crack. A cell that looked too
 * far from the surface comes back when such an edge lies on it, because a blend
 * can be steeper than a distance. Two sheets that pass
 * through one cell have a vertex each, so every edge joins two faces. Vertices
 * settle on the smooth surface along its gradient. Faces that then lie turned
 * over are laid out again, and the mesh tells those that stay so.
 *
 * @param symmetric The composition is its own reflection across x = 0. Only one
 *   half is then read, and the mesh is that half and its exact reflection.
 */
export function contourLoftComposition(
  tree: ILoftComposition,
  symmetric: boolean = false,
): ILoftMesh {
  const names: string[] = [];
  const placed: ILoftComposition.IPart[] = [];
  const box: number[] = [
    Infinity,
    Infinity,
    Infinity,
    -Infinity,
    -Infinity,
    -Infinity,
  ];
  let unit: number = Infinity;
  (function visit(node: ILoftComposition): void {
    if (node.type !== "part") return node.children.forEach(visit);
    names.push(node.name);
    placed.push(node);
    unit = Math.min(unit, node.solid.detail);
    const b: Float64Array = node.solid.bounds;
    for (let k = 0; k < 8; ++k)
      leaveLoftFrame(node.frame, b[k & 1 ? 3 : 0]!, b[k & 2 ? 4 : 1]!, b[k & 4 ? 5 : 2]!).forEach((v, a) => {
        box[a] = Math.min(box[a]!, v);
        box[a + 3] = Math.max(box[a + 3]!, v);
      });
  })(tree);

  // Cells are cubes at whole multiples of the finest size.
  let span: number = 1;
  while (
    span * unit <
    2 * unit + Math.max(...[0, 1, 2].map((a) => box[a + 3]! - box[a]!))
  )
    span *= 2;
  const origin: number[] = [0, 1, 2].map(
    // Aside of the middle by an uneven share of a cell, so that a face through the middle of a body lies on no side of a cell.
    (a) => (box[a]! + box[a + 3]!) / 2 - (span * unit) / 2 + 0.31 * unit,
  );
  // The plane that reflects a symmetric body parts cells from cells.
  if (symmetric) origin[0] = -(span * unit) / 2;
  const from0: number = symmetric ? span / 2 : 0;
  const wide: number = span + 1;
  const code = (x: number, y: number, z: number): number => (x * wide +
    y) * wide +
    z;
  // Every cell reads what is left of the composition around it.
  const read = (
    near: ILoftComposition, x: number, y: number, z: number, limit: number,
  ): ILoftComposition.IReading | null =>
    readLoftComposition(
      near,
      origin[0]! + x * unit,
      origin[1]! + y * unit,
      origin[2]! + z * unit,
      limit,
    );
  const corners: Map<number, number> = new Map();
  const height = (
    near: ILoftComposition,
    x: number,
    y: number,
    z: number,
    size: number,
  ): number => {
    const key: number = code(x, y, z);
    let value: number | undefined = corners.get(key);
    if (value === undefined)
      corners.set(key, (value = read(near, x, y, z, 2 * size * unit)?.distance ?? Infinity));
    return value;
  };
  // Where the surface crosses an edge, in cell units, and its normal there.
  const crossings: Map<number, number[] | null> = new Map();
  const crossing = (
    near: ILoftComposition, x: number, y: number, z: number, axis: number, size: number,
  ): number[] | null => {
    const key: number = 3 * (code(x, y, z) * 64 + octaveOf(size)) + axis;
    const known: number[] | null | undefined = crossings.get(key);
    if (known !== undefined) return known;
    const start: number = height(near, x, y, z, size);
    const end: number = height(
      near,
      x + (axis === 0 ? size : 0),
      y + (axis === 1 ? size : 0),
      z + (axis === 2 ? size : 0),
      size,
    );
    let result: number[] | null = null;
    if (start < 0 !== end < 0) {
      const p: number[] = [x, y, z];
      let [low, high, below, above] = [0, 1, start, end];
      let reading: ILoftComposition.IReading | null = null;
      for (let step = 0; step < 2; ++step) {
        const share: number = Number.isFinite(above - below)
          ? Math.min(1 - RIM, Math.max(RIM, below / (below - above)))
          : 0.5;
        const at: number = low + share * (high - low);
        p[axis] = [x, y, z][axis]! + at * size;
        reading = read(near, p[0]!, p[1]!, p[2]!, 2 * size * unit);
        if (!reading) break;
        if (reading.distance < 0 === start < 0)
          [low, below] = [at, reading.distance];
        else [high, above] = [at, reading.distance];
      }
      if (reading) {
        const n: number[] = slope(reading);
        let finest: number = Infinity;
        for (const { part, weight } of reading.parts)
          if (Math.abs(weight) > LIGHT)
            finest = Math.min(finest, part.solid.detail);
        // The last reading moves the crossing plane the rest of the way.
        result =
          [...p.map((v, a) => v - reading.distance / unit * n[a]!), ...n, finest];
      } else result = [...p, 0, 0, 0, Infinity];
    }
    crossings.set(key, result);
    return result;
  };

  const divided: Map<number, Set<number>> = new Map();
  const leaves: Map<number, Map<number, ILoftCell>> = new Map();
  /** Cells whose middle looks too far from the surface. */
  const passed: Map<number, Map<number, ILoftCell>> = new Map();
  for (let size = span; size >= 1; size /= 2) {
    divided.set(size, new Set());
    leaves.set(size, new Map());
    passed.set(size, new Map());
  }
  (function divide(
    around: ILoftComposition,
    x: number,
    y: number,
    z: number,
    size: number,
  ): void {
    if (x + size <= from0) return;
    // Half the diagonal and as much again: a blend is steeper than a distance.
    const reach: number = 1.5 * size * unit;
    const centre: ILoftComposition.IReading | null = read(around, x + size / 2, y + size / 2, z + size / 2, reach);
    if (!centre || Math.abs(centre.distance) > reach) {
      passed.get(size)!.set(code(x, y, z), { corner: [x, y, z], size, near: around });
      return;
    }
    // Queries in the cell and beside it look two sizes far.
    const [cx, cy, cz] = [x, y, z].map((v, a) => origin[a]! + unit * (v + size / 2)) as [number, number, number];
    const near: ILoftComposition =
      pruneLoftComposition(around, cx, cy, cz, BESIDE * size * unit, 2 * size * unit) ?? around;
    // Cells shrink to the finest detail where the surface turns inside them.
    let finest: number = Infinity;
    for (const { part, weight } of centre.parts)
      if (Math.abs(weight) > LIGHT) finest = Math.min(finest, part.solid.detail);
    let split: boolean = size * unit > COARSE.flat * finest || x < from0;
    if (!split && size > 1) {
      const facing: number[] = slope(centre);
      // A gap or a wall thinner than the cell may lie between its edges. The
      // distances at the corners then leave the plane through the centre.
      for (let k = 0; k < 8 && !split && size * unit > COARSE.parting * finest; ++k) {
        const [dx, dy, dz]: number[] = [k & 1 ? size : 0, k & 2 ? size : 0, k & 4 ? size : 0];
        const level: number = centre.distance
          + unit * (facing[0]! * (dx! - size / 2) + facing[1]! * (dy! - size / 2) + facing[2]! * (dz! - size / 2));
        const actual: number = height(near, x + dx!, y + dy!, z + dz!, size);
        split = Math.abs(actual - level) > PLANE * size * unit
          && Math.min(Math.abs(actual), Math.abs(centre.distance)) < PLANE * size * unit;
      }
      for (let axis = 0; axis < 3 && !split; ++axis)
        for (let k = 0; k < 4 && !split; ++k) {
          const from: number[] = [x, y, z];
          from[(axis + 1) % 3]! += k & 1 ? size : 0;
          from[(axis + 2) % 3]! += k & 2 ? size : 0;
          const mark: number[] | null = crossing(near, from[0]!, from[1]!, from[2]!, axis, size);
          if (!mark) continue;
          const turn: number = facing[0]! * mark[3]! + facing[1]! * mark[4]! + facing[2]! * mark[5]!;
          // Where two sheets meet, cells shrink two octaves further to keep
          // them apart.
          split = turn < TURN.bent &&
            size * unit > (turn < TURN.opposed ? COARSE.parting : COARSE.turning) * Math.min(finest, mark[6]!);
        }
    }
    if (split) {
      const half: number = size / 2;
      divided.get(size)!.add(code(x, y, z));
      for (let k = 0; k < 8; ++k)
        divide(near, x + (k & 1 ? half : 0), y + (k & 2 ? half : 0), z + (k & 4 ? half : 0), half);
      return;
    }
    leaves.get(size)!.set(code(x, y, z), { corner: [x, y, z], size, near });
  })(tree, 0, 0, 0, span);
  const sizes: number[] = [...leaves.keys()].sort((a, b) => a - b);

  const positions: number[] = [];
  const normals: number[] = [];
  const reaches: number[] = [];
  /** Cell of every vertex: its middle and what is left of the composition there. */
  const homes: [number, number, number, ILoftComposition][] = [];
  const faces: number[][] = [];
  // Whether the surface has a crease within a vertex's cell.
  const creased: boolean[] = [];
  /** Read the composition at a vertex. */
  const look = (id: number): ILoftComposition.IReading => {
    const at: [number, number, number] = [
      positions[3 * id]!,
      positions[3 * id + 1]!,
      positions[3 * id + 2]!,
    ];
    const [x, y, z, near] = homes[id]!;
    const beside: boolean = hypotBinary64(at[0] - x, at[1] - y, at[2] - z) <
      BESIDE / 2 * reaches[id]!;
    // Evening out may carry a vertex on a crease farther than its cell reaches.
    return readLoftComposition(beside ? near : tree, ...at, reaches[id]!)
      // Without a limit nothing is too far for an answer.
      ?? readLoftComposition(tree, ...at) as ILoftComposition.IReading;
  };
  /** Bring a vertex onto the surface along its gradient. */
  const land = (id: number): ILoftComposition.IReading => {
    for (let step = 1;; ++step) {
      const reading: ILoftComposition.IReading = look(id);
      const n: number[] = slope(reading);
      for (let a = 0; a < 3; ++a) {
        positions[3 * id + a]! -= reading.distance * n[a]!;
        normals[3 * id + a] = n[a]!;
      }
      // A blend is no exact distance, so one step may fall short.
      if (step === STEPS || Math.abs(reading.distance) < LANDED * unit)
        return reading;
    }
  };

  // Smallest edges that cross the surface, with the cells around them.
  const cells: ILoftCell[] = [];
  const numbers: Map<ILoftCell, number> = new Map();
  const number = (cell: ILoftCell): number => {
    let value: number | undefined = numbers.get(cell);
    if (value === undefined) {
      numbers.set(cell, (value = cells.length));
      cells.push(cell);
    }
    return value;
  };
  const edges: ILoftCrossing[] = [];
  const seen: Set<number> = new Set();
  const twice = (v: number, size: number): number => Math.floor(v / size) *
    size;
  const open: ILoftCell[] = sizes.flatMap((size) => [
    ...leaves.get(size)!.values(),
  ]);
  /** Write down an edge that crosses the surface, or the halves that smaller cells beside it give it. */
  const cross = (
    near: ILoftComposition,
    from: [number, number, number],
    axis: number,
    size: number,
  ): void => {
    const key: number = 3 * (code(...from) * 64 + octaveOf(size)) + axis;
    if (seen.has(key)) return;
    seen.add(key);
    const [b, c] = [(axis + 1) % 3, (axis + 2) % 3];
    const probes: { at: [number, number, number]; mirrored: boolean }[] =
      ([[-0.25, -0.25], [0.25, -0.25], [0.25, 0.25], [-0.25, 0.25]] as const).map(
        ([sb, sc]) => {
          const at: [number, number, number] = [...from];
          at[axis]! += size / 2;
          at[b]! += sb;
          at[c]! += sc;
          const mirrored: boolean = at[0] < from0;
          if (mirrored) at[0] = span - at[0];
          return { at, mirrored };
        },
      );
    const place = (
      [x, y, z]: [number, number, number],
      other: number,
    ): number =>
      code(twice(x, other), twice(y, other), twice(z, other));
    const to: [number, number, number] = [...from];
    if (probes.some(({ at }) => divided.get(size)!.has(place(at, size)))) {
      to[axis]! += size / 2;
      cross(near, from, axis, size / 2);
      cross(near, to, axis, size / 2);
      return;
    }
    to[axis]! += size;
    const inside: boolean = height(near, ...from, size) < 0;
    if (inside === height(near, ...to, size) < 0) return;
    const around: ILoftCrossing["cells"][number][] = [];
    for (const { at, mirrored } of probes)
      for (const other of sizes) {
        if (other < size) continue;
        const spot: number = place(at, other);
        let cell: ILoftCell | undefined = leaves.get(other)!.get(spot);
        if (!cell && (cell = passed.get(other)!.get(spot))) {
          leaves.get(other)!.set(spot, cell);
          open.push(cell);
        }
        if (!cell) continue;
        const id: number = number(cell);
        if (
          !around.some((known) => known.cell === id && known.mirrored === mirrored)
        )
          around.push({ cell: id, mirrored });
        break;
      }
    if (around.length > 2)
      edges.push({ cells: around, from, axis, size, inside });
  };
  // A cell that comes back joins the end of the list, so its other edges follow.
  for (const { corner, size, near } of open)
    for (let axis = 0; axis < 3; ++axis)
      for (let k = 0; k < 4; ++k) {
        const from: [number, number, number] = [...corner];
        from[(axis + 1) % 3]! += k & 1 ? size : 0;
        from[(axis + 2) % 3]! += k & 2 ? size : 0;
        cross(near, from, axis, size);
      }

  // Every sheet of the surface in a cell has its own vertex.
  const { sheets, count } = groupLoftSheets(cells, edges, (
    { near, size },
    x,
    y,
    z,
  ) =>
    (read(near, x, y, z, 2 * size * unit)?.distance ?? Infinity) < 0);
  const marks: number[][][] = Array.from({ length: count }, () => []);
  const owns: ILoftCell[] = [];
  edges.forEach(({ cells: around, from, axis, size, inside }, i) => {
    const mark: number[] = crossing(cells[around[0]!.cell]!.near, ...from, axis, size)!;
    const ids: number[] = sheets[i]!.map((id, k) => {
      const { cell, mirrored } = around[k]!;
      // Reflected vertices follow all others.
      if (mirrored) return id + count;
      marks[id]!.push(mark);
      owns[id] = cells[cell]!;
      return id;
    });
    faces.push(inside ? ids : ids.reverse());
  });
  for (let id = 0; id < count; ++id) {
    const { corner, size, near } = owns[id]!;
    const met: number[][] = marks[id]!;
    positions.push(
      ...settle(met, corner, size).map((v, a) => origin[a]! + unit * v),
    );
    normals.push(0, 0, 0);
    // The surface crosses the cell, so it is never farther than two sizes.
    reaches.push(2 * size * unit);
    const [cx, cy, cz] = corner.map(
      (v, a) => origin[a]! + unit * (v + size / 2),
    ) as [number, number, number];
    homes.push([cx, cy, cz, near]);
    creased.push(
      met.some((p, i) =>
        met.some(
          (q, j) => j < i && p[3]! * q[3]! + p[4]! * q[4]! + p[5]! * q[5]! < TURN.creased,
        ),
      ),
    );
    land(id);
  }

  const total: number = symmetric ? 2 * count : count;
  /** Place the reflected vertices opposite the others. */
  const reflect = (): void => {
    // A vertex past the plane would turn the faces across it over. A hundredth of a cell keeps it clear of rounding and is not seen.
    if (symmetric) for (let id = 0; id < count; ++id)
      positions[3 * id] = Math.max(positions[3 * id]!, 0.005 * reaches[id]!);
    for (let i = 3 * count; i < 3 * total; ++i) {
      const turn: number = i % 3 === 0 ? -1 : 1;
      positions[i] = turn * positions[i - 3 * count]!;
      normals[i] = turn * normals[i - 3 * count]!;
    }
  };
  reflect();

  // Vertices even out along the surface, those on a crease only along it.
  const neighbors: Set<number>[] = reaches.map(() => new Set());
  for (const face of faces)
    face.forEach((id, i) => {
      const next: number = face[(i + 1) % face.length]!;
      neighbors[id]?.add(next);
      neighbors[next]?.add(id);
    });
  let landed: ILoftComposition.IReading[] = [];
  for (let round = 0; round < ROUNDS; ++round) {
    const moves: Float64Array = new Float64Array(3 * count);
    neighbors.forEach((ring, id) => {
      const n: number[] = [0, 1, 2].map((a) => normals[3 * id + a]!);
      const d: number[] = [0, 0, 0];
      let least: number = 1;
      let bend: number[] = n;
      for (const other of ring) {
        const m: number[] = [0, 1, 2].map((a) => normals[3 * other + a]!);
        const facing: number = n[0]! * m[0]! + n[1]! * m[1]! + n[2]! * m[2]!;
        if (facing < least) [least, bend] = [facing, m];
        for (let a = 0; a < 3; ++a)
          d[a]! += (positions[3 * other + a]! - positions[3 * id + a]!) / ring.size;
      }
      if (creased[id]) {
        const t: number[] = [
          n[1]! * bend[2]! - n[2]! * bend[1]!,
          n[2]! * bend[0]! - n[0]! * bend[2]!,
          n[0]! * bend[1]! - n[1]! * bend[0]!,
        ];
        const share: number = (d[0]! * t[0]! + d[1]! * t[1]! + d[2]! * t[2]!) / (t[0]! ** 2 + t[1]! ** 2 + t[2]! ** 2 || 1);
        for (let a = 0; a < 3; ++a) moves[3 * id + a] = share * t[a]! / 2;
      } else {
        const rise: number = d[0]! * n[0]! + d[1]! * n[1]! + d[2]! * n[2]!;
        for (let a = 0; a < 3; ++a)
          moves[3 * id + a] = (d[a]! - rise * n[a]!) / 2;
      }
    });
    for (let i = 0; i < moves.length; ++i) positions[i]! += moves[i]!;
    landed = reaches.map((_, id) => land(id));
    reflect();
    // One reading knows one side of a crease only. The tangent planes around a
    // vertex on it meet where both sides do.
    const met: Map<number, number[]> = new Map();
    for (let id = 0; id < reaches.length; ++id) {
      if (!creased[id]) continue;
      const here: number[] = [0, 1, 2].map((a) => positions[3 * id + a]!);
      const planes: number[][] = [id, ...neighbors[id]!].map((other) =>
        [0, 1, 2].map((a) => positions[3 * other + a]!).concat(
          [0, 1, 2].map((a) => normals[3 * other + a]!),
        ),
      );
      const step: number[] = meet(planes, here, SPRING * planes.length);
      // Sheets that run almost along each other meet nowhere near.
      const far: number = hypotBinary64(step[0]!, step[1]!, step[2]!) / (reaches[id]! / 4);
      met.set(
        id,
        here.map((v, a) => v + step[a]! / Math.max(1, far)),
      );
    }
    for (const [id, place] of met)
      for (let a = 0; a < 3; ++a)
      positions[3 * id +
      a] = place[a]!;
    reflect();
  }
  unfoldLoftFaces({
    positions,
    normals,
    faces,
    neighbors,
    creased,
    land: (id) => {
      landed[id] = land(id);
    },
    reflect,
  });

  const owners: number[] = [];
  const charts: number[] = [];
  /** Write down the part that shapes a vertex and the place on it. */
  const own = (
    owner: number,
    { vertices, shares }: ILoftSolidReading,
  ): void => {
    const chart: number[] = [0, 0];
    const { charts: places, period } = placed[owner]!.solid;
    for (let i = 0; i < 3; ++i) {
      // Places count from the triangle's first corner, across the closing
      // sketch of a ring as well.
      const [from, base] = [
        places[2 * vertices[0]!]!,
        places[2 * vertices[0]! + 1]!,
      ];
      const step: number = places[2 * vertices[i]!]! - from;
      const turn: number = places[2 * vertices[i]! + 1]! - base;
      chart[0]! +=
        shares[i]! * (from + step -
        (period ? period * Math.round(step / period) : 0));
      chart[1]! += shares[i]! * (base + turn - Math.round(turn));
    }
    owners.push(owner);
    charts.push(...chart);
  };
  // The planes beside a round ridge meet beyond it, so the vertices on a crease
  // land once more.
  const shaped: ILoftComposition.IReading["parts"][number][] = landed.map(
    (reading, id) =>
      (creased[id] ? land(id) : reading).parts.reduce(
        (a, b) => (Math.abs(b.weight) > Math.abs(a.weight) ? b : a),
      ),
  );
  reflect();
  const turned: readonly (readonly number[])[] = findTurnedLoftFaces({
    positions,
    normals,
    faces,
  });
  // Parts of one name stand at several places, and one solid may stand under several names.
  const placeOf = ({ name, solid, frame }: ILoftComposition.IPart): number =>
    placed.findIndex((other) => other.name === name && other.solid === solid && other.frame === frame);
  for (const { part, reading } of shaped) own(placeOf(part), reading);
  // A reflected vertex lies at the same place of the reflected part. A part
  // that is its own reflection has another place there.
  const twins: number[] = symmetric
    ? placed.map(({ solid, frame }) => {
        const across: ILoftFrame = reflectLoftFrame(frame);
        return placed.findIndex((other) => other.solid === solid && isSameLoftFrame(other.frame, across));
      })
    : [];
  for (let id = count; id < total; ++id) {
    const { part, reading } = shaped[id - count]!;
    const owner: number = placeOf(part);
    const twin: number = twins[owner]!;
    if (twin >= 0) own(twin, reading);
    else {
      const at: [number, number, number] = [positions[3 * id]!, positions[3 * id + 1]!, positions[3 * id + 2]!];
      own(owner, readLoftSolid(placed[owner]!, ...enterLoftFrame(part.frame, ...at))!);
    }
  }

  // On a crease the surface has two normals. Its vertices take the mean of the
  // faces around them, so shading does not jump from one side to the other.
  const sums: Map<number, number[]> = new Map();
  creased.forEach((sharp, id) => sharp && sums.set(id, [0, 0, 0]));
  if (sums.size) {
    for (const face of faces) {
      if (!face.some((id) => creased[id])) continue;
      const area: number[] = [0, 0, 0];
      face.forEach((id, i) => {
        const next: number = face[(i + 1) % face.length]!;
        for (let a = 0; a < 3; ++a) {
          const [b, c]: [number, number] = [(a + 1) % 3, (a + 2) % 3];
          // Relative to one corner of the face, which keeps the digits.
          const base: number = 3 * face[0]!;
          area[a]! += (positions[3 * id + b]! - positions[base + b]!) * (positions[3 * next + c]! - positions[base + c]!)
            - (positions[3 * id + c]! - positions[base + c]!) * (positions[3 * next + b]! - positions[base + b]!);
        }
      });
      for (const id of face) {
        const sum: number[] | undefined = sums.get(id);
        if (sum) for (let a = 0; a < 3; ++a) sum[a]! += area[a]!;
      }
    }
    for (const [id, sum] of sums) {
      const size: number = hypotBinary64(sum[0]!, sum[1]!, sum[2]!);
      if (size)
        for (let a = 0; a < 3; ++a)
        normals[3 * id +
        a] = sum[a]! / size;
    }
    reflect();
  }

  // A quad splits where its two triangles face the surface best.
  const facing = (a: number, b: number, c: number): number => {
    const [u, v] = [b, c].map((id) =>
      [0, 1, 2].map((k) => positions[3 * id + k]! - positions[3 * a + k]!),
    ) as [number[], number[]];
    const w: number[] = [
      u[1]! * v[2]! - u[2]! * v[1]!,
      u[2]! * v[0]! - u[0]! * v[2]!,
      u[0]! * v[1]! - u[1]! * v[0]!,
    ];
    const size: number = hypotBinary64(w[0]!, w[1]!, w[2]!) || Infinity;
    return [a, b, c].reduce(
      (least, id) =>
        Math.min(
          least,
          [0, 1, 2].reduce((sum, k) => sum + w[k]! * normals[3 * id + k]!, 0) / size,
        ),
      1,
    );
  };
  // Two quads along one line of the octree may lie between the same two cells.
  // Only one of them splits from the one cell to the other.
  const splits: Set<number> = new Set();
  const split = (a: number, b: number): number => Math.min(a, b) * total +
    Math.max(a, b);
  const indices: number[] = [];
  for (
    const [a, b, c, d] of
    faces as [number, number, number, number | undefined][]
  ) {
    const made: number = indices.length;
    if (d === undefined) indices.push(a, b, c);
    else {
      const [one, two] = [split(a, c), split(b, d)];
      const better: boolean =
        Math.min(facing(a, b, c), facing(a, c, d)) >=
          Math.min(facing(b, c, d), facing(b, d, a));
      const first: boolean = better ? !splits.has(one) : splits.has(two);
      splits.add(first ? one : two);
      if (first) indices.push(a, b, c, a, c, d);
      else indices.push(b, c, d, b, d, a);
    }
    // A face across the plane is its own reflection. Every other one has a
    // reflection, which turns the other way.
    if (symmetric && Math.max(a, b, c, d ?? 0) < count)
      for (let i = indices.length -
        1; i >= made; --i)
        indices.push(indices[i]! + count);
  }
  return {
    positions: Float64Array.from(positions),
    normals: Float64Array.from(normals),
    indices: Uint32Array.from(indices),
    owners: Int32Array.from(owners),
    charts: Float64Array.from(charts),
    parts: names,
    turned: {
      count: turned.length,
      at: turned.length
        ? [
            positions[3 * turned[0]![0]!]!,
            positions[3 * turned[0]![0]! + 1]!,
            positions[3 * turned[0]![0]! + 2]!,
          ]
        : null,
    },
  };
}

/** Point of a cell closest to all tangent planes at its crossings. */
function settle(
  marks: number[][],
  corner: readonly number[],
  size: number,
): number[] {
  const mean: number[] = [0, 1, 2].map(
    (a) => marks.reduce((s, m) => s + m[a]!, 0) / marks.length,
  );
  const moved: number[] = meet(marks, mean, SPRING * marks.length);
  return moved.map((v, a) =>
    Math.min(corner[a]! + size, Math.max(corner[a]!, mean[a]! + v)),
  );
}

/**
 * Step from a point to where planes, given by point and normal, meet. A weak
 * spring holds the directions that no plane decides.
 */
function meet(planes: number[][], from: number[], spring: number): number[] {
  let [xx, xy, xz, yy, yz, zz, bx, by, bz] = [
    spring,
    0,
    0,
    spring,
    0,
    spring,
    0,
    0,
    0,
  ];
  for (
    const [px, py, pz, nx, ny, nz] of
    planes as [number, number, number, number, number, number][]
  ) {
    const d: number = nx * (px -
      from[0]!) +
      ny * (py -
      from[1]!) +
      nz * (pz -
      from[2]!);
    xx += nx * nx;
    xy += nx * ny;
    xz += nx * nz;
    yy += ny * ny;
    yz += ny * nz;
    zz += nz * nz;
    bx += d * nx;
    by += d * ny;
    bz += d * nz;
  }
  const [ca, cb, cc]: number[] = [
    yy * zz - yz * yz,
    xz * yz - xy * zz,
    xy * yz - xz * yy,
  ];
  const size3: number = xx * ca! + xy * cb! + xz * cc!;
  return [
    (ca! * bx + cb! * by + cc! * bz) / size3,
    (cb! * bx + (xx * zz - xz * xz) * by + (xy * xz - xx * yz) * bz) / size3,
    (cc! * bx + (xy * xz - xx * yz) * by + (xx * yy - xy * xy) * bz) / size3,
  ];
}

function slope(reading: ILoftComposition.IReading): number[] {
  const n: number[] = [0, 0, 0];
  for (const { weight, reading: { normal } } of reading.parts)
    for (let a = 0; a < 3; ++a) n[a]! += weight * normal[a]!;
  const size: number = hypotBinary64(n[0]!, n[1]!, n[2]!) || 1;
  return n.map((x) => x / size);
}
