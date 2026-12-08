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
const RIM_CENTRE: V2 = [-2.2, 1.5];

interface EyelidArches {
  readonly upper: readonly V2[];
  readonly lower: readonly V2[];
  readonly tipFilletMm: number;
}

/*
 * F1 +Z palpebral-fissure host loop (`trunk`) in head frontal coordinates
 * relative to `eye.origin` ([dZ, dY] mm; dZ > 0 lateral, dY > 0 up).
 * - Smooth almond medial canthus seated cleanly into F1's caruncle recess
 *   (`z = 20.58 mm, dY = -4.15 mm`), retaining F1's rolled upper tarsal margin
 *   and bright lower tarsal shelf with full globe clearance around all 160 columns.
 */
const HOST_ARCHES: EyelidArches = {
  tipFilletMm: 0.70,
  upper: [
    [-10.95, -4.15], // z = 20.58 smooth almond medial canthus into caruncle recess
    [-10.60, -3.05], // z = 20.93 gentle medial curve (no elbow or vertical drop!)
    [-10.13, -1.90], // z = 21.40
    [-9.53, -1.05],  // z = 22.00
    [-8.53, -0.25],  // z = 23.00
    [-7.03, 0.80],   // z = 24.50
    [-5.03, 1.95],   // z = 26.50
    [-2.53, 2.80],   // z = 29.00
    [-0.03, 3.18],   // z = 31.50
    [2.97, 3.18],    // z = 34.50
    [5.97, 2.95],    // z = 37.50
    [8.97, 2.65],    // z = 40.50
    [11.47, 2.00],   // z = 43.00
    [12.97, 1.25],   // z = 44.50
    [13.97, 0.15],   // z = 45.50
    [14.27, -0.75],  // z = 45.80 lateral canthus tip
  ],
  lower: [
    [-10.95, -4.15], // z = 20.58 smooth almond medial canthus
    [-10.55, -4.95], // z = 20.98
    [-10.13, -5.50], // z = 21.40
    [-9.53, -5.95],  // z = 22.00
    [-8.53, -6.28],  // z = 23.00
    [-7.03, -6.65],  // z = 24.50
    [-5.03, -7.05],  // z = 26.50
    [-2.53, -7.42],  // z = 29.00
    [-0.03, -7.60],  // z = 31.50
    [2.97, -7.42],   // z = 34.50
    [5.97, -6.88],   // z = 37.50
    [8.97, -5.85],   // z = 40.50
    [11.47, -4.35],  // z = 43.00
    [12.97, -3.00],  // z = 44.50
    [13.97, -1.65],  // z = 45.50
    [14.27, -0.75],  // z = 45.80 lateral canthus tip
  ],
};

/*
 * F1 +Z 360-degree conjunctival-fornix rail on `eye.pocket`.
 * Tightly encloses `HOST_ARCHES` in the frontal (dZ, dY) plane so the eyelid
 * band rolls crisply straight back onto the globe without an open dark canyon
 * above the upper lid or an over-deep drop beneath the lower tarsal shelf.
 */
const POCKET_ARCHES: EyelidArches = {
  tipFilletMm: 0.70,
  upper: [
    [-11.45, -4.15], // medial fornix
    [-11.05, -2.75],
    [-10.48, -1.50],
    [-9.75, -0.55],
    [-8.65, 0.25],
    [-7.03, 1.25],
    [-5.03, 2.38],
    [-2.53, 3.22],
    [-0.03, 3.58],
    [2.97, 3.58],
    [5.97, 3.35],
    [8.97, 3.05],
    [11.47, 2.40],
    [13.05, 1.62],
    [14.15, 0.50],
    [14.68, -0.75], // lateral fornix (rYZ = 14.70 < 15.18 mm)
  ],
  lower: [
    [-11.45, -4.15], // medial fornix
    [-11.00, -5.25],
    [-10.48, -5.98],
    [-9.80, -6.48],
    [-8.65, -6.88],
    [-7.03, -7.25],
    [-5.03, -7.65],
    [-2.53, -8.02],
    [-0.03, -8.20],
    [2.97, -8.02],
    [5.97, -7.48],
    [8.97, -6.45],
    [11.47, -4.95],
    [13.10, -3.55],
    [14.18, -2.10],
    [14.68, -0.75], // lateral fornix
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
