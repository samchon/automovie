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

import { AutoMovieHumanHeadMath as HeadMath } from "../AutoMovieHumanHeadMath";
import { AutoMovieHumanSegmentFrame as Frame } from "../AutoMovieHumanSegmentFrame";

const COLUMNS = 96;
const RIM_SAMPLES = 64;
const F1_CANTHAL_SPAN_MM = 33.00157785415647;
// Extend the measured free margin to the skin-side edge of each resting lid.
// The offsets peak at mid-lid and vanish with two derivatives at the canthi.
const LID_HEIGHT_MM = { upper: 0.77, lower: -0.29 };
// ESTIMATE. The measured outline is the lids' skin-side edge. The lower lid's
// margin is a shelf, so its posterior edge on the globe stands above that
// edge; the upper lid's turn onto the globe already reaches F1's posterior
// edge. Same mid-lid peak as the skin-side offsets.
const RAIL_HEIGHT_MM = { upper: 0, lower: 1 };
// Depth step of the search for the measured rim along each pocket column, mm.
const RAIL_SCAN_MM = 0.2;
// ESTIMATE. Where F1's canthi pass the globe's silhouette, the rail stays
// this far inside the pocket's widest ring, blended over the given width.
const CANTHAL_HOLD_MM = 0.6;
const CANTHAL_BLEND_MM = 3;

/* F1's measured fissure, projected in the head's frontal plane about the
 * globe. Each harmonic holds the cosine and sine terms of height and span
 * in millimetres. The fitted samples differ from the source curve by at
 * most 0.03 mm. */
const RIM_CENTRE: V2 = [-2.7631551660156, 1.5585338823318];
const RIM_HARMONICS: readonly [
  heightCosine: number,
  heightSine: number,
  spanCosine: number,
  spanSine: number,
][] = [
  [2.5862, 5.90645, 16.59048, -0.76581],
  [-0.55844, -0.13773, -0.8651, 0.02556],
  [0.62023, -0.6444, -0.11529, 0.05321],
  [0.05485, 0.06887, -0.01021, -0.01282],
  [-0.11492, -0.00168, 0.02147, -0.00915],
  [0.00603, 0.00004, -0.00118, -0.00008],
];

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
    const outline: V2[] = [];
    const located = Array.from({ length: RIM_SAMPLES }, (_, i) => {
      const angle = (2 * Math.PI * i) / RIM_SAMPLES;
      const target: V2 = [...RIM_CENTRE];
      for (const [j, [yc, ys, zc, zs]] of RIM_HARMONICS.entries()) {
        const c = Math.cos((j + 1) * angle);
        const s = Math.sin((j + 1) * angle);
        target[0] += yc * c + ys * s;
        target[1] += zc * c + zs * s;
      }
      const sine = Math.sin(angle);
      const lift =
        (sine > 0 ? RAIL_HEIGHT_MM.upper : RAIL_HEIGHT_MM.lower) *
        Math.abs(sine) ** 3;
      outline.push([
        (target[0] + lift - RIM_CENTRE[0]) * scale,
        (target[1] - RIM_CENTRE[1]) * scale,
      ]);
      const measured = project(
        surface,
        frontal,
        [target[0] * scale, target[1] * scale],
        seed,
      );
      const height =
        (sine > 0 ? LID_HEIGHT_MM.upper : LID_HEIGHT_MM.lower) *
        Math.abs(sine) ** 3;
      const rim =
        height === 0
          ? measured.chart
          : project(
              surface,
              frontal,
              [(target[0] + height) * scale, target[1] * scale],
              measured.chart[0],
            ).chart;
      return { measured, rim };
    });
    // The measured outline fixes the chart and rail angles for both margins.
    const stations = located.map(({ measured }) => measured.chart[0]);
    const phases = located.map(({ measured }) => measured.chart[1]);
    const lo: V2 = [Math.min(...stations), Math.min(...phases)];
    const hi: V2 = [Math.max(...stations), Math.max(...phases)];
    const centre: V2 = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2];
    const semi: V2 = [(hi[0] - lo[0]) / 2, (hi[1] - lo[1]) / 2];
    const ellipse: V2[] = located.map(({ rim: [s, t] }) => [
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
      const wall = AutoMovieEngineViewLoft.create(pocket).surface;
      if (wall === null) throw new Error("F1's eye pocket does not loft");
      // The final source station is the closing pole. The rail is measured
      // into the part from the last regular station.
      const end = pocket.stations.at(-2)!;
      const first = pocket.stations[1]!;
      const origin: V3 = [eye.origin[0], eye.origin[1], side * eye.origin[2]];
      // The pocket's point read radially about the rim's centre in the head's
      // frontal plane: its reach and the measured rim's radius that way.
      const read = (station: number, phase: number): V2 => {
        const d = Frame.sub(wall.jet(station, phase).p as V3, origin);
        const y = Frame.dot(d, head.axes[1]) - middle[0];
        const z = side * Frame.dot(d, head.axes[2]) - middle[1];
        const reach = Math.hypot(y, z);
        return [reach, radial(outline, [y / reach, z / reach]).radius];
      };
      const rails = around((_, column) => {
        const phase = (2 * Math.PI * column) / COLUMNS;
        const scan: number[] = [];
        for (let s = end - RAIL_SCAN_MM / 10; s > first; s -= RAIL_SCAN_MM)
          scan.push(s);
        const widest = Math.max(...scan.map((s) => read(s, phase)[0]));
        // Past the globe's silhouette, at the canthi, the rim is held inside
        // the pocket's widest ring and the band carries the corner.
        const excess = (station: number): number => {
          const [reach, rim] = read(station, phase);
          return (
            reach +
            HeadMath.softMax(-rim, CANTHAL_HOLD_MM - widest, CANTHAL_BLEND_MM)
          );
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
        count: COLUMNS,
        rows: 18,
      };
      root = port;
    }
    return root;
  }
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
