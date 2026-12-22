import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftMesh } from "./ILoftMesh";
import { readLoftComposition } from "./readLoftComposition";

/**
 * Contour a composition into one closed mesh.
 *
 * Dual contouring on an octree (Ju, Losasso, Schaefer and Warren 2002): every
 * smallest edge that crosses the surface makes a face between the cells around
 * it, so cells of different sizes meet without a crack. Vertices settle on the
 * smooth surface along its gradient.
 */
export function contourLoftComposition(tree: ILoftComposition): ILoftMesh {
  const names: string[] = [];
  const box: number[] = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  let unit: number = Infinity;
  (function visit(node: ILoftComposition): void {
    if (node.type !== "part") return node.children.forEach(visit);
    names.push(node.name);
    unit = Math.min(unit, node.solid.detail);
    const b: Float64Array = node.solid.bounds;
    const [low, high] = node.mirrored ? [-b[3]!, -b[0]!] : [b[0]!, b[3]!];
    [low, b[1]!, b[2]!].forEach((v, a) => (box[a] = Math.min(box[a]!, v)));
    [high, b[4]!, b[5]!].forEach((v, a) => (box[a + 3] = Math.max(box[a + 3]!, v)));
  })(tree);

  // Cells are cubes at whole multiples of the finest size.
  let span: number = 1;
  while (span * unit < 2 * unit + Math.max(...[0, 1, 2].map((a) => box[a + 3]! - box[a]!))) span *= 2;
  const origin: number[] = [0, 1, 2].map((a) => (box[a]! + box[a + 3]!) / 2 - (span * unit) / 2 + 0.31 * unit);
  const wide: number = span + 1;
  const code = (x: number, y: number, z: number): number => (x * wide + y) * wide + z;
  const read = (x: number, y: number, z: number, limit?: number): ILoftComposition.IReading | null =>
    readLoftComposition(tree, origin[0]! + x * unit, origin[1]! + y * unit, origin[2]! + z * unit, limit);
  const corners: Map<number, number> = new Map();
  const height = (x: number, y: number, z: number, size: number): number => {
    const key: number = code(x, y, z);
    let value: number | undefined = corners.get(key);
    if (value === undefined) corners.set(key, (value = read(x, y, z, 2 * size * unit)?.distance ?? Infinity));
    return value;
  };
  // Where the surface crosses an edge, in cell units, and its normal there.
  const crossings: Map<number, number[] | null> = new Map();
  const crossing = (x: number, y: number, z: number, axis: number, size: number): number[] | null => {
    const key: number = 3 * (code(x, y, z) * 64 + Math.log2(size)) + axis;
    const known: number[] | null | undefined = crossings.get(key);
    if (known !== undefined) return known;
    const start: number = height(x, y, z, size);
    const end: number = height(x + (axis === 0 ? size : 0), y + (axis === 1 ? size : 0), z + (axis === 2 ? size : 0), size);
    let result: number[] | null = null;
    if (start < 0 !== end < 0) {
      const p: number[] = [x, y, z];
      let [low, high, below, above] = [0, 1, start, end];
      let reading: ILoftComposition.IReading | null = null;
      for (let step = 0; step < 2; ++step) {
        const share: number = Number.isFinite(above - below) ? Math.min(0.95, Math.max(0.05, below / (below - above))) : 0.5;
        const at: number = low + share * (high - low);
        p[axis] = [x, y, z][axis]! + at * size;
        reading = read(p[0]!, p[1]!, p[2]!, 2 * size * unit);
        if (!reading) break;
        if (reading.distance < 0 === start < 0) [low, below] = [at, reading.distance];
        else [high, above] = [at, reading.distance];
      }
      if (reading) {
        const n: number[] = slope(reading);
        let finest: number = Infinity;
        for (const { part, weight } of reading.parts)
          if (Math.abs(weight) > 0.02) finest = Math.min(finest, part.solid.detail);
        // The last reading moves the crossing plane the rest of the way.
        result = [...p.map((v, a) => v - reading.distance / unit * n[a]!), ...n, finest];
      } else result = [...p, 0, 0, 0, Infinity];
    }
    crossings.set(key, result);
    return result;
  };

  const divided: Map<number, Set<number>> = new Map();
  const leaves: Map<number, Map<number, [number, number, number]>> = new Map();
  for (let size = span; size >= 1; size /= 2) {
    divided.set(size, new Set());
    leaves.set(size, new Map());
  }
  (function divide(x: number, y: number, z: number, size: number): void {
    // Half the diagonal and as much again: a blend is steeper than a distance.
    const reach: number = 1.5 * size * unit;
    const centre: ILoftComposition.IReading | null = read(x + size / 2, y + size / 2, z + size / 2, reach);
    if (!centre || Math.abs(centre.distance) > reach) return;
    // Cells shrink to the finest detail where the surface turns inside them.
    let finest: number = Infinity;
    for (const { part, weight } of centre.parts)
      if (Math.abs(weight) > 0.02) finest = Math.min(finest, part.solid.detail);
    let split: boolean = size * unit > 4.01 * finest;
    if (!split && size > 1) {
      const facing: number[] = slope(centre);
      // A gap or a wall thinner than the cell may lie between its edges. The
      // distances at the corners then leave the plane through the centre.
      for (let k = 0; k < 8 && !split && size * unit > 0.26 * finest; ++k) {
        const [dx, dy, dz]: number[] = [k & 1 ? size : 0, k & 2 ? size : 0, k & 4 ? size : 0];
        const level: number = centre.distance
          + unit * (facing[0]! * (dx! - size / 2) + facing[1]! * (dy! - size / 2) + facing[2]! * (dz! - size / 2));
        const actual: number = height(x + dx!, y + dy!, z + dz!, size);
        split = Math.abs(actual - level) > 0.6 * size * unit
          && Math.min(Math.abs(actual), Math.abs(centre.distance)) < 0.6 * size * unit;
      }
      for (let axis = 0; axis < 3 && !split; ++axis)
        for (let k = 0; k < 4 && !split; ++k) {
          const from: number[] = [x, y, z];
          from[(axis + 1) % 3]! += k & 1 ? size : 0;
          from[(axis + 2) % 3]! += k & 2 ? size : 0;
          const mark: number[] | null = crossing(from[0]!, from[1]!, from[2]!, axis, size);
          if (!mark) continue;
          const turn: number = facing[0]! * mark[3]! + facing[1]! * mark[4]! + facing[2]! * mark[5]!;
          // Where two sheets meet, cells shrink two octaves further to keep
          // them apart.
          split = turn < 0.985 && size * unit > (turn < 0.5 ? 0.26 : 1.01) * Math.min(finest, mark[6]!);
        }
    }
    if (split) {
      const half: number = size / 2;
      divided.get(size)!.add(code(x, y, z));
      for (let k = 0; k < 8; ++k)
        divide(x + (k & 1 ? half : 0), y + (k & 2 ? half : 0), z + (k & 4 ? half : 0), half);
      return;
    }
    leaves.get(size)!.set(code(x, y, z), [x, y, z]);
  })(0, 0, 0, span);
  const sizes: number[] = [...leaves.keys()].filter((size) => leaves.get(size)!.size).sort((a, b) => a - b);

  const positions: number[] = [];
  const normals: number[] = [];
  const reaches: number[] = [];
  const faces: number[][] = [];
  const made: Map<string, number> = new Map();
  // Whether the surface turns by more than about forty degrees within a vertex's cell.
  const creased: boolean[] = [];
  /** Bring a vertex onto the surface along its gradient. */
  const land = (id: number): ILoftComposition.IReading => {
    for (let step = 0; ; ++step) {
      const at: [number, number, number] = [positions[3 * id]!, positions[3 * id + 1]!, positions[3 * id + 2]!];
      // Evening out may carry a vertex on a crease farther than its cell reaches.
      const reading: ILoftComposition.IReading =
        readLoftComposition(tree, ...at, reaches[id]!) ?? readLoftComposition(tree, ...at)!;
      const n: number[] = slope(reading);
      for (let a = 0; a < 3; ++a) {
        positions[3 * id + a]! -= reading.distance * n[a]!;
        normals[3 * id + a] = n[a]!;
      }
      // Readings across an inlay's border stay below the distance, so one step falls short there.
      if (step === 3 || Math.abs(reading.distance) < 0.01 * unit) return reading;
    }
  };
  const vertex = (x: number, y: number, z: number, size: number): number => {
    const key: string = `${size}:${code(x, y, z)}`;
    const known: number | undefined = made.get(key);
    if (known !== undefined) return known;
    const marks: number[][] = [];
    for (let axis = 0; axis < 3; ++axis)
      for (let k = 0; k < 4; ++k) {
        const from: number[] = [x, y, z];
        from[(axis + 1) % 3]! += k & 1 ? size : 0;
        from[(axis + 2) % 3]! += k & 2 ? size : 0;
        const mark: number[] | null = crossing(from[0]!, from[1]!, from[2]!, axis, size);
        if (mark) marks.push(mark);
      }
    const inner: number[] = settle(marks, [x, y, z], size);
    const id: number = reaches.length;
    positions.push(...inner.map((v, a) => origin[a]! + unit * v));
    normals.push(0, 0, 0);
    // The surface crosses the cell, so it is never farther than two sizes.
    reaches.push(2 * size * unit);
    creased.push(marks.some((p, i) => marks.some((q, j) => j < i && p[3]! * q[3]! + p[4]! * q[4]! + p[5]! * q[5]! < 0.77)));
    land(id);
    made.set(key, id);
    return id;
  };

  const seen: Set<string> = new Set();
  const twice = (v: number, size: number): number => Math.floor(v / size) * size;
  for (const size of sizes)
    for (const [x, y, z] of leaves.get(size)!.values())
      for (let axis = 0; axis < 3; ++axis)
        for (let k = 0; k < 4; ++k) {
          const [b, c] = [(axis + 1) % 3, (axis + 2) % 3];
          const from: number[] = [x, y, z];
          from[b]! += k & 1 ? size : 0;
          from[c]! += k & 2 ? size : 0;
          const to: number[] = [...from];
          to[axis]! += size;
          const start: boolean = height(from[0]!, from[1]!, from[2]!, size) < 0;
          if (start === height(to[0]!, to[1]!, to[2]!, size) < 0) continue;
          const key: string = `${axis}:${code(from[0]!, from[1]!, from[2]!)}`;
          if (seen.has(key)) continue;
          const around: [number, number, number, number][] = [];
          let whole: boolean = true;
          for (const [sb, sc] of [[-0.25, -0.25], [0.25, -0.25], [0.25, 0.25], [-0.25, 0.25]] as const) {
            const probe: number[] = [...from];
            probe[axis]! += size / 2;
            probe[b]! += sb;
            probe[c]! += sc;
            for (const other of sizes) {
              if (other < size) continue;
              const cell: number[] = probe.map((v) => twice(v, other));
              const place: number = code(cell[0]!, cell[1]!, cell[2]!);
              // Smaller cells beside it carry this edge in halves.
              if (other === size && divided.get(size)!.has(place)) whole = false;
              if (!leaves.get(other)!.has(place)) continue;
              around.push([cell[0]!, cell[1]!, cell[2]!, other]);
              break;
            }
          }
          if (!whole) continue;
          seen.add(key);
          const ids: number[] = [...new Set(around.map((cell) => vertex(...cell)))];
          if (!start) ids.reverse();
          if (ids.length > 2) faces.push(ids);
        }

  // Vertices even out along the surface, those on a crease only along it.
  const neighbors: Set<number>[] = reaches.map(() => new Set());
  for (const face of faces)
    face.forEach((id, i) => {
      const next: number = face[(i + 1) % face.length]!;
      neighbors[id]!.add(next);
      neighbors[next]!.add(id);
    });
  for (let round = 0; round < 3; ++round) {
    const moves: Float64Array = new Float64Array(positions.length);
    neighbors.forEach((ring, id) => {
      const n: number[] = [0, 1, 2].map((a) => normals[3 * id + a]!);
      const d: number[] = [0, 0, 0];
      let least: number = 1;
      let bend: number[] = n;
      for (const other of ring) {
        const m: number[] = [0, 1, 2].map((a) => normals[3 * other + a]!);
        const facing: number = n[0]! * m[0]! + n[1]! * m[1]! + n[2]! * m[2]!;
        if (facing < least) [least, bend] = [facing, m];
        for (let a = 0; a < 3; ++a) d[a]! += (positions[3 * other + a]! - positions[3 * id + a]!) / ring.size;
      }
      if (creased[id]) {
        const t: number[] = [
          n[1]! * bend[2]! - n[2]! * bend[1]!, n[2]! * bend[0]! - n[0]! * bend[2]!, n[0]! * bend[1]! - n[1]! * bend[0]!,
        ];
        const share: number = (d[0]! * t[0]! + d[1]! * t[1]! + d[2]! * t[2]!) / (t[0]! ** 2 + t[1]! ** 2 + t[2]! ** 2 || 1);
        for (let a = 0; a < 3; ++a) moves[3 * id + a] = share * t[a]! / 2;
      } else {
        const rise: number = d[0]! * n[0]! + d[1]! * n[1]! + d[2]! * n[2]!;
        for (let a = 0; a < 3; ++a) moves[3 * id + a] = (d[a]! - rise * n[a]!) / 2;
      }
    });
    for (let i = 0; i < positions.length; ++i) positions[i]! += moves[i]!;
    for (let id = 0; id < reaches.length; ++id) land(id);
    // One reading knows one side of a crease only. The tangent planes around a
    // vertex on it meet where both sides do.
    const met: Map<number, number[]> = new Map();
    for (let id = 0; id < reaches.length; ++id) {
      if (!creased[id]) continue;
      const here: number[] = [0, 1, 2].map((a) => positions[3 * id + a]!);
      const planes: number[][] = [id, ...neighbors[id]!].map((other) =>
        [0, 1, 2].map((a) => positions[3 * other + a]!).concat([0, 1, 2].map((a) => normals[3 * other + a]!)));
      const step: number[] = meet(planes, here, 0.05 * planes.length);
      // Sheets that run almost along each other meet nowhere near.
      const far: number = Math.hypot(...step) / (reaches[id]! / 4);
      met.set(id, here.map((v, a) => v + step[a]! / Math.max(1, far)));
    }
    for (const [id, place] of met) for (let a = 0; a < 3; ++a) positions[3 * id + a] = place[a]!;
  }

  const owners: number[] = [];
  const charts: number[] = [];
  for (let id = 0; id < reaches.length; ++id) {
    const { parts } = creased[id]
      ? readLoftComposition(tree, positions[3 * id]!, positions[3 * id + 1]!, positions[3 * id + 2]!)! : land(id);
    const main = parts.reduce((a, b) => (Math.abs(b.weight) > Math.abs(a.weight) ? b : a));
    const chart: number[] = [0, 0];
    const { vertices, shares } = main.reading;
    const { charts: places, period } = main.part.solid;
    for (let i = 0; i < 3; ++i) {
      // Places count from the triangle's first corner, across the closing
      // sketch of a ring as well.
      const [from, base] = [places[2 * vertices[0]!]!, places[2 * vertices[0]! + 1]!];
      const step: number = places[2 * vertices[i]!]! - from;
      const turn: number = places[2 * vertices[i]! + 1]! - base;
      chart[0]! += shares[i]! * (from + step - (period ? period * Math.round(step / period) : 0));
      chart[1]! += shares[i]! * (base + turn - Math.round(turn));
    }
    owners.push(names.indexOf(main.part.name));
    charts.push(...chart);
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
      const size: number = Math.hypot(...sum);
      if (size) for (let a = 0; a < 3; ++a) normals[3 * id + a] = sum[a]! / size;
    }
  }

  // A quad splits where its two triangles face the surface best.
  const facing = (a: number, b: number, c: number): number => {
    const [u, v] = [b, c].map((id) => [0, 1, 2].map((k) => positions[3 * id + k]! - positions[3 * a + k]!)) as [number[], number[]];
    const w: number[] = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
    const size: number = Math.hypot(...w) || Infinity;
    return [a, b, c].reduce((least, id) =>
      Math.min(least, [0, 1, 2].reduce((sum, k) => sum + w[k]! * normals[3 * id + k]!, 0) / size), 1);
  };
  const indices: number[] = [];
  for (const [a, b, c, d] of faces as [number, number, number, number | undefined][])
    if (d === undefined) indices.push(a, b, c);
    else if (Math.min(facing(a, b, c), facing(a, c, d)) >= Math.min(facing(b, c, d), facing(b, d, a)))
      indices.push(a, b, c, a, c, d);
    else indices.push(b, c, d, b, d, a);
  return {
    positions: Float64Array.from(positions), normals: Float64Array.from(normals),
    indices: Uint32Array.from(indices), owners: Int32Array.from(owners),
    charts: Float64Array.from(charts), parts: names,
  };
}

/** Point of a cell closest to all tangent planes at its crossings. */
function settle(marks: number[][], corner: number[], size: number): number[] {
  if (!marks.length) return corner.map((v) => v + size / 2);
  const mean: number[] = [0, 1, 2].map((a) => marks.reduce((s, m) => s + m[a]!, 0) / marks.length);
  const moved: number[] = meet(marks, mean, 0.05 * marks.length);
  return moved.map((v, a) => Math.min(corner[a]! + size, Math.max(corner[a]!, mean[a]! + v)));
}

/**
 * Step from a point to where planes, given by point and normal, meet. A weak
 * spring holds the directions that no plane decides.
 */
function meet(planes: number[][], from: number[], spring: number): number[] {
  let [xx, xy, xz, yy, yz, zz, bx, by, bz] = [spring, 0, 0, spring, 0, spring, 0, 0, 0];
  for (const [px, py, pz, nx, ny, nz] of planes as [number, number, number, number, number, number][]) {
    const d: number = nx * (px - from[0]!) + ny * (py - from[1]!) + nz * (pz - from[2]!);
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
  const [ca, cb, cc]: number[] = [yy * zz - yz * yz, xz * yz - xy * zz, xy * yz - xz * yy];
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
  const size: number = Math.hypot(...n) || 1;
  return n.map((x) => x / size);
}
