import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations as U,
  AutoMovieGeometrySolidVector as V,
  type AutoMovieGeometryLoftAssembly,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_LID_RING } from "../../eye-rig/HUMAN_LID_RING";
import { lapHumanSkin } from "../limb/lapHumanSkin";
import { HUMAN_EYE_POCKET_FILM } from "./HUMAN_EYE_POCKET_FILM";
import { HUMAN_LID_CREASE } from "./HUMAN_LID_CREASE";
import { HUMAN_LID_FILM as FILM } from "./HUMAN_LID_FILM";
import type { IHumanHead } from "./IHumanHead";
import type { IHumanLidOpening } from "./IHumanLidOpening";
import { faceHumanEyeball } from "./faceHumanEyeball";

/** Sketches along one lid from corner to corner. */
const ALONG: number = HUMAN_LID_RING.stations / 2;
/** Finest cell as a share of palpebral fissure length (0.35 mm at 31.7 mm), bounded for child and large adult eyes. */
const DETAIL_SHARE: number = 0.35 / 31.7;
const DETAIL_BOUNDS: readonly [min: number, max: number] = [0.28, 0.45];

/**
 * Share of the lid's breadth at which the points of a sketch lie closest. A crease that lies elsewhere takes them along.
 * ESTIMATE: share of lid breadth where the crease of one reference adult lies; holds across child and adult palpebral fissures when scaled by lid breadth.
 */
const CLOSE: number = 0.188;
/**
 * Distances of the skin's points from the margin as shares of the lid's breadth. One of them is the crease itself, whose
 * depth is read nowhere else, and one lies on each of its walls. Three lie on the strip shared with the head.
 */
const OUTWARD: readonly number[] = [
  0.045, 0.115, CLOSE, 0.235, 0.35, 0.49, 0.57, 0.65, 0.76, 0.88, 1,
];
/**
 * The margin stands before the skin round the orbit or behind it. That way fades
 * by the start of the strip shared with the head (`under`). The lids are one skin with the head's across `[under, lap]`, so
 * nothing of it may be left there. It leaves with zero value, slope and curvature,
 * eliminating any tear-trough ridge at `distance = under`:
 * `(1 - way)^3 (1 + linear * way + quadratic * way^2)`.
 * ESTIMATE: keeps the 0.41 halfway fullness of one reference adult lid with strict
 * monotonicity on `[0, 1]`; holds across child and adult palpebral fissures.
 */
const FADE = { linear: 2.5, quadratic: 4.12 } as const;
/**
 * Square of the rise of a sketch's direction from which its closest point is the crease. Beside a corner the crease has
 * run out, and the points of both lids come to lie at the same distances there. ESTIMATE: under it the crease has less than a quarter of its depth.
 */
const RISEN: number = 0.25;

/**
 * The skin between the margin and the crease lies on the tarsal plate, which leans back over the eyeball. Its foot in the crease lies
 * at least this share of the crease's height behind the front edge of the margin, however far the brow stands before the eye. The fold
 * over the crease takes up the rest of the way to the brow, rising steeply out of the sulcus so the preseptal fold reads cleanly.
 * ESTIMATE: 11 degrees, against the 20 to 30 by which an eyeball falls away there under a lid that thickens upwards.
 */
const LEAN: number = 0.2;
/** Share of `HUMAN_LID_CREASE` taken by the overhanging upper wall immediately above the sulcus. ESTIMATE: sharp anatomical supratarsal fold transition. */
const FOLD_WALL: number = 0.72;
/** The margin between both edges is this much fuller than a straight line, as a share of the opening's length. ESTIMATE: read on one woman. */
const FULL: number = 0.00905;
/** The caruncle gently rounds the medial corner margin without forming a protruding horizontal shelf. ESTIMATE: ~0.25 mm on a 30 mm fissure. */
const MOUND: number = 0.008;
/**
 * The front edge of the margin is round: it lies this share of the way from the corner between both to their middle.
 * ESTIMATE: 0.6 mm on a margin 3 mm deep. An edge rounded by half of the way makes the lid a rope.
 */
const ROUND: number = 0.35;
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
 * The fold of the caruncle turns the inner end of the aperture towards the globe
 * behind the margin. It meets an inner ellipsoid recessed by `bury` (share of globe
 * radius, ~0.72 mm on a 12 mm globe, exceeding `SEAM.cut`) inside the eye pocket
 * at `deep`, continues into the globe and fades along the lid by `to`.
 * `to` and `deep` are shares of the opening's length.
 *
 * ESTIMATE: a caruncle and fold of about 4 mm on an opening of 30 mm, with burial
 * margin scaled by globe radius across child and adult eyes.
 */
const CARUNCLE = {
  to: 0.2,
  deep: 0.035,
  bury: 0.06,
} as const;

/**
 * Draw both lids of the left eye as one ring round their opening. The skin
 * runs from the margin to the skin of the head and ends under it.
 */
export function drawHumanLids(
  head: Pick<IHumanHead, "front" | "steep">,
  opening: IHumanLidOpening,
): AutoMovieGeometryLoftAssembly.ISketch {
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
  // The measured fissure runs in space. Only the station along it
  // uses the projected span between the two canthi.
  const length: number = V.norm(V.sub(outer, inner));
  const corner = prepareCaruncle(opening, outside, length);
  const detail: number = Math.max(
    DETAIL_BOUNDS[0],
    Math.min(DETAIL_BOUNDS[1], DETAIL_SHARE * length),
  );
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
      sketch(head, opening, share, lid, corners[lid], outside, length, corner),
    ),
  };
}
/**
 * Minimum pre-tarsal/orbicularis cover over the eye pocket (`HUMAN_EYE_POCKET_FILM`) and smooth-floor half-width,
 * as shares of palpebral fissure length (~0.75 mm cover and ~0.6 mm smooth blend on a 30 mm fissure).
 * ESTIMATE: keeps deep-set orbits clear of the globe cut across child and adult eyes without creating a hard shelf.
 */
const COVER_SHARE: number = 0.025;
const SOFT_FLOOR_SHARE: number = 0.012;
/**
 * Normalized squared radius where pre-septal globe clearance begins feathering smoothly to zero before the orbital rim (`rho2 = 1`).
 * The slope of the ellipsoid diverges at that rim, and the square of the feather's own way to zero cancels it.
 */
const COVER_FEATHER_START: number = 0.65;

/**
 * Depth of the lid backing wall behind the exposed skin inside the head, as a share of the opening's length.
 * ESTIMATE: ~7.6 mm on a 30 mm adult fissure, scaling with fissure length across child and adult eyes.
 */
const BEHIND: number = 0.2524;

type Corner = (share: number) => readonly [weight: number, shift: number, strength: number];

/**
 * Meet the medial meridian of the eye pocket at the depth of the fold and bury
 * past `SEAM.cut`. Both lids carry the same translation. Its derivative fades in
 * and out so the two ends retain their tangent and curvature. Where the pocket
 * already reaches the corner, the ordinary wall runs straight into it.
 */
function prepareCaruncle(
  { inner, radius, axial, limbus }: IHumanLidOpening,
  outside: number,
  length: number,
): Corner {
  const [x, y, z] = inner(0, "upper");
  const r: number = radius + HUMAN_EYE_POCKET_FILM;
  const axialR: number = axial + HUMAN_EYE_POCKET_FILM;
  const up: number = y / r;
  const depth: number = CARUNCLE.deep * length;
  const ahead: number = (z - depth) / axialR;
  const left: number = 1 - up * up - ahead * ahead;
  const straight: Corner = () => [0, 0, 0];
  if (left <= 0) return straight;
  const pocketMeet: number = -r * Math.sqrt(left);
  const rawShift: number = pocketMeet - x;
  const bury: number = CARUNCLE.bury * radius;
  const shift: number = rawShift + bury;
  const span: number = outside - x;
  // A fold ends before the edge of the pocket's corneal dome.
  const width: number = Math.min(CARUNCLE.to * span, -x - limbus(r));
  if (rawShift <= 0 || width <= shift) return straight;
  // A fold needs its own depth of room on both sides. Return the
  // whole section to the ordinary wall at either limit, including
  // the direction inside the globe. One strength applies to both lids.
  const strength: number = U.smoothstepBetween(0, depth, rawShift) *
    U.smoothstepBetween(0, depth, width - shift);

  // Integrate a unit plateau with smoothstep ramps of width a. Its
  // area is 1-a, so the shifted abscissa has derivative at least
  // 1 - (shift / width) / (1-a) > 0 throughout the fold.
  const a: number = (1 - shift / width) / 2;
  const area = (t: number): number => {
    if (t >= a) return t - a / 2;
    const u: number = t / a;
    return t * u * u * (1 - u / 2);
  };
  return (share) => {
    const t: number = share * span / width;
    if (t >= 1) return [0, shift, strength];
    const weight: number = t < 0.5 ? 1 - area(t) / (1 - a) : area(1 - t) / (1 - a);
    return [weight, shift, strength];
  };
}

/** One sketch from the back edge of the margin over the skin to the body of the lid. */
function sketch(
  head: Pick<IHumanHead, "front" | "steep">,
  { eye, radius, axial, margin, inner, shell, cornea, breadth, beside, under, lap, crease, middle, half }: IHumanLidOpening,
  share: number, lid: "upper" | "lower",
  [from, to]: readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple], outside: number, length: number,
  corner: Corner,
): AutoMovieVector3Tuple[] {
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
  const upClamped: number = Math.max(0, up);
  const over: number = upClamped * upClamped;
  const height: number = crease.depth === 0 ? 0 : crease.height;
  const groove: number = HUMAN_LID_CREASE * length / wide;
  const blend: number = Math.max(under - height / wide, groove);
  /** Share at which the points lie closest: over the eye the crease, as far as it shows before the shared strip, and never the margin itself. */
  const close: number = crease.depth === 0 ? CLOSE : CLOSE +
    U.smoothstepBetween(0, RISEN, over) *
    (Math.max(CLOSE / 2, Math.min(height / wide, under - groove)) - CLOSE);
  /** Keep the first skin station near the lash margin so a high crease never stretches the rounded margin upward. */
  const first: number = Math.min(OUTWARD[0]!, close / 2);
  /** Share of its thickness that the lid keeps at a share of the way over which it fades. */
  const thick = (way: number): number => {
    const left: number = Math.max(0, 1 - way);
    return left * left * left * (1 + FADE.linear * way + FADE.quadratic * way * way);
  };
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
  // A deep medial corner sits behind the cheek. Carrying its full
  // setback over the breadth of the lower lid also hollows the cheek
  // under the tear duct. Let the skin regain the cheek earlier there.
  // ESTIMATE: each two thicknesses of cover behind the cheek add one
  // to the initial rate of return. Fade this effect by the pupil.
  const medialShare: number = from[0] < 0
    ? U.smoothstepBetween(0, 1, edge[0] / from[0])
    : 0;
  const setback: number = medialShare * Math.max(0, -own) / (2 * cover);
  /** The lid without a crease at a place that lies at a share of its breadth. */
  const plain = (x: number, y: number, distance: number): number => {
    const way: number = distance / under;
    // Rescale the odds of the distance along the strip. Both ends
    // are fixed, and the relief still ends with zero slope and curvature.
    const at: number = way * (1 + setback) / (1 + way * setback);
    return lies(x, y) + own * thick(at);
  };
  /** Share by which the lid takes the course of the tarsal plate. A crease too shallow to part it from the brow leaves the skin as it is. */
  // The upper fold tapers into the medial canthus. The direction of a
  // sketch can already be nearly vertical beside it, so slope alone
  // would carry a pupil-depth crease under the bony rim of the orbit.
  // ESTIMATE: restore its full depth by the pupil. Keep the measured
  // height and the stations on either wall in place.
  const foldShare: number = over * (1 - medialShare);
  const plate: number = foldShare * U.smoothstepBetween(0, HUMAN_LID_CREASE * length, crease.depth);
  let fall: number = crease.depth;
  let foot: number = 0;
  if (plate > 0) {
    const at: [number, number] = [edge[0] + height * left, edge[1] + height * up];
    const above: number = plain(at[0], at[1], beside(at[0], at[1]));
    fall += U.smoothstepBetween(0, HUMAN_LID_CREASE * length, crease.depth) *
      Math.max(0, above - (edge[2] - LEAN * height) - crease.depth);
    foot = above - foldShare * fall;
  }
  const skin: AutoMovieVector3Tuple[] = OUTWARD.map((place) => {
    const part: number = place <= OUTWARD[0]!
      ? place * first / OUTWARD[0]!
      : place < CLOSE
        ? first + (place - OUTWARD[0]!) * (close - first) / (CLOSE - OUTWARD[0]!)
        : 1 - (1 - place) * (1 - close) / (1 - CLOSE);
    const off: number = part * wide;
    const at: [number, number] = [edge[0] + off * left, edge[1] + off * up];
    // A sharper upper wall right above the crease forms the overhanging preseptal fold while preserving slope for deeper falls.
    const wall: number = HUMAN_LID_CREASE * length * (off > height ? FOLD_WALL * (fall > crease.depth ? fall / crease.depth : 1) : 1);
    const creaseRatio: number = (off - height) / wall;
    // The upper wall of the crease is the fold of the skin over it. A ridge of its own above
    // would have to end before the shared strip, and its far foot reads as a second crease.
    const fold: number = -foldShare * fall *
      AutoMovieGeometryMath.exp(-(creaseRatio * creaseRatio));
    // The sketch ray need not be normal to a tilted or asymmetric margin.
    // Use the same distance as the head, including at the canthi.
    const distance: number = beside(at[0], at[1]);
    const base: number = plain(at[0], at[1], distance);
    const way: number = plate > 0 ? off / height : 1;
    // Up to the crease the skin lies taut on the pretarsal plate before tucking cleanly into the sulcus.
    const lying: number = way < 1
      ? plate * (edge[2] + (foot - edge[2]) * way * way - base - fold)
      : 0;
    // The fold keeps its depth up to the crease and returns to the
    // support with zero slope before the common strip.
    const relief: number = U.smoothstepBetween(0, 1, (under - distance) / blend);
    const rawZ: number = base + relief * (fold + lying);
    const [floorZ, floorWeight]: readonly [number, number] = coverAt(at[0], at[1]);
    // Let the smoothing width vanish on the shared skin. The physical
    // floor still applies if a deep-set socket reaches that far out.
    const softness: number = softFloor * U.smoothstepBetween(0, 1, 1 - distance / under);
    const drapedZ: number = floorWeight > 0
      ? rawZ + floorWeight * (0.5 * (floorZ - rawZ + AutoMovieGeometryMath.hypot(rawZ - floorZ, softness)))
      : rawZ;
    const lappedZ: number = drapedZ
      - (distance > lap ? lapHumanSkin((distance - lap) / (1 - lap)) * head.steep(Math.max(0, eye[0] + at[0]), eye[1] + at[1]) : 0);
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
  const [medial, shift, strength] = corner(share);
  // The medial turn already spans the distance to the globe. A second
  // turn towards its silhouette would pull successive rails back over
  // each other. Continue radially inside it, as at the corneal dome.
  const reach = ([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [
    UNDER.wall * radius * x, UNDER.wall * radius * y, UNDER.wall * axial * z,
  ];
  const straight: AutoMovieVector3Tuple = reach(faceHumanEyeball(
    back, radius + FILM, axial + FILM, cornea(radius + FILM, back[0], back[1]),
  ));
  const turned: AutoMovieVector3Tuple = strength > 0 && back[0] < 0
    ? reach(V.unit([back[0] / (radius + FILM), back[1] / (radius + FILM), back[2] / (axial + FILM)])!)
    : straight;
  const inside: AutoMovieVector3Tuple = turned === straight ? straight :
    V.combine([[1 - strength, straight], [strength, turned]]);
  const radial: number = AutoMovieGeometryMath.hypot(
    back[0] / radius, back[1] / radius, back[2] / axial,
  );
  // A single opening narrows towards the globe. Crossing the two walls
  // through the midline here would intersect the ring with itself.
  const bend: number = strength * medial;
  const lip: AutoMovieVector3Tuple = V.combine([
    [0.35 * (1 - strength), straight],
    [0.35 * (strength - bend), turned],
    [0.65 + 0.35 * bend, back],
    [bend, [shift, 0, -CARUNCLE.deep * length]],
  ]);
  // Continue along the chord into the globe. A further axial step
  // can leave the pocket again at a deep-set medial corner. On the
  // ordinary wall this recovers the original 70% station exactly.
  const deep: AutoMovieVector3Tuple = V.combine([[6 / 13, lip], [7 / 13, inside]]);

  // Round in depth. Moving the visible edge towards the shorter back
  // margin also shifts the pupil section and changes its measured height.
  const rounded: AutoMovieVector3Tuple = [
    edge[0], edge[1], edge[2] + ROUND * ((back[2] + skin[0]![2]) / 2 - edge[2]),
  ];
  const full: number = FULL + MOUND * (1 - U.smoothstepBetween(0, CARUNCLE.to, share));
  return [
    back, V.combine([[0.5, back], [0.5, edge], [full * length, [0, 0, 1]]]), rounded, ...skin,
    [far[0], far[1], far[2] - BEHIND * length] satisfies AutoMovieVector3Tuple,
    body, V.scale(back, UNDER.deep / radial), inside, deep, lip,
  ].map((point) => V.add(eye, point));
}
