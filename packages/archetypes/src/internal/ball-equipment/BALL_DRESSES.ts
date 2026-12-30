import type { AutoMovieArchetypeBall } from "../../models/sport/equipment/AutoMovieArchetypeBall";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { piecedForm } from "../detail-forms/piecedForm";
import { ribbedForm } from "../detail-forms/ribbedForm";
import { turnedForm } from "../detail-forms/turnedForm";
import { halvedBall } from "./halvedBall";

const WHOLE = [1, 1, 1] as const;

const SMOOTH: IDetailForm.Dress = halvedBall([
  [0, 0],
  [0.1305, 0.0086],
  [0.2588, 0.0341],
  [0.3827, 0.0761],
  [0.5, 0.134],
  [0.6088, 0.2066],
  [0.7071, 0.2929],
  [0.7934, 0.3912],
  [0.866, 0.5],
  [0.9239, 0.6173],
  [0.9659, 0.7412],
  [0.9914, 0.8695],
  [1, 1],
]);

/** Six rows of stitches along the seam that joins the two halves of a cricket ball. */
const CRICKET: IDetailForm.Dress = halvedBall([
  [0, 0],
  [0.1305, 0.0086],
  [0.2588, 0.0341],
  [0.3827, 0.0761],
  [0.5, 0.134],
  [0.6088, 0.2066],
  [0.7071, 0.2929],
  [0.7934, 0.3912],
  [0.866, 0.5],
  [0.9239, 0.6173],
  [0.961, 0.7236],
  [0.983, 0.749],
  [0.984, 0.8005],
  [1.0036, 0.8484],
  [0.999, 0.8998],
  [1.0137, 0.9493],
  [1.004, 1],
]);

/** The stations of a ball seen from its pole: a share of the length and the radius there. */
const SPHERE: readonly (readonly [at: number, radius: number])[] = [
  [0, 0.06],
  [0.0043, 0.1305],
  [0.017, 0.2588],
  [0.038, 0.3827],
  [0.067, 0.5],
  [0.1033, 0.6088],
  [0.1465, 0.7071],
];
const TOWARD_MIDDLE: typeof SPHERE = [
  [0.25, 0.866],
  [0.3087, 0.9239],
  [0.3706, 0.9659],
  [0.4348, 0.9914],
];

/** How deep a channel or a seam is, a share of the radius. */
type Length = IDetailForm.Length<never>;
const FLOOR = 0.982;

/** Stations of a ball whose channels round the axis stand open where the body is as low as its floor. */
const channelled = (
  lower: readonly (readonly [at: number, radius: number, sunk?: true])[],
): readonly (readonly [at: Length, body: Length, rib: Length])[] =>
  [...lower, ...[...lower].reverse().map(([at, radius, sunk]) => [difference<never>(1, at), radius, sunk] as const)]
    .map(([at, radius, sunk]) => {
      const floor = scaled<never>(FLOOR, radius);
      return [at, floor, sunk ? floor : radius] as const;
    });

/** A panel between two channels that run from pole to pole. */
const GORE: readonly (readonly [turn: number, rib: number])[] = [
  [0, 0], [0.004, 0], [0.012, 1],
  ...[0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9, 0.95]
    .map((turn) => [turn, 1] as const),
  [0.988, 1], [0.996, 0],
];

/** Eight panels: a channel through both poles, one round the middle and one on either side of it. */
const CHANNELS: IDetailForm.Dress = ribbedForm(
  2,
  GORE,
  channelled([
    ...SPHERE,
    [0.1853, 0.7776],
    [0.1987, 0.7898, true],
    [0.2035, 0.797, true],
    [0.2059, 0.8092],
    ...TOWARD_MIDDLE,
    [0.487, 0.9997],
    [0.496, 1, true],
  ]),
);

/** Four panels that meet at both ends of an oval ball, which lies along X. */
const GORES: IDetailForm.Dress = ribbedForm(
  4,
  GORE,
  channelled([...SPHERE, [0.1956, 0.7934], ...TOWARD_MIDDLE, [0.4999, 1]]),
  "x",
);

/**
 * A leather panel stitched to its neighbours: straight sides that lean toward the middle of
 * the ball, and a round face. It lies at the ball's top.
 *
 * @param sides Its corners.
 * @param pitch One side from corner to corner: turns, and how far each point stands from the
 *   middle of the side, 0, to the corner, 1.
 * @param stations Shares of the panel's height with the reach to the side and to the corner.
 */
const panel = (
  sides: number,
  pitch: readonly (readonly [turn: number, rib: number])[],
  stations: readonly (readonly [at: number, side: number, corner: number])[],
): IDetailForm.IPiece => ({
  dress: ribbedForm(sides, pitch, stations),
  size: [1, 0.07, 1],
  at: [0, 0.465, 0],
});

/** A piece carried round the middle of the ball. */
const tilted = (
  piece: IDetailForm.IPiece,
  turn: IDetailForm.IPiece["turn"],
): IDetailForm.IPiece =>
  ({ dress: piecedForm(piece), size: WHOLE, turn });

const PENTAGON: IDetailForm.IPiece = panel(
  5,
  [
    [0, 1],
    [0.125, 0.52],
    [0.25, 0.22],
    [0.375, 0.05],
    [0.5, 0],
    [0.625, 0.05],
    [0.75, 0.22],
    [0.875, 0.52],
  ],
  [
    [0, 0.2436, 0.308],
    [0.566, 0.2661, 0.3364],
    [0.643, 0.2691, 0.306],
    [0.719, 0.2721, 0.2721],
    [0.814, 0.2265, 0.2265],
    [0.907, 0.1607, 0.1607],
    [0.975, 0.0836, 0.0836],
    [1, 0.02, 0.02],
  ],
);
const HEXAGON: IDetailForm.IPiece = panel(
  6,
  [
    [0, 1],
    [0.125, 0.53],
    [0.25, 0.23],
    [0.375, 0.06],
    [0.5, 0],
    [0.625, 0.06],
    [0.75, 0.23],
    [0.875, 0.53],
  ],
  [
    [0, 0.3144, 0.3718],
    [0.392, 0.3345, 0.3955],
    [0.471, 0.3385, 0.37],
    [0.55, 0.3425, 0.3425],
    [0.668, 0.3014, 0.3014],
    [0.786, 0.2431, 0.2431],
    [0.893, 0.1726, 0.1726],
    [0.964, 0.0999, 0.0999],
    [1, 0.02, 0.02],
  ],
);

/** Half of the 32 panels, about a pentagon at the pole. */
const HALF: IDetailForm.Dress = piecedForm(
  PENTAGON,
  { ...tilted(PENTAGON, { x: 63.43, y: 180 }), round: [5] },
  { ...tilted(HEXAGON, { x: 37.38, y: 30 }), round: [5, 0.5] },
  { ...tilted(HEXAGON, { x: 79.19, y: 30 }), round: [5, 0.5] },
);

/** The bladder and lining that show at the bottom of a seam. */
const LINING: IDetailForm.IPiece = {
  dress: SMOOTH,
  size: [0.978, 0.978, 0.978],
};

/** 12 pentagons and 20 hexagons. Half a turn about X lays the lower half against the upper one. */
const PANELS: IDetailForm.Dress = piecedForm(
  LINING,
  { dress: HALF, size: WHOLE },
  { dress: HALF, size: WHOLE, turn: { x: 180 } },
);

/** A strip of a ball's face from its outline at each height, along Z and along X. */
const strip = (
  stations: readonly (readonly [at: number, outline: readonly (readonly [z: Length, x: Length])[]])[],
): IDetailForm.Dress => ({
  type: "finish",
  bodies: [
    {
      form: {
        type: "drawn",
        axis: "y",
        stations: stations.map(([at, points]) => ({
          at,
          section: { type: "polygon", points },
        })),
      },
    },
  ],
});

/** One quarter of the outline of the middle strip, stated once for its four corners. */
const middle = (
  end: number, shoulder: number, corner: number, wide: number, side: number = wide,
): readonly (readonly [z: Length, x: Length])[] => [
  [end, 0],
  [shoulder, scaled<never>(0.5, wide)],
  [corner, wide],
  [0, side],
  [scaled<never>(-1, corner), wide],
  [scaled<never>(-1, shoulder), scaled<never>(0.5, wide)],
  [scaled<never>(-1, end), 0],
  [scaled<never>(-1, shoulder), scaled<never>(-0.5, wide)],
  [scaled<never>(-1, corner), scaled<never>(-1, wide)],
  [0, scaled<never>(-1, side)],
  [corner, scaled<never>(-1, wide)],
  [shoulder, scaled<never>(-0.5, wide)],
];

/** An outer strip: its inner side, the round of its end and its outer side. */
const outer = (
  inner: readonly [z: number, x: number], round: readonly [z: number, x: number],
  edge: readonly [z: number, x: number], side: number = edge[1],
): readonly (readonly [z: Length, x: Length])[] => [
  inner,
  round,
  edge,
  [0, side],
  [scaled<never>(-1, edge[0]), edge[1]],
  [scaled<never>(-1, round[0]), round[1]],
  [scaled<never>(-1, inner[0]), inner[1]],
  [0, inner[1]],
];

/** Three strips over a sixth of the ball. The outer one is stated for both sides. */
const FACE: IDetailForm.Dress = piecedForm(
  {
    dress: strip([
      [0, middle(0.488, 0.488, 0.488, 0.126)],
      [0.3896, middle(0.683, 0.683, 0.683, 0.178)],
      [0.4142, middle(0.7, 0.692, 0.673, 0.182)],
      [0.56, middle(0.6258, 0.617, 0.589, 0.201)],
      [0.72, middle(0.5103, 0.497, 0.456, 0.222)],
      [0.86, middle(0.3676, 0.346, 0.277, 0.241)],
      [0.9318, middle(0.2588, 0.2286, 0.129, 0.2243, 0.25)],
      [0.97, middle(0.1726, 0.1495, 0.0863, 0.1495, 0.1726)],
      [1, middle(0.02, 0.0173, 0.01, 0.0173, 0.02)],
    ]),
    size: [1, 0.25, 1],
    at: [0, 0.375, 0],
  },
  {
    dress: strip([
      [0, outer([0.388, 0.119], [0.388, 0.25], [0.388, 0.388])],
      [0.3142, outer([0.5654, 0.167], [0.5654, 0.366], [0.5654, 0.5654])],
      [0.4251, outer([0.628, 0.1835], [0.628, 0.4252], [0.4252, 0.628])],
      [0.5222, outer([0.683, 0.198], [0.5086, 0.5086], [0.2, 0.683])],
      [0.544, outer([0.678, 0.2015], [0.5, 0.5], [0.183, 0.683], 0.695)],
      [
        0.6731,
        outer([0.5857, 0.221], [0.4425, 0.4425], [0.162, 0.6045], 0.6258),
      ],
      [0.8148, outer([0.449, 0.2425], [0.263, 0.437], [0.132, 0.4929], 0.5103)],
      [
        0.9388,
        outer([0.259, 0.261], [0.1472, 0.3369], [0.0753, 0.3598], 0.3676),
      ],
      [1, outer([0.0545, 0.2586], [0.027, 0.2627], [0.0136, 0.2638], 0.2641)],
    ]),
    size: [1, 0.28225, 1],
    at: [0, 0.341125, 0],
    round: [2],
  },
);

/** Two faces that look away from each other, their strips the same way. */
const FACES: IDetailForm.Dress = piecedForm(
  { dress: FACE, size: WHOLE },
  { dress: FACE, size: WHOLE, turn: { z: 180 } },
);

/** 18 strips, those of each face across the strips of the faces beside it. */
const STRIPS: IDetailForm.Dress = piecedForm(
  LINING,
  { dress: FACES, size: WHOLE },
  { dress: FACES, size: WHOLE, turn: { x: -90, z: -90 } },
  { dress: FACES, size: WHOLE, turn: { x: 90, y: 90 } },
);

/** A quarter of the closed seam along which two pieces of the same shape cover a ball. */
const SEAM: readonly (readonly [x: number, y: number, z: number])[] = [
  [1, 0, 0],
  [0.9012, 0.0173, 0.433],
  [0.6495, 0.125, 0.75],
  [0.3536, 0.3536, 0.866],
  [0.125, 0.6495, 0.75],
  [0.0173, 0.9012, 0.433],
  [0, 1, 0],
];

/** What stands along that seam, a section seen from outside for each station. */
const seamed = (
  stations: readonly (readonly [at: Length, section: readonly (readonly [across: number, up: Length])[]])[],
): IDetailForm.Dress => ({
  type: "finish",
  unit: "x",
  bodies: [{ form: {
    type: "swept",
    // The first axis of the sections lies along the ball and the second looks into it.
    spine: {
      type: "line", points: SEAM, first: "y",
      smooth: { start: { x: 0, y: 0, z: 1 }, end: { x: 0, y: 0, z: -1 } },
    },
    stations: stations.map(([at, section]) => ({
      at, section: { type: "polygon", points: section.map(([along, up]) => [along, scaled<never>(-1, up)] as const) },
    })),
  } }],
});

/** A ball in two pieces whose seam closes over four equal quarters, away from its top and bottom. */
const twoPieces = (seam: IDetailForm.Dress): IDetailForm.Dress => piecedForm(
  { dress: SMOOTH, size: WHOLE },
  {
    dress: piecedForm(...([{}, { y: 180 }, { z: 180 }, { x: 180 }] as const).map((
      turn,
    ): IDetailForm.IPiece =>
      ({ dress: seam, size: WHOLE, turn }))),
    size: WHOLE,
    turn: { x: 90 },
  },
);

/** The cut edges of the felt, which swell on either side of the rubber between them. */
const FELT_EDGES: readonly (readonly [across: number, up: number])[] = [
  [0.09, -0.03],
  [-0.09, -0.03],
  [-0.075, 0.006],
  [-0.05, 0.014],
  [-0.028, 0.002],
  [0.028, 0.002],
  [0.05, 0.014],
  [0.075, 0.006],
];
const FELTED: IDetailForm.Dress = twoPieces(
  seamed([
    [0, FELT_EDGES],
    [1, FELT_EDGES],
  ]),
);

/** A red thread over the seam and the cover sunk between two threads. */
const thread = (
  up: number,
): readonly (readonly [across: number, up: Length])[] => [
  [0.12, -0.03],
  [-0.12, -0.03],
  [-0.11, scaled<never>(0.2, up)],
  [-0.07, up],
  [-0.02, scaled<never>(0.5, up)],
  [0.02, scaled<never>(0.5, up)],
  [0.07, up],
  [0.11, scaled<never>(0.2, up)],
];

/** Raised stitches along the whole seam, a quarter of them on each quarter of it. */
const stitched = (stitches: number): IDetailForm.Dress => twoPieces(
  seamed(
    Array.from(
      { length: 2 * stitches + 1 },
      (_, half) => [quotient<never>(half, scaled<never>(2, stitches)), thread(half % 2 ? 0.026 : 0.01)] as const,
    ),
  ),
);

/** An oval ball at rest on the middle of a panel, its seams halfway up on either side. */
const resting = (...pieces: readonly IDetailForm.IPiece[]): IDetailForm.Dress =>
  piecedForm({
    dress: piecedForm({ dress: GORES, size: WHOLE }, ...pieces),
    size: WHOLE,
    turn: { x: 45 },
  });

/** Laces over one of the four seams. */
const LACES: readonly IDetailForm.IPiece[] = Array.from(
  { length: 8 },
  (_, lace) => ({
    dress: turnedForm([
      [0.7, 0],
      [1, 0.2],
      [1, 0.8],
      [0.7, 1],
    ]),
    size: [0.016, 0.03, 0.18],
    at: [scaled<never>(0.021, difference<never>(lace, 3.5)), 0.496, 0],
  }),
);

/** A vulcanized disc: broken edges and a knurled side that tape holds on to. */
const PUCK: IDetailForm.Dress = ribbedForm(
  90,
  [
    [0, 0],
    [0.5, 1],
  ],
  [
    [0, 0.955, 0.955],
    [0.06, 0.985, 0.985],
    [0.14, 0.985, 1],
    [0.86, 0.985, 1],
    [0.94, 0.985, 0.985],
    [1, 0.955, 0.955],
  ],
);

/**
 * The visible build of each ball that shows one. A ball of the others is one smooth surface;
 * the dimples of a golf ball and the finger holes of a bowling ball are cut into it.
 */
export const BALL_DRESSES: Readonly<
  Partial<Record<AutoMovieArchetypeBall.Kind | "waterPolo", readonly IDetailForm.Row[]>>
> = {
  // A fictional cover with 384 shallow cups. Depth is a share of the radius.
  golf: [[/^ball$/, {
    type: "finish",
    bodies: [{ form: {
      type: "recessed", divisions: 8,
      profile: [[0.94, 0], [0.72, 0.003], [0.4, 0.006], [0, 0.007]],
    } }],
  }]],
  // Two neighbouring finger sockets with a thumb socket across the palm.
  // The lip, taper and grip spacing are design choices.
  bowling: [[/^ball$/, {
    type: "finish",
    bodies: [{ form: {
      type: "recessed", divisions: 6,
      places: [
        { face: "z", column: 2, row: 4 },
        { face: "z", column: 3, row: 4 },
        { face: "z", column: 3, row: 1 },
      ],
      profile: [[0.94, 0], [0.88, 0.008], [0.86, 0.02], [0.84, 0.43], [0.72, 0.45], [0, 0.45]],
    } }],
  }]],
  football: [[/^ball$/, PANELS]],
  futsal: [[/^ball$/, PANELS]],
  handball: [[/^ball$/, PANELS]],
  basketball: [[/^ball$/, CHANNELS]],
  waterPolo: [[/^ball$/, CHANNELS]],
  volleyball: [[/^ball$/, STRIPS]],
  tennis: [[/^ball$/, FELTED]],
  padel: [[/^ball$/, FELTED]],
  baseball: [[/^ball$/, stitched(27)]],
  softball: [[/^ball$/, stitched(22)]],
  cricket: [[/^ball$/, CRICKET]],
  rugby: [[/^ball$/, resting()]],
  americanFootball: [[/^ball$/, resting(...LACES)]],
  puck: [[/^ball$/, PUCK]],
};
