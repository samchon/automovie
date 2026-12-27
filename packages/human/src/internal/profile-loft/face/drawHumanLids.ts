import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations as U,
  AutoMovieGeometrySolidVector as V,
  type AutoMovieGeometryLoftAssembly,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { lapHumanSkin } from "../limb/lapHumanSkin";
import { HUMAN_EYE_POCKET_FILM } from "./HUMAN_EYE_POCKET_FILM";
import { HUMAN_LID_FILM as FILM } from "./HUMAN_LID_FILM";
import type { IHumanHead } from "./IHumanHead";
import type { IHumanLidOpening } from "./IHumanLidOpening";
import { faceHumanEyeball } from "./faceHumanEyeball";

/** Sketches along one lid from corner to corner. */
const ALONG: number = 22;
/** Finest cell as a share of palpebral fissure length (0.35 mm at 31.7 mm), bounded for child and large adult eyes. */
const DETAIL_SHARE: number = 0.35 / 31.7;
const DETAIL_BOUNDS: readonly [min: number, max: number] = [0.28, 0.45];

/** Distances of the skin's points from the margin as shares of the lid's breadth. */
const OUTWARD: readonly number[] = [
  0.08, 0.14, 0.2, 0.27, 0.36, 0.47, 0.58, 0.7, 0.8, 0.9, 1,
];
/**
 * The margin stands before the skin round the orbit or behind it. That way fades
 * over this share of the lid's breadth. The lids are one skin with the head's from 0.52 to 0.62, so
 * nothing of it may be left there. It leaves with neither a step nor a bend, or
 * the end would show as the rim of a mask: `(1 - way) ^ 2 (1 + full way)`.
 * ESTIMATE: `full` keeps the 0.41 that one woman's lid has halfway.
 */
const FADES = { up: 0.62, down: 0.62, aside: 0.62, full: 1.28 } as const;
/** Share of the lid's breadth at which the points of a sketch lie closest. A crease that lies elsewhere takes them along. Own: where the crease of one woman lies. */
const CLOSE: number = 0.188;
/**
 * The crease of the upper lid is this wide. The skin over it folds forward by
 * `depth` at `over` past the crease, and by less where the crease goes back less
 * than `full`. Shares of the opening's length. ESTIMATE: read on one woman, who
 * shows 2 to 3 mm of skin below it.
 */
const CREASE: number = 0.0309;
const FOLD = {
  depth: 0.0112,
  over: 0.0364,
  wide: 0.0695,
  full: 0.00347,
} as const;

/** The margin between both edges is this much fuller than a straight line, as a share of the opening's length. ESTIMATE: read on one woman. */
const FULL: number = 0.00905;
/** The front edge of the margin is round: it lies this share of the way from the corner between both to their middle. ESTIMATE: read on one woman. */
const ROUND: number = 0.519;
/**
 * The lids lie on the eyeball: their inner skin runs from the back edge of the
 * margin into it, to this share of its radius. In the middle of a lid it crosses
 * the eyeball's surface squarely. In a corner, which lies beyond the eyeball, it
 * runs towards the line on which the eyeball ends to the eye of a beholder, as the
 * fold of the conjunctiva does. A wall that ran straight in there would leave the
 * round edge of the eyeball bare beside a gap. The lids still fill the room behind
 * that wall as far as `deep`.
 */
const UNDER = { wall: 0.72, deep: 0.68 } as const;
/**
 * The caruncle and the fold beside it fill the inner corner before the eyeball. Between the
 * lids' margins there the opening would otherwise run out in a wedge 4 to 5 mm deep, finer
 * than the cells, which breaks into teeth beside a dark gap. The floor lies `deep` behind the
 * margins up to the share `from` of the opening's length and is gone at `to`, where the
 * eyeball has come up. Both walls run `past` the line between the lids and are `thick`, so
 * that they close. Lengths are shares of the opening's.
 *
 * ESTIMATE: a caruncle and fold of about 4 mm on an opening of 30 mm.
 */
const CARUNCLE = {
  from: 0.06,
  to: 0.2,
  deep: 0.035,
  thick: 0.08,
  past: 0.02,
} as const;

/**
 * Draw both lids of the left eye as one ring round their opening. The skin
 * runs from the margin to the skin of the head and ends under it.
 */
export function drawHumanLids(
  head: Pick<IHumanHead, "front" | "steep">,
  opening: IHumanLidOpening,
): AutoMovieGeometryLoftAssembly.ISketch {
  const length: number = 2 * opening.half[0];
  const detail: number = Math.max(
    DETAIL_BOUNDS[0],
    Math.min(DETAIL_BOUNDS[1], DETAIL_SHARE * length),
  );
  const ends = (lid: "upper" | "lower") => [
    opening.margin(0, lid),
    opening.margin(1, lid),
  ] as const;
  const corners = { lower: ends("lower"), upper: ends("upper") };
  const outside = opening.inner(1, "upper")[0];
  // Keep both lids on the same abscissas. A fixed angular grid otherwise
  // misses the pupil on nearly every head, dropping the measured height
  // between two loft sections. Rescaling the odds fixes both endpoints
  // and moves the same section continuously as the pupil moves.
  const [inner, outer] = corners.upper;
  const pupil: number = -inner[0] / (outer[0] - inner[0]);
  const station = (i: number): number =>
    (1 - AutoMovieGeometryMath.cos(Math.PI * (i + 0.5) / ALONG)) / 2;
  const anchor: number = station(Math.floor(ALONG / 2));
  const shares: readonly number[] = Array.from({ length: ALONG }, (_, i) => {
    const at: number = station(i);
    if (pupil <= 0 || pupil >= 1) return at;
    if (at === anchor) return pupil;
    const medial: number = at * (1 - anchor) * pupil;
    const lateral: number = (1 - at) * anchor * (1 - pupil);
    return medial / (medial + lateral);
  });
  // From the outer corner under the eye to the inner one and back over it.
  const stations: (readonly [share: number, lid: "upper" | "lower"])[] = Array.from(
    { length: 2 * ALONG },
    (_, i) => i < ALONG
      ? [shares[ALONG - 1 - i]!, "lower"]
      : [shares[i - ALONG]!, "upper"],
  );
  // The back edge of a margin is round, as the skin there is. A sharp one is finer than the cells and breaks into teeth in the inner corner.
  return {
    detail,
    rows: stations.map(([share, lid]) =>
      sketch(head, opening, share, lid, corners[lid], outside),
    ),
  };
}
/** Minimum soft-tissue cover over the eye pocket (`HUMAN_EYE_POCKET_FILM`) and smooth-floor half-width, as shares of palpebral fissure length. */
const COVER_SHARE: number = 0.025;
const SOFT_FLOOR_SHARE: number = 0.02;
/** Normalized squared radius where pre-septal globe clearance begins feathering smoothly to zero before the orbital rim (`rho2 = 1`). */
const COVER_FEATHER_START: number = 0.65;

/** The body of the lids lies this far behind their skin, inside the head, as a share of the opening's length. */
const BEHIND: number = 0.2524;

/** One sketch from the back edge of the margin over the skin to the body of the lid. */
function sketch(
  head: Pick<IHumanHead, "front" | "steep">,
  { eye, radius, axial, margin, inner, shell, cornea, breadth, lap, crease, middle, half }: IHumanLidOpening,
  share: number, lid: "upper" | "lower",
  [from, to]: readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple], outside: number,
): AutoMovieVector3Tuple[] {
  const length: number = 2 * half[0];
  const edge: AutoMovieVector3Tuple = margin(share, lid);
  const back: AutoMovieVector3Tuple = inner(share, lid);
  // The two half ellipses have their vertical axis at the pupil, where
  // crease height is measured vertically on the front view.
  const line: number = from[1] +
    (to[1] -
    from[1]) * (edge[0] -
    from[0]) / (to[0] -
    from[0]);
  const centre: number = from[0] < 0 && to[0] > 0 ? 0 : middle[0];
  const span: number = edge[0] < centre ? centre - from[0] : to[0] - centre;
  const [x, y]: [number, number] = [
    (edge[0] - centre) / (span * span),
    (edge[1] - line) / (half[1] * half[1]),
  ];
  const size: number = AutoMovieGeometryMath.hypot(x, y) || 1;
  const [left, up]: [number, number] = [x / size, y / size];
  const wide: number = breadth(left, up);
  const lies = (x: number, y: number): number => head.front(Math.max(0, eye[0] + x), eye[1] + y) -
    eye[2];
  const own: number = edge[2] - lies(edge[0], edge[1]);
  const fades: number = left * left * FADES.aside +
    up * up * (up > 0 ? FADES.up : FADES.down);
  const upClamped: number = Math.max(0, up);
  const over: number = upClamped * upClamped;
  /** Share at which the points lie closest: over the eye the crease, and never the margin itself. */
  const height: number = crease.depth === 0 ? 0 : crease.height;
  const close: number = CLOSE +
    over * (Math.max(CLOSE / 2, height / wide) -
    CLOSE);
  /** Keep the first skin station near the lash margin so a high crease never stretches the rounded margin upward. */
  const first: number = Math.min(OUTWARD[0]!, close / 2);
  /** Share of its thickness that the lid keeps at a share of the way over which it fades. */
  const thick = (way: number): number => {
    const left: number = Math.max(0, 1 - way);
    return left * left * (1 + FADES.full * way);
  };
  const folded: number = FOLD.depth *
    length *
    Math.min(1, crease.depth / (FOLD.full * length));
  // Minimum pre-tarsal/orbicularis cover over the eye pocket (`drawHumanEyePocket`) so
  // deep-set orbits never allow the lower or upper lid skin to dip inside the globe cut,
  // smoothly feathered to zero across the orbital rim (`COVER_FEATHER_START..1`) so no
  // hard cliff or infraorbital trough forms on deep-set eyes.
  const pocketR: number = radius + HUMAN_EYE_POCKET_FILM;
  const pocketAxial: number = axial + HUMAN_EYE_POCKET_FILM;
  const pocketOutside: number = Math.max(pocketR, outside);
  const cover: number = COVER_SHARE * length;
  const softFloor: number = SOFT_FLOOR_SHARE * length;
  const coverR: number = pocketR + cover;
  const coverAxial: number = pocketAxial + cover;
  const coverOutside: number = pocketOutside + cover;
  const pocketAt = (ax: number, ay: number): number => {
    const rx: number = ax / (ax > 0 ? pocketOutside : pocketR);
    const ry: number = ay / pocketR;
    const rho2: number = rx * rx + ry * ry;
    if (rho2 >= 1) return -Infinity;
    const deep: number = pocketAxial * Math.sqrt(1 - rho2);
    const cap: number = cornea(pocketR, ax, ay);
    return Math.min(Math.max(deep, cap), shell(pocketR, ax, ay));
  };
  const coverAt = (
    ax: number,
    ay: number,
  ): readonly [z: number, weight: number] => {
    const rx: number = ax / (ax > 0 ? coverOutside : coverR);
    const ry: number = ay / coverR;
    const rho2: number = rx * rx + ry * ry;
    if (rho2 >= 1) return [0, 0];
    const deep: number = coverAxial * Math.sqrt(1 - rho2);
    const cap: number = cornea(coverR, ax, ay);
    const t: number = (1 - rho2) / (1 - COVER_FEATHER_START);
    return [
      Math.min(Math.max(deep, cap), shell(coverR, ax, ay)),
      U.smoothstepBetween(0, 1, t),
    ];
  };
  const skin: AutoMovieVector3Tuple[] = OUTWARD.map((place) => {
    const part: number = place <= OUTWARD[0]!
      ? place * first / OUTWARD[0]!
      : place < CLOSE
        ? first + (place - OUTWARD[0]!) * (close - first) / (CLOSE - OUTWARD[0]!)
        : 1 - (1 - place) * (1 - close) / (1 - CLOSE);
    const off: number = part * wide;
    const at: [number, number] = [edge[0] + off * left, edge[1] + off * up];
    const foldRatio: number = (off - height - FOLD.over * length) / (FOLD.wide * length);
    const creaseRatio: number = (off - height) / (CREASE * length);
    const fold: number = over * (
      folded * AutoMovieGeometryMath.exp(-(foldRatio * foldRatio))
      - crease.depth * AutoMovieGeometryMath.exp(-(creaseRatio * creaseRatio)));
    const rawZ: number = lies(at[0], at[1]) + own * thick(part / fades) + fold;
    const [floorZ, floorWeight]: readonly [number, number] = coverAt(at[0], at[1]);
    const drapedZ: number = floorWeight > 0
      ? rawZ + floorWeight * (0.5 * (floorZ - rawZ + AutoMovieGeometryMath.hypot(rawZ - floorZ, softFloor)))
      : rawZ;
    const lappedZ: number = drapedZ
      - (part > lap ? lapHumanSkin((part - lap) / (1 - lap)) * head.steep(Math.max(0, eye[0] + at[0]), eye[1] + at[1]) : 0);
    // Enforce physical minimum eye-pocket clearance AFTER feathering and lap subtraction
    // so deep-set orbits can never remain behind the globe pocket at partial feather weights.
    return [at[0], at[1], Math.max(lappedZ, pocketAt(at[0], at[1]))];
  });
  const [near, far]: [AutoMovieVector3Tuple, AutoMovieVector3Tuple] = [
    skin[3]!,
    skin.at(-1)!,
  ];
  const body: AutoMovieVector3Tuple = [
    near[0],
    near[1],
    Math.min(near[2], back[2]) - BEHIND * length,
  ];
  const [across, high, forward] = faceHumanEyeball(
    back, radius + FILM, axial + FILM, cornea(radius + FILM, back[0], back[1]),
  );
  const inside: AutoMovieVector3Tuple = [
    UNDER.wall * radius * across, UNDER.wall * radius * high, UNDER.wall * axial * forward,
  ];
  const radial: number = AutoMovieGeometryMath.hypot(
    back[0] / radius, back[1] / radius, back[2] / axial,
  );
  // The wall from there back to the margin. In the inner corner the walls of both lids meet on the line between them and stand for the caruncle.
  const other: AutoMovieVector3Tuple = inner(
    share,
    lid === "upper" ? "lower" : "upper",
  );
  const past: number = Math.min(
    CARUNCLE.past * length,
    V.norm(V.sub(other, back)) / 2,
  );
  const medial: number = 1 -
    U.smoothstepBetween(CARUNCLE.from, CARUNCLE.to, share);
  const wall: AutoMovieVector3Tuple[] = ([[0.7, 0.3, CARUNCLE.thick], [0.35, 0.65, 0]] as const).map(
    ([deep, near, under]) =>
      V.combine([
        [(1 - medial) * deep, inside],
        [(1 - medial) * near + medial / 2, back],
        [medial / 2, other],
        [
          medial,
          [0, lid === "upper" ? -past : past, -(CARUNCLE.deep + under) * length],
        ],
      ]),
  );

  // Round in depth. Moving the visible edge towards the shorter back
  // margin also shifts the pupil section and changes its measured height.
  const rounded: AutoMovieVector3Tuple = [
    edge[0], edge[1], edge[2] + ROUND * ((back[2] + skin[0]![2]) / 2 - edge[2]),
  ];
  return [
    back, V.combine([[0.5, back], [0.5, edge], [FULL * length, [0, 0, 1]]]), rounded, ...skin,
    [far[0], far[1], far[2] - BEHIND * length] satisfies AutoMovieVector3Tuple,
    body, V.scale(back, UNDER.deep / radial), inside, ...wall,
  ].map((point) => V.add(eye, point));
}
