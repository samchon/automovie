import { AutoMovieEngineViewLoft } from "@automovie/engine";
import type {
  IAutoMovieConstructionNode,
  IAutoMovieConstructionPort,
  IAutoMovieHumanF1,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieSolidSurface,
  IAutoMovieViewPart,
  AutoMovieVector2Tuple as V2,
  AutoMovieVector3Tuple as V3,
} from "@automovie/interface";

import { AutoMovieHumanSegmentFrame as Frame } from "../AutoMovieHumanSegmentFrame";

const COLUMNS = 160;
const F1_CANTHAL_SPAN_MM = 33.00157785415647;
const RAIL_SCAN_MM = 0.2;
const RIM_CENTRE: V2 = [-2.0, 0.5];

interface EyelidArches {
  readonly upper: readonly V2[];
  readonly lower: readonly V2[];
  readonly tipFilletMm: number;
}

/*
 * F1 +Z palpebral-fissure host loop (`trunk`) in head frontal coordinates
 * relative to `eye.origin` ([dZ, dY] mm; dZ > 0 lateral, dY > 0 up).
 * - Upper arch follows F1's overhanging upper-lid margin.
 * - Lower arch follows the crisp upper-posterior rim of F1's bright upward-
 *   facing lower tarsal shelf (already carried to ~0.05 mm by `trunk.eyes`).
 * - Both arches meet cleanly in sharp acute canthi at the medial caruncle
 *   transition (`z = 19.15`) and lateral canthus (`z = 46.15`).
 */
const HOST_ARCHES: EyelidArches = {
  tipFilletMm: 0.45,
  upper: [
    [-12.38, -6.30], // z = 19.15 medial beak
    [-11.10, -3.15], // z = 20.43
    [-9.50, -0.80],  // z = 22.03
    [-6.86, 1.45],   // z = 24.67
    [-3.51, 3.00],   // z = 28.02
    [-0.05, 3.88],   // z = 31.48
    [3.38, 4.14],    // z = 34.91
    [6.66, 3.94],    // z = 38.19
    [9.82, 3.28],    // z = 41.35
    [12.42, 2.35],   // z = 43.95
    [13.95, 1.18],   // z = 45.48
    [14.62, -0.45],  // z = 46.15 lateral canthus tip
  ],
  lower: [
    [-12.38, -6.30], // z = 19.15 medial beak
    [-10.50, -6.72], // z = 21.03
    [-8.00, -7.00],  // z = 23.53
    [-5.00, -7.25],  // z = 26.53
    [-2.00, -7.48],  // z = 29.53
    [1.15, -7.50],   // z = 32.68 (y = 1586.52: top of bright lower tarsal shelf)
    [4.61, -7.12],   // z = 36.14
    [7.92, -6.22],   // z = 39.45
    [10.97, -4.75],  // z = 42.50
    [12.97, -3.20],  // z = 44.50
    [14.00, -1.78],  // z = 45.53
    [14.62, -0.45],  // z = 46.15 lateral canthus tip
  ],
};

/*
 * F1 +Z 360-degree conjunctival-fornix rail on `eye.pocket`.
 * Strictly encloses `HOST_ARCHES` in the frontal (dZ, dY) plane all the way
 * around the palpebral fissure (superior, inferior, medial and lateral
 * fornices) while remaining strictly inside `eye.pocket`'s 15.18 mm frontal
 * reach (max rYZ = 14.88 mm) and strictly behind `trunk` in X at every column.
 * Thus `eyelid.eye.pocket` wraps monotonically over the lid margin and backward
 * into the conjunctival sac with zero folds and zero skin crossings.
 */
const POCKET_ARCHES: EyelidArches = {
  tipFilletMm: 0.45,
  upper: [
    [-12.75, -6.30], // z = 18.78 medial fornix (rYZ = 14.22 < 15.18 mm)
    [-11.10, -2.45], // z = 20.43 (above host -3.15 -> superior-medial fornix!)
    [-9.50, -0.10],  // z = 22.03 (above host -0.80)
    [-6.86, 2.05],   // z = 24.67 (above host 1.45)
    [-3.51, 3.60],   // z = 28.02
    [-0.05, 4.48],   // z = 31.48
    [3.38, 4.74],    // z = 34.91
    [6.66, 4.54],    // z = 38.19
    [9.82, 3.88],    // z = 41.35
    [12.42, 2.95],   // z = 43.95 (rYZ = 12.77)
    [14.00, 1.65],   // z = 45.53 (rYZ = 14.10)
    [14.85, -0.45],  // z = 46.38 lateral fornix (rYZ = 14.86 < 15.18 mm!)
  ],
  lower: [
    [-12.75, -6.30], // z = 18.78 medial fornix
    [-10.50, -7.50], // z = 21.03 (rYZ = 12.90)
    [-8.00, -8.10],  // z = 23.53
    [-5.00, -8.50],  // z = 26.53
    [-2.00, -8.80],  // z = 29.53
    [1.15, -8.85],   // z = 32.68 (inferior fornix: strictly behind trunk!)
    [4.61, -8.45],   // z = 36.14
    [7.92, -7.55],   // z = 39.45
    [10.97, -6.00],  // z = 42.50
    [12.97, -4.35],  // z = 44.50 (rYZ = 13.68)
    [14.15, -2.55],  // z = 45.68 (rYZ = 14.38)
    [14.85, -0.45],  // z = 46.38 lateral fornix (rYZ = 14.86 < 15.18 mm!)
  ],
};

/** F1's declared fissures and their transition into the orbital pockets. */
export namespace AutoMovieHumanF1EyelidPort {
  /** The eyelid band certifies that the corresponding pocket was admitted. */
  export function band(pocket: string): string {
    return "eyelid." + pocket;
  }

  /**
   * Attach both eyelid bands to the same reflected frontal outline. The band
   * runs from the skin-side edge of each lid on the head over the lid margin
   * into the orbital pocket's conjunctival fornix.
   */
  export function attach(
    placed: IAutoMovieHumanF1.IAssembly,
    host: IAutoMovieConstructionNode,
    trunk: IAutoMovieViewPart,
    pockets: readonly [IAutoMovieViewPart, IAutoMovieViewPart],
  ): IAutoMovieConstructionNode {
    const head = placed.frames.get("head");
    const eye = placed.frames.get("eye");
    const surface = AutoMovieEngineViewLoft.create(trunk).surface;
    if (head === undefined || eye === undefined || surface === null)
      throw new Error("F1's eyelid port needs its head and eye frames and lofted trunk");
    const frontal: IAutoMovieHumanSegmentFrame = {
      origin: eye.origin,
      axes: head.axes,
    };
    const inner = placed.point("endocanthion");
    const outer = placed.point("exocanthion");
    const span = Frame.dot(Frame.sub(outer, inner), head.axes[2]);
    const scale = span / F1_CANTHAL_SPAN_MM;
    const seed = placed.station(trunk.name, 812);

    const hostPoly = sampleArches(HOST_ARCHES, 128);
    const pocketPoly = sampleArches(POCKET_ARCHES, 128);
    const located: V2[] = hostPoly.map(([dZ, dY]) =>
      project(surface, frontal, [dY * scale, dZ * scale], seed).chart,
    );
    const stations = located.map(([s]) => s);
    const phases = located.map(([, p]) => p);
    const lo: V2 = [Math.min(...stations), Math.min(...phases)];
    const hi: V2 = [Math.max(...stations), Math.max(...phases)];
    const centre: V2 = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2];
    const semi: V2 = [(hi[0] - lo[0]) / 2, (hi[1] - lo[1]) / 2];
    const ellipse: V2[] = located.map(([s, t]) => [
      (s - centre[0]) / semi[0],
      (t - centre[1]) / semi[1],
    ]);
    const shape = around(
      (angle) => radial(ellipse, [Math.cos(angle), Math.sin(angle)]).radius,
    );
    const middle: V2 = [RIM_CENTRE[0] * scale, RIM_CENTRE[1] * scale];
    const pocketCentred: V2[] = pocketPoly.map(([dZ, dY]) => [
      (dY - RIM_CENTRE[0]) * scale,
      (dZ - RIM_CENTRE[1]) * scale,
    ]);

    let root = host;
    for (const [index, pocket] of pockets.entries()) {
      const side = index === 0 ? 1 : -1;
      const lofted = AutoMovieEngineViewLoft.create(pocket);
      const wall = lofted.surface;
      const chain = lofted.chain;
      if (wall === null || chain === null)
        throw new Error("F1's eye pocket does not loft");
      const end = chain.layers.at(-1)!.y;
      const first = chain.layers[0]!.y;
      const origin: V3 = [eye.origin[0], eye.origin[1], side * eye.origin[2]];
      const read = (station: number, phase: number): V2 => {
        const d = Frame.sub(wall.jet(station, phase).p as V3, origin);
        const y = Frame.dot(d, head.axes[1]) - middle[0];
        const z = side * Frame.dot(d, head.axes[2]) - middle[1];
        const r = Math.hypot(y, z);
        const dir: V2 = r > 1e-12 ? [y / r, z / r] : [1, 0];
        return [r, radial(pocketCentred, dir).radius];
      };
      const rails = around((_, column) => {
        const phase = (2 * Math.PI * column) / COLUMNS;
        const scan: number[] = [];
        for (let s = end - RAIL_SCAN_MM / 10; s > first; s -= RAIL_SCAN_MM)
          scan.push(s);
        const excess = (station: number): number => {
          const [reach, rim] = read(station, phase);
          return reach - rim;
        };
        const outside = scan.findIndex((s) => excess(s) > 0);
        if (outside <= 0)
          throw new Error("F1's eye pocket does not reach its measured rim");
        let a = scan[outside - 1]!;
        let b = scan[outside]!;
        for (let k = 0; k < 30; ++k) {
          const m = (a + b) / 2;
          if (excess(m) > 0) b = m;
          else a = m;
        }
        return (end - (a + b) / 2) / 1000;
      });
      const port: IAutoMovieConstructionPort = {
        type: "port",
        name: "cut." + pocket.name,
        host: root,
        hostFace: trunk.name,
        loop: {
          centre: { station: centre[0] / 1000, phase: side * centre[1] },
          semi: { stationMetres: semi[0] / 1000, phaseRadians: semi[1] },
          sense: side,
          shape,
        },
        band: band(pocket.name),
        part: { type: "source", name: pocket.name, source: pocket.name },
        partFace: pocket.name,
        recess: true,
        partEnd: "top",
        rail: rails[0]!,
        rails,
        correspondence: "length",
        count: COLUMNS,
        rows: 20,
      };
      root = port;
    }
    return root;
  }
}

function sampleArches(arches: EyelidArches, samplesPerArch: number): V2[] {
  const z0 = arches.upper[0]![0];
  const z1 = arches.upper.at(-1)![0];
  const evalArch = (pts: readonly V2[], z: number): number => {
    if (z <= pts[0]![0]) return pts[0]![1];
    if (z >= pts.at(-1)![0]) return pts.at(-1)![1];
    let i = 0;
    while (i + 1 < pts.length - 1 && pts[i + 1]![0] < z) ++i;
    const p0 = pts[Math.max(0, i - 1)]!;
    const p1 = pts[i]!;
    const p2 = pts[i + 1]!;
    const p3 = pts[Math.min(pts.length - 1, i + 2)]!;
    const h = p2[0] - p1[0];
    const t = (z - p1[0]) / h;
    const slope = (a: V2, b: V2, c: V2): number => {
      if (a === b) return (c[1] - b[1]) / (c[0] - b[0]);
      if (b === c) return (b[1] - a[1]) / (b[0] - a[0]);
      const m1 = (b[1] - a[1]) / (b[0] - a[0]);
      const m2 = (c[1] - b[1]) / (c[0] - b[0]);
      return 0.5 * (m1 + m2);
    };
    const m1 = slope(p0, p1, p2) * h;
    const m2 = slope(p1, p2, p3) * h;
    const t2 = t * t;
    const t3 = t2 * t;
    return (
      (2 * t3 - 3 * t2 + 1) * p1[1] +
      (t3 - 2 * t2 + t) * m1 +
      (-2 * t3 + 3 * t2) * p2[1] +
      (t3 - t2) * m2
    );
  };

  const raw: V2[] = [];
  for (let k = 0; k < samplesPerArch; ++k) {
    const share = k / samplesPerArch;
    const z = z1 + (z0 - z1) * share;
    raw.push([z, evalArch(arches.upper, z)]);
  }
  for (let k = 0; k < samplesPerArch; ++k) {
    const share = k / samplesPerArch;
    const z = z0 + (z1 - z0) * share;
    raw.push([z, evalArch(arches.lower, z)]);
  }

  const n = raw.length;
  const fil = arches.tipFilletMm;
  let pts: V2[] = raw;
  for (let pass = 0; pass < 4; ++pass) {
    pts = pts.map((p, idx): V2 => {
      const dTip = Math.min(Math.abs(p[0] - z0), Math.abs(p[0] - z1));
      if (dTip >= fil) return p;
      const w = (1 - dTip / fil) ** 2 * 0.25;
      const prev = pts[(idx - 1 + n) % n]!;
      const next = pts[(idx + 1) % n]!;
      return [
        p[0] * (1 - 2 * w) + (prev[0] + next[0]) * w,
        p[1] * (1 - 2 * w) + (prev[1] + next[1]) * w,
      ];
    });
  }
  return pts;
}

function around(read: (angle: number, column: number) => number): number[] {
  return Array.from({ length: COLUMNS }, (_, k) =>
    read((2 * Math.PI * k) / COLUMNS, k),
  );
}

function project(
  surface: IAutoMovieSolidSurface,
  frontal: IAutoMovieHumanSegmentFrame,
  target: V2,
  seed: number,
): { chart: V2; point: V3 } {
  let station = seed;
  let phase = 0.31;
  for (let iteration = 0; iteration < 14; ++iteration) {
    const jet = surface.jet(station, phase);
    const [, y, z] = Frame.toLocal(frontal, jet.p);
    const dy = y - target[0];
    const dz = z - target[1];
    if (Math.hypot(dy, dz) < 1e-7)
      return { chart: [station, phase], point: jet.p };
    const [, uy, uz] = Frame.toLocalDirection(frontal, jet.u);
    const [, vy, vz] = Frame.toLocalDirection(frontal, jet.v);
    const determinant = uy * vz - uz * vy;
    if (!(determinant > 0)) break;
    station -= (dy * vz - dz * vy) / determinant;
    phase -= (uy * dz - uz * dy) / determinant;
  }
  throw new Error("F1's measured lid outline did not project onto the head");
}

function radial(
  loop: readonly V2[],
  direction: V2,
): { radius: number; from: number; share: number } {
  const cross = (a: V2, b: V2): number => a[0] * b[1] - a[1] * b[0];
  let hit: ReturnType<typeof radial> | null = null;
  for (const [i, a] of loop.entries()) {
    const b = loop[(i + 1) % loop.length]!;
    const edge: V2 = [b[0] - a[0], b[1] - a[1]];
    const divisor = cross(direction, edge);
    if (Math.abs(divisor) < 1e-10) continue;
    const radius = cross(a, edge) / divisor;
    const share = cross(a, direction) / divisor;
    if (!(radius > 0 && share >= 0 && share < 1)) continue;
    if (hit !== null)
      throw new Error("F1's lid outline is not radial about its guide");
    hit = { radius, from: i, share };
  }
  if (hit === null) throw new Error("F1's lid outline misses its guide ray");
  return hit;
}
