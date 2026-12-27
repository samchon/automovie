import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHairRandom } from "../scalp-hair/IHumanHairRandom";
import { createHumanHairRandom } from "../scalp-hair/createHumanHairRandom";
import type { IHumanLashAnchor } from "./IHumanLashAnchor";
import type { IHumanLashLaw } from "./IHumanLashLaw";
import type { IHumanLashRoot } from "./IHumanLashRoot";
import type { IHumanLashRow } from "./IHumanLashRow";
import type { IHumanLashSurface } from "./IHumanLashSurface";
import { prepareHumanLashAnchor } from "./prepareHumanLashAnchor";
import { readHumanLashSeat } from "./readHumanLashSeat";

/**
 * Grow one lid's lashes on the rest skin.
 *
 * The front edge runs one margin ahead of the back one. The
 * follicles stand along it in ranks over the front of the margin, and each
 * shaft leaves straight ahead, curls away from the fissure and fans out toward
 * the canthi. It never comes nearer to the ball than it left it: toward the outer corner the
 * lid looks aside, and a shaft that went straight ahead would lie in its skin.
 * When scaled to physical metres, any shaft that would pierce an overhanging lid
 * fold or margin lip relaxes its emergence pitch and curl smoothly until it clears
 * the local skin while preserving exact segment length and clearance from the ball.
 * A shaft that no pitch clears keeps its own, and the row names it.
 *
 * @reference [HumanGenProc](https://github.com/SamG-Coder/HumanGenProc): its lashes and its
 *   lid, ported
 *
 * @param surface Rest skin.
 * @param rim Body vertices of the lid's back edge, medial to lateral.
 * @param eye Centre of the eye.
 * @param side The wearer's side.
 * @param row The lid.
 * @param law The lash law.
 * @param seed The person's seed.
 * @param sizing Optional physical sizing: `maxLength` sets the longest lash of this row in
 *   metres and writes the derived `scale`; `scale` applies a previously derived scale.
 * @returns The row, or null for a lid shorter than its lash-free ends.
 */
export function prepareHumanLashRow(
  surface: Pick<IHumanLashSurface, "indices" | "positions" | "ranges">,
  rim: readonly number[],
  eye: AutoMovieVector3Tuple,
  side: "left" | "right",
  row: "upper" | "lower",
  law: IHumanLashLaw,
  seed: number,
  sizing?: { readonly maxLength?: number; scale?: number },
): IHumanLashRow | null {
  const { clamp, cos, hypot, log, pow, sin }: typeof AutoMovieGeometryMath = AutoMovieGeometryMath;
  const { positions }: typeof surface = surface;
  const { ranks, perMm, active, length, diameter, angle, angleSpread, curl }: IHumanLashLaw.IRow = law[row];
  const lateral: number = side === "right" ? 1 : -1;
  const away: number = row === "upper" ? 1 : -1;
  const anchor: ReturnType<typeof prepareHumanLashAnchor> =
    prepareHumanLashAnchor(surface, rim, 2 * law.margin);
  const front: AutoMovieVector3Tuple[] = rim.map((
    vertex: number,
  ): AutoMovieVector3Tuple => {
    const px: number = positions[3 * vertex]!;
    const py: number = positions[3 * vertex + 1]!;
    const pz: number = positions[3 * vertex + 2]!;
    const rx: number = Math.max(0, px - eye[0]);
    const rz: number = pz - eye[2];
    const rLen: number = hypot(rx, rz);
    const ox: number = rLen > 1e-9 ? rx / rLen : 1;
    const oz: number = rLen > 1e-9 ? rz / rLen : 0;
    return anchor([px + law.margin * ox, py, pz + law.margin * oz]).point;
  });
  const arcs: number[] = [0];
  for (let i: number = 1; i < front.length; ++i)
    arcs.push(arcs[i - 1]! + V.distance(front[i]!, front[i - 1]!));
  const span: number = arcs.at(-1)! -
    law.medialExclusion -
    law.lateralExclusion;
  if (span <= 0) return null;
  const count: number = Math.max(1, Math.round(1000 * span * perMm));
  const candidates: number = Math.max(count, Math.round(count / active));

  const random: IHumanHairRandom = createHumanHairRandom(SEEDS[side][row] ^ Math.imul(seed, 0x9e3779b9));
  // Box and Muller's transform of two uniform draws.
  function normal(): number {
    return Math.sqrt(-2 * log(1 - random.next())) *
      cos(2 * Math.PI * random.next());
  }
  const grown: Set<number> = new Set(
    Array.from({ length: candidates }, (
      _: unknown,
      i: number,
    ): [number, number] => [random.next(), i])
      .sort(([a]: [number, number], [b]: [number, number]): number => a - b)
      .slice(0, count)
      .map(([, i]: [number, number]): number => i),
  );
  const drafts: IDraftLash[] = [];
  let maxRaw: number = 0;
  let segment: number = 1;
  for (let i: number = 0; i < candidates; ++i) {
    // Every follicle draws, so that a change of their number moves no other lash.
    const s: number = (i + random.next()) / candidates;
    const depth: number = ((i %
      ranks) +
      0.28 +
      0.44 * random.next()) / ranks *
      0.22;
    const long: number = length * (0.5 +
      0.55 * pow(sin(Math.PI * s), 0.65)) *
      clamp(1 + 0.135 * normal(), 0.56, 1.25);
    const fan: number = (s -
      0.43) * 1.42 +
      0.1 * normal() +
      0.105 * sin(51 * s);
    const lean: number = angle + angleSpread * normal();
    const turn: number = Math.max(0.05, curl * (0.55 + 0.45 * sin(Math.PI * s)) + 0.17 * normal());
    const thick: number = clamp(
      diameter + 0.000011 * normal(),
      0.000035,
      0.000116,
    );
    if (!grown.has(i)) continue;

    const along: number = law.medialExclusion + span * s;
    while (segment < front.length - 1 && arcs[segment]! < along) ++segment;
    const t: number = (along -
      arcs[segment -
      1]!) /
      (arcs[segment]! -
      arcs[segment -
      1]!);
    const from: AutoMovieVector3Tuple = front[segment - 1]!;
    const to: AutoMovieVector3Tuple = front[segment]!;
    const fx: number = from[0] + t * (to[0] - from[0]);
    const fy: number = from[1] + t * (to[1] - from[1]);
    const fz: number = from[2] + t * (to[2] - from[2]);
    const rx: number = Math.max(0, fx - eye[0]);
    const rz: number = fz - eye[2];
    const rLen: number = hypot(rx, rz);
    const ox: number = rLen > 1e-9 ? rx / rLen : 1;
    const oz: number = rLen > 1e-9 ? rz / rLen : 0;
    const { corners, weights }: IHumanLashAnchor = anchor([
      fx - law.margin * depth * ox,
      fy,
      fz - law.margin * depth * oz,
    ]);
    const seat: AutoMovieVector3Tuple = readHumanLashSeat(positions, { corners, weights });
    const ray: AutoMovieVector3Tuple = V.sub(seat, eye);
    const out: AutoMovieVector3Tuple = V.scale(ray, 1 / hypot(ray[0], ray[1], ray[2]));
    if (long > maxRaw) maxRaw = long;
    drafts.push({
      corners,
      weights,
      seat,
      out,
      long,
      lean,
      turn,
      fan,
      wiggle: 0.14 * sin(62 * s),
      radius: thick / 2,
    });
  }

  let scale: number = 1;
  let physical: boolean = false;
  if (sizing !== undefined) {
    if (sizing.scale !== undefined) {
      scale = sizing.scale;
      physical = true;
    } else if (sizing.maxLength !== undefined && maxRaw > 0) {
      scale = sizing.maxLength / maxRaw;
      sizing.scale = scale;
      physical = true;
    }
  }

  const localTris: ILocalTriangles | null = physical
    ? collectLocalTriangles(surface, drafts, maxRaw * scale + 0.004)
    : null;
  const candidate: Float64Array = new Float64Array(3 * (law.segments + 1));
  const roots: IHumanLashRoot[] = [];
  const piercing: number[] = [];
  for (const draft of drafts) {
    const physLen: number = draft.long * scale;
    const path: Float64Array = new Float64Array(3 * (law.segments + 1));
    traceShaft(
      draft.out,
      away,
      lateral,
      law.segments,
      physLen,
      draft.lean,
      draft.turn,
      draft.fan,
      draft.wiggle,
      path,
    );
    if (
      localTris !== null &&
      pathHitsTriangles(draft.seat, draft.corners, path, law.segments, localTris)
    ) {
      let cleared: boolean = false;
      for (let step: number = 1; step <= 24; ++step) {
        const f: number = step / 24;
        const leanTry: number = Math.max(-0.45, draft.lean - 0.75 * f);
        const turnTry: number = Math.max(0.05, draft.turn * (1 - 0.95 * f));
        traceShaft(
          draft.out,
          away,
          lateral,
          law.segments,
          physLen,
          leanTry,
          turnTry,
          draft.fan,
          draft.wiggle,
          candidate,
        );
        if (!pathHitsTriangles(draft.seat, draft.corners, candidate, law.segments, localTris)) {
          path.set(candidate);
          cleared = true;
          break;
        }
      }
      if (!cleared) {
        for (let step: number = 1; step <= 12; ++step) {
          const f: number = step / 12;
          const leanTry: number = draft.lean - 0.75 - 0.55 * f;
          traceShaft(
            draft.out,
            away,
            lateral,
            law.segments,
            physLen,
            leanTry,
            0.05,
            draft.fan,
            draft.wiggle,
            candidate,
          );
          if (!pathHitsTriangles(draft.seat, draft.corners, candidate, law.segments, localTris)) {
            path.set(candidate);
            cleared = true;
            break;
          }
        }
      }
      if (!cleared) piercing.push(roots.length);
    }
    roots.push({
      side,
      row,
      order: roots.length,
      corners: draft.corners,
      weights: draft.weights,
      seat: draft.seat,
      length: physLen,
      path,
      radius: draft.radius,
    });
  }
  return { side, row, eye, span, roots, piercing };
}

interface IDraftLash {
  readonly corners: readonly [number, number, number];
  readonly weights: readonly [number, number, number];
  readonly seat: AutoMovieVector3Tuple;
  readonly out: AutoMovieVector3Tuple;
  readonly long: number;
  readonly lean: number;
  readonly turn: number;
  readonly fan: number;
  readonly wiggle: number;
  readonly radius: number;
}

interface ILocalTriangles {
  readonly count: number;
  readonly verts: Uint32Array;
  readonly data: Float64Array;
}

/** Trace one shaft keeping exact segment length and the clearance cone over the globe. */
function traceShaft(
  out: AutoMovieVector3Tuple,
  away: number,
  lateral: number,
  segments: number,
  length: number,
  lean: number,
  turn: number,
  fan: number,
  wiggle: number,
  path: Float64Array,
): void {
  const { cos, hypot, sin }: typeof AutoMovieGeometryMath = AutoMovieGeometryMath;
  path[0] = 0;
  path[1] = 0;
  path[2] = 0;
  let x: number = 0;
  let y: number = 0;
  let z: number = 0;
  const segLen: number = length / segments;
  const tangentShare: number = Math.sqrt(Math.max(0, 1 - CLEAR * CLEAR)) * segLen;
  for (let k: number = 1; k <= segments; ++k) {
    const u: number = k / segments;
    const a: number = lean + turn * u;
    const aside: number = fan * (0.4 + 1.08 * u) + wiggle * u;
    const step: number = segLen / hypot(1, aside);
    const way: AutoMovieVector3Tuple = [step * cos(a), step * away * sin(a), step * lateral * aside];
    const outDot: number = V.dot(way, out);
    let [dx, dy, dz]: AutoMovieVector3Tuple = way;
    if (outDot < CLEAR * segLen) {
      // Project onto the clearance cone dot(u, out) = CLEAR while keeping exact segment length.
      const tan: AutoMovieVector3Tuple = V.sub(way, V.scale(out, outDot));
      const tanLen: number = hypot(tan[0], tan[1], tan[2]);
      const projected: AutoMovieVector3Tuple = tanLen > 1e-12
        ? V.add(V.scale(out, CLEAR * segLen), V.scale(tan, tangentShare / tanLen))
        : V.scale(out, segLen);
      [dx, dy, dz] = projected;
    }
    x += dx;
    y += dy;
    z += dz;
    path[3 * k] = x;
    path[3 * k + 1] = y;
    path[3 * k + 2] = z;
  }
}

/** Pack triangles within reach of the row's roots together with their bounding boxes. */
function collectLocalTriangles(
  surface: Pick<IHumanLashSurface, "indices" | "positions" | "ranges">,
  drafts: readonly IDraftLash[],
  reach: number,
): ILocalTriangles {
  const { positions, indices }: typeof surface = surface;
  let minX: number = Infinity;
  let minY: number = Infinity;
  let minZ: number = Infinity;
  let maxX: number = -Infinity;
  let maxY: number = -Infinity;
  let maxZ: number = -Infinity;
  for (const { seat } of drafts) {
    if (seat[0] - reach < minX) minX = seat[0] - reach;
    if (seat[0] + reach > maxX) maxX = seat[0] + reach;
    if (seat[1] - reach < minY) minY = seat[1] - reach;
    if (seat[1] + reach > maxY) maxY = seat[1] + reach;
    if (seat[2] - reach < minZ) minZ = seat[2] - reach;
    if (seat[2] + reach > maxZ) maxZ = seat[2] + reach;
  }
  const hit: number[] = [];
  const ranges = surface.ranges?.(minY, maxY) ?? [[0, indices.length] as const];
  for (const [start, stop] of ranges)
    for (let t: number = start; t < stop; t += 3) {
      const a: number = 3 * indices[t]!;
      const b: number = 3 * indices[t + 1]!;
      const c: number = 3 * indices[t + 2]!;
      const ax: number = positions[a]!;
      const bx: number = positions[b]!;
      const cx: number = positions[c]!;
      if (Math.max(ax, bx, cx) < minX || Math.min(ax, bx, cx) > maxX) continue;
      const ay: number = positions[a + 1]!;
      const by: number = positions[b + 1]!;
      const cy: number = positions[c + 1]!;
      if (Math.max(ay, by, cy) < minY || Math.min(ay, by, cy) > maxY) continue;
      const az: number = positions[a + 2]!;
      const bz: number = positions[b + 2]!;
      const cz: number = positions[c + 2]!;
      if (Math.max(az, bz, cz) < minZ || Math.min(az, bz, cz) > maxZ) continue;
      hit.push(t);
    }
  const count: number = hit.length;
  const verts: Uint32Array = new Uint32Array(3 * count);
  const data: Float64Array = new Float64Array(15 * count);
  for (let i: number = 0; i < count; ++i) {
    const t: number = hit[i]!;
    const va: number = indices[t]!;
    const vb: number = indices[t + 1]!;
    const vc: number = indices[t + 2]!;
    verts[3 * i] = va;
    verts[3 * i + 1] = vb;
    verts[3 * i + 2] = vc;
    const a: number = 3 * va;
    const b: number = 3 * vb;
    const c: number = 3 * vc;
    const ax: number = positions[a]!;
    const ay: number = positions[a + 1]!;
    const az: number = positions[a + 2]!;
    const bx: number = positions[b]!;
    const by: number = positions[b + 1]!;
    const bz: number = positions[b + 2]!;
    const cx: number = positions[c]!;
    const cy: number = positions[c + 1]!;
    const cz: number = positions[c + 2]!;
    const o: number = 15 * i;
    data[o] = ax;
    data[o + 1] = ay;
    data[o + 2] = az;
    data[o + 3] = bx - ax;
    data[o + 4] = by - ay;
    data[o + 5] = bz - az;
    data[o + 6] = cx - ax;
    data[o + 7] = cy - ay;
    data[o + 8] = cz - az;
    data[o + 9] = Math.min(ax, bx, cx);
    data[o + 10] = Math.max(ax, bx, cx);
    data[o + 11] = Math.min(ay, by, cy);
    data[o + 12] = Math.max(ay, by, cy);
    data[o + 13] = Math.min(az, bz, cz);
    data[o + 14] = Math.max(az, bz, cz);
  }
  return { count, verts, data };
}

/** Whether any segment of a shaft intersects a triangle of the local skin. */
function pathHitsTriangles(
  seat: AutoMovieVector3Tuple,
  corners: readonly [number, number, number],
  path: Float64Array,
  segments: number,
  { count, verts, data }: ILocalTriangles,
): boolean {
  const sx: number = seat[0];
  const sy: number = seat[1];
  const sz: number = seat[2];
  let pMinX: number = sx;
  let pMaxX: number = sx;
  let pMinY: number = sy;
  let pMaxY: number = sy;
  let pMinZ: number = sz;
  let pMaxZ: number = sz;
  for (let k: number = 1; k <= segments; ++k) {
    const px: number = sx + path[3 * k]!;
    const py: number = sy + path[3 * k + 1]!;
    const pz: number = sz + path[3 * k + 2]!;
    if (px < pMinX) pMinX = px;
    if (px > pMaxX) pMaxX = px;
    if (py < pMinY) pMinY = py;
    if (py > pMaxY) pMaxY = py;
    if (pz < pMinZ) pMinZ = pz;
    if (pz > pMaxZ) pMaxZ = pz;
  }
  const c0: number = corners[0];
  const c1: number = corners[1];
  const c2: number = corners[2];
  for (let i: number = 0; i < count; ++i) {
    const o: number = 15 * i;
    if (data[o + 10]! < pMinX || data[o + 9]! > pMaxX) continue;
    if (data[o + 12]! < pMinY || data[o + 11]! > pMaxY) continue;
    if (data[o + 14]! < pMinZ || data[o + 13]! > pMaxZ) continue;
    const va: number = verts[3 * i]!;
    const vb: number = verts[3 * i + 1]!;
    const vc: number = verts[3 * i + 2]!;
    const sharesRoot: boolean =
      va === c0 || va === c1 || va === c2 ||
      vb === c0 || vb === c1 || vb === c2 ||
      vc === c0 || vc === c1 || vc === c2;
    const v0x: number = data[o]!;
    const v0y: number = data[o + 1]!;
    const v0z: number = data[o + 2]!;
    const e1x: number = data[o + 3]!;
    const e1y: number = data[o + 4]!;
    const e1z: number = data[o + 5]!;
    const e2x: number = data[o + 6]!;
    const e2y: number = data[o + 7]!;
    const e2z: number = data[o + 8]!;
    for (let k: number = 1; k <= segments; ++k) {
      if (k === 1 && sharesRoot) continue;
      const ax: number = sx + path[3 * (k - 1)]!;
      const ay: number = sy + path[3 * (k - 1) + 1]!;
      const az: number = sz + path[3 * (k - 1) + 2]!;
      const dx: number = path[3 * k]! - path[3 * (k - 1)]!;
      const dy: number = path[3 * k + 1]! - path[3 * (k - 1) + 1]!;
      const dz: number = path[3 * k + 2]! - path[3 * (k - 1) + 2]!;
      const px: number = dy * e2z - dz * e2y;
      const py: number = dz * e2x - dx * e2z;
      const pz: number = dx * e2y - dy * e2x;
      const det: number = e1x * px + e1y * py + e1z * pz;
      if (Math.abs(det) < 1e-14) continue;
      const inv: number = 1 / det;
      const tx: number = ax - v0x;
      const ty: number = ay - v0y;
      const tz: number = az - v0z;
      const u: number = (tx * px + ty * py + tz * pz) * inv;
      if (u < 0 || u > 1) continue;
      const qx: number = ty * e1z - tz * e1y;
      const qy: number = tz * e1x - tx * e1z;
      const qz: number = tx * e1y - ty * e1x;
      const v: number = (dx * qx + dy * qy + dz * qz) * inv;
      if (v < 0 || u + v > 1) continue;
      const s: number = (e2x * qx + e2y * qy + e2z * qz) * inv;
      if (s > 1e-5 && s <= 1 + 1e-5) return true;
    }
  }
  return false;
}

/** ESTIMATE: share of its way by which a lash goes out from the ball at least, 38 degrees over the lid. */
const CLEAR: number = 0.62;

/** One stream per row, so that no row moves another. */
const SEEDS: Readonly<Record<"left" | "right", Readonly<Record<"upper" | "lower", number>>>> = {
  left: { upper: 0x6c617368, lower: 0x726f6f74 },
  right: { upper: 0x7068736c, lower: 0x746f6f72 },
};
