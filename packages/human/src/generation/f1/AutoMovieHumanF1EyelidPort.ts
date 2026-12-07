import { AutoMovieEngineViewLoft } from "@automovie/engine";
import type {
  AutoMovieVector2Tuple as V2,
  AutoMovieVector3Tuple as V3,
  IAutoMovieConstructionNode,
  IAutoMovieConstructionPort,
  IAutoMovieHumanF1,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieSolidSurface,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { AutoMovieHumanSegmentFrame as Frame } from "../AutoMovieHumanSegmentFrame";

const COLUMNS = 96;
const RIM_SAMPLES = 128;
const F1_CANTHAL_SPAN_MM = 33.00157785415647;
// Depth step of the search for the measured rim along each pocket column, mm.
const RAIL_SCAN_MM = 0.2;

/* Polar harmonic loop r(t) = mean + sum_k (cos_k cos kt + sin_k sin kt) about
 * RIM_CENTRE in the head's frontal plane (t = 0 points lateral / +span;
 * sin t > 0 is the upper lid). */
interface PolarHarmonics {
  readonly mean: number;
  readonly pairs: readonly [cosine: number, sine: number][];
}

const RIM_CENTRE: V2 = [-2.7631551660156, 1.5585338823318];

/* F1's anterior eyelid margin (HM08 ring 3), measured as the 2.0 mm iso-contour
 * of outer skin offset over the eyeball radially about RIM_CENTRE (resting on
 * the lower lid's anterior crest and the upper lid's anterior margin cliff).
 * 12-harmonic fit over 720 directions: rms 0.06 mm, max 0.33 mm. */
const ANTERIOR_HARMONICS: PolarHarmonics = {
  mean: 8.37644,
  pairs: [
    [-0.06505, 0.62351],
    [2.9667, 0.6105],
    [-0.01079, 0.28759],
    [0.84716, 0.5127],
    [-0.1163, 0.09399],
    [0.26883, 0.29041],
    [-0.09657, 0.02685],
    [0.05478, 0.13272],
    [-0.04571, 0],
    [-0.00501, 0.0549],
    [-0.01703, 0.00814],
    [-0.01484, 0.00823],
  ],
};

/* F1's lid-to-globe posterior contact loop (HM08 ring 1), measured as the
 * 1.3 mm knee iso-contour of outer skin offset over the eyeball radially about
 * RIM_CENTRE. 12-harmonic fit over 720 directions: rms 0.07 mm, max 0.37 mm. */
const MARGIN_HARMONICS: PolarHarmonics = {
  mean: 7.83211,
  pairs: [
    [-0.01158, 0.71769],
    [3.03612, 0.62414],
    [-0.0417, 0.34285],
    [0.88557, 0.52325],
    [-0.09921, 0.14349],
    [0.26863, 0.29735],
    [-0.06968, 0.06034],
    [0.05404, 0.14252],
    [-0.02395, 0.03092],
    [-0.00955, 0.05357],
    [-0.00692, 0.03155],
    [-0.0207, 0.00487],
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
   * runs from the skin-side edge of each lid on the head to F1's measured rim
   * on the pocket, where the lid rests on the globe.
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
    const located: V2[] = Array.from({ length: RIM_SAMPLES }, (_, i) => {
      const angle = (2 * Math.PI * i) / RIM_SAMPLES;
      const radius = polarRadius(ANTERIOR_HARMONICS, angle);
      const target: V2 = [
        (RIM_CENTRE[0] + radius * Math.sin(angle)) * scale,
        (RIM_CENTRE[1] + radius * Math.cos(angle)) * scale,
      ];
      return project(surface, frontal, target, seed).chart;
    });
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

    let root = host;
    for (const [index, pocket] of pockets.entries()) {
      const side = index === 0 ? 1 : -1;
      const lofted = AutoMovieEngineViewLoft.create(pocket);
      const wall = lofted.surface;
      const chain = lofted.chain;
      if (wall === null || chain === null)
        throw new Error("F1's eye pocket does not loft");
      // The engine measures top-end port rails inward from the lofted chain's
      // last layer, which includes the cap rings added inside the pole span.
      const end = chain.layers.at(-1)!.y;
      const first = chain.layers[0]!.y;
      const origin: V3 = [eye.origin[0], eye.origin[1], side * eye.origin[2]];
      // The pocket's point read radially about the rim's centre in the head's
      // frontal plane: its reach and F1's measured lid contact radius that way.
      const read = (station: number, phase: number): V2 => {
        const d = Frame.sub(wall.jet(station, phase).p as V3, origin);
        const y = Frame.dot(d, head.axes[1]) - middle[0];
        const z = side * Frame.dot(d, head.axes[2]) - middle[1];
        return [
          Math.hypot(y, z),
          polarRadius(MARGIN_HARMONICS, Math.atan2(y, z)) * scale,
        ];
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
        rows: 18,
      };
      root = port;
    }
    return root;
  }
}

function polarRadius(loop: PolarHarmonics, angle: number): number {
  let radius = loop.mean;
  for (const [index, [cosine, sine]] of loop.pairs.entries()) {
    const k = index + 1;
    radius += cosine * Math.cos(k * angle) + sine * Math.sin(k * angle);
  }
  return radius;
}

function around(read: (angle: number, column: number) => number): number[] {
  return Array.from({ length: COLUMNS }, (_, k) =>
    read((2 * Math.PI * k) / COLUMNS, k),
  );
}

/* Inverse frontal projection on the head's forward-facing chart. The
 * two projected partials solve for station and phase together. */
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

/* Both charts enclose their origin. Read the single outward crossing of
 * the sampled curve with a half-open segment at each vertex. */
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
