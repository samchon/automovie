import {
  AutoMovieEngineEnvelope,
  AutoMovieEngineViewLoft,
} from "@automovie/engine";
import type {
  AutoMovieVector2Tuple as V2,
  AutoMovieVector3Tuple as V3,
  IAutoMovieConstructionBandProfile,
  IAutoMovieConstructionNode,
  IAutoMovieConstructionPort,
  IAutoMovieHumanF1,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieSolidSurface,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { AutoMovieHumanSegmentFrame as Frame } from "../AutoMovieHumanSegmentFrame";

const COLUMNS = 96;
const RIM_SAMPLES = 64;
// The depth fitted to F1's pocket leaves the retained rail inside the lid
// and room for the seated globe through the transition.
const RAIL_SETBACK_MM = 3.35;
// Turn the pocket rail toward F1's shallow medial corner.
const MEDIAL_RAIL = {
  angle: 4.52,
  reach: 0.92,
  falloff: 0.55,
  advanceMm: 0.75,
};
const F1_CANTHAL_SPAN_MM = 33.00157785415647;
// ESTIMATE. Raise the lower arc where the exposed globe extends below F1's
// resting margin. The two canthi lie outside this angular span.
const LOWER_MARGIN = { start: 3.55, end: 6.11, riseMm: 1.06 };
// Fit the skin-side upper margin in sagittal sections. The lateral side rises
// and the medial side descends, with the adjustment fading toward the canthi.
const UPPER_MARGIN = {
  start: 0.1,
  startFalloff: 0.23,
  end: 3.03,
  endFalloff: 0.37,
  heightMm: -0.26156,
  harmonics: [
    [2.91094, -0.01195],
    [-0.76311, -1.71712],
    [-0.75199, 0.73894],
  ] as const,
};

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

  /** Attach both eyelid bands to the same reflected frontal outline. */
  export function attach(
    placed: IAutoMovieHumanF1.IAssembly,
    eye: IAutoMovieHumanSegmentFrame,
    host: IAutoMovieConstructionNode,
    trunk: IAutoMovieViewPart,
    pockets: readonly [IAutoMovieViewPart, IAutoMovieViewPart],
  ): IAutoMovieConstructionNode {
    const head = placed.frames.get("head");
    const surface = AutoMovieEngineViewLoft.create(trunk).surface;
    if (head === undefined || surface === null)
      throw new Error("F1's eyelid port needs its head frame and lofted trunk");
    const frontal: IAutoMovieHumanSegmentFrame = {
      origin: eye.origin,
      axes: head.axes,
    };
    const inner = placed.point("endocanthion");
    const outer = placed.point("exocanthion");
    const span = Frame.dot(Frame.sub(outer, inner), head.axes[2]);
    const scale = span / F1_CANTHAL_SPAN_MM;
    const seed = placed.station(trunk.name, 812);
    const lowerMarginWidth = LOWER_MARGIN.end - LOWER_MARGIN.start;
    const smooth = AutoMovieEngineEnvelope.prepareSmoother();
    const located = Array.from({ length: RIM_SAMPLES }, (_, i) => {
      const angle = (2 * Math.PI * i) / RIM_SAMPLES;
      const target: V2 = [...RIM_CENTRE];
      let upperHeight = UPPER_MARGIN.heightMm;
      for (const [j, [yc, ys, zc, zs]] of RIM_HARMONICS.entries()) {
        const c = Math.cos((j + 1) * angle);
        const s = Math.sin((j + 1) * angle);
        target[0] += yc * c + ys * s;
        target[1] += zc * c + zs * s;
        const upper = UPPER_MARGIN.harmonics[j];
        if (upper !== undefined) upperHeight += upper[0] * c + upper[1] * s;
      }
      const measured = project(
        surface,
        frontal,
        [target[0] * scale, target[1] * scale],
        seed,
      );
      const lowerShare = Math.min(
        1,
        Math.max(0, (angle - LOWER_MARGIN.start) / lowerMarginWidth),
      );
      const height =
        LOWER_MARGIN.riseMm * (4 * lowerShare * (1 - lowerShare)) ** 3 +
        upperHeight *
          smooth((angle - UPPER_MARGIN.start) / UPPER_MARGIN.startFalloff) *
          smooth((UPPER_MARGIN.end - angle) / UPPER_MARGIN.endFalloff);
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
    const shape = around((angle) =>
      radial(ellipse, [Math.cos(angle), Math.sin(angle)]).radius,
    );

    // The lid depth is read on the actual head wall. The two corners use
    // their canthal landmarks, where the band must follow the deeper orbit.
    const local = located.map(({ measured }) =>
      Frame.toLocal(eye, measured.point),
    );
    const section = local.map(([, y, z]): V2 => [y, z]);
    function depth(direction: V2): number {
      const { from, share } = radial(section, direction);
      const a = local[from]![0];
      const b = local[(from + 1) % local.length]![0];
      return a + share * (b - a);
    }
    const lower = depth([-1, 0]);
    const upper = depth([1, 0]);
    const medial = Frame.toLocal(eye, inner)[0];
    const lateral = Frame.toLocal(eye, outer)[0];
    const setback = RAIL_SETBACK_MM * scale;
    const advance = around((angle) =>
      MEDIAL_RAIL.advanceMm *
        scale *
        smooth(
          (MEDIAL_RAIL.reach - Math.abs(angle - MEDIAL_RAIL.angle)) /
            MEDIAL_RAIL.falloff,
        ),
    );
    const bandProfiles = profiles();

    let root = host;
    for (const [index, pocket] of pockets.entries()) {
      const side = index === 0 ? 1 : -1;
      // The final source station is the closing pole. The rail is measured
      // into the part from the last regular station.
      const end = pocket.stations.at(-2)!;
      const rails = around((angle, column) => {
        const c = side * Math.cos(angle);
        const s = Math.sin(angle);
        const station =
          ((lower + upper) * c ** 2 +
            (lateral + medial) * s ** 2 +
            (lower - upper) * c ** 3 +
            (lateral - medial) * s ** 3) / 2;
        return (end - station + setback - advance[column]!) / 1000;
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
        profiles: bandProfiles,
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

/* The upper temporal underside clears the cornea and the lower nasal roll
 * follows the lid to the inner canthus. */
function profiles(): IAutoMovieConstructionBandProfile[] {
  return [
    {
      start: 0.28,
      end: 1.43,
      transition: 0.34,
      knots: [[0.25, 0.00032], [0.5, 0.0009], [0.73, 0.00055]],
    },
    {
      start: 3.59,
      end: 4.01,
      transition: 0.27,
      knots: [[0.24, -0.000136], [0.48, -0.0003264], [0.71, -0.0001836]],
    },
    // Round the medial band after the upper margin turns into the orbital rail.
    {
      start: 4.48,
      end: 4.65,
      transition: 0.34,
      knots: [
        [0.18, -0.0000768],
        [0.37, -0.0003712],
        [0.57, -0.00064],
        [0.75, -0.0004416],
      ],
    },
    // ESTIMATE. The anterior rolls cover about 0.5 mm more of the globe at
    // the middle of each lid, within the measured orbital clearance.
    {
      start: 5.46,
      end: 6.48,
      transition: 0.41,
      knots: [[0.09, -0.00023], [0.24, -0.00085], [0.48, -0.00028]],
    },
    {
      start: 2.59,
      end: 3.62,
      transition: 0.32,
      knots: [[0.09, -0.0002], [0.24, -0.00066], [0.46, -0.00023]],
    },
  ];
}
