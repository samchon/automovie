import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations as U,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanFace,
} from "@automovie/interface";

import { humanEyeGlobeDerive } from "../../head/eye-globe/humanEyeGlobeDerive";
import { resolveHumanEyeGlobe } from "../../head/eye-globe/resolveHumanEyeGlobe";
import { shareHumanHeadMean } from "../../head/head-anatomy/shareHumanHeadMean";
import { HUMAN_LID_CREASE } from "./HUMAN_LID_CREASE";
import { HUMAN_LID_FILM as FILM } from "./HUMAN_LID_FILM";
import type { IHumanLidChord } from "./IHumanLidChord";
import type { IHumanLidOpening } from "./IHumanLidOpening";
import { nearHumanLidMargin } from "./nearHumanLidMargin";
import type { prepareHumanFeatures } from "./prepareHumanFeatures";

/**
 * Height of the intercanthal axis against the pupil centre, as a share of the
 * fissure's length. Placing the intercanthal line just below the pupil centre
 * keeps the resting lower lid margin tangent to the inferior corneal limbus
 * (`MRD2 <= limbusRadius`, zero inferior scleral show) while giving a natural
 * `MRD1 ≈ 4.3–5.4 mm` upper lid margin reflex distance (Farkas 1994; Bobrow et al.).
 */
const CORNERS: number = -0.019;
/**
 * How far the line from the inner to the outer corner rises where the person states no tilt, women then men, in degrees.
 *
 * @reference [Gao et al. 2025](https://doi.org/10.21037/qims-24-1113): table 2, 59 Caucasian women and 42 men of 18 to 30 years,
 *   seen from the front: 2.4 (2.6) and 0.8 (2.8)
 */
const TILT: readonly [women: number, men: number] = [2.4, 0.8];
/**
 * How far the skin goes back in the crease of the upper lid where the person states none, as a share of the fissure's length.
 * ESTIMATE: ~1.56 mm supratarsal sulcus depth on a 30–31 mm adult fissure so the pretarsal plate and overhanging preseptal fold read clearly across adults while staying clear of the recessed orbital skull.
 */
const CREASE_DEPTH: number = 0.052;
/** Shares of the fissure's height over and under the intercanthal line. */
const UPPER: number = 0.508;
const LOWER: number = 0.492;
/**
 * The margin's front edge stands this far off the eyeball in the corners and in
 * the middle of each lid: the lashes' edge of the upper lid lies further out, and
 * both lids thin out to the corners. Its back edge is this much shorter at each
 * end and lower. Shares of the fissure's length.
 *
 * ESTIMATE: anatomical ~2.1 mm upper and ~1.4 mm lower lash margin thickness (Dutton, Atlas of Clinical and Surgical Orbital Anatomy)
 * tapering to ~0.7 mm outside and ~1.1 mm inside so neither corner forms a thick horizontal shelf and the preseptal fold overhangs the crease.
 */
const CORNER = { inside: 0.036, outside: 0.022 } as const;
const LASHES = { upper: 0.078, lower: 0.054 } as const;
const SHORTER = { inside: 0.095, outside: 0.015 } as const;
const LOWERED: number = 0.0284;
/** The lids leave the eyeball at this share of its radius and run on straight. */
const TANGENT: number = 0.842;
/** The inner corner lies this share of the fissure's length ahead of the shell, on the caruncle (~3.9 mm on a 30 mm fissure). ESTIMATE: holds across child and adult eyes when scaled by fissure length. */
const CARUNCLE: number = 0.13;

/** Breadths of the lids' skin from the margin up to the brow, down over the infraorbital rim to the cheek, and out to both sides, as shares of the fissure's length. */
const BREADTH = {
  up: 0.5363,
  down: 0.7,
  inside: 0.36,
  outside: 0.4101,
} as const;
/**
 * Lay the opening of one eye's lids by the person's fissure, as a left one.
 *
 * ESTIMATE: the shares and the course of the margins were read on one woman,
 * whose margins they follow within 0.3 mm.
 *
 * @param eye Middle of the eyeball, left of the midline. That of a right eye is its reflection.
 * @param sex The person's sex, whose means stand for a tilt or a crease that they leave open.
 */
export function openHumanLids(
  eye: AutoMovieVector3Tuple,
  sex: IAutoMovieHumanBodyMeasures["sex"],
  identity: ILidIdentity,
  side: "left" | "right" = "left",
  notes?: IAutoMovieConstructionDiagnostic[],
  features?: ReturnType<typeof prepareHumanFeatures>,
): IHumanLidOpening {
  if (!features) return measure(eye, sex, identity, side, notes).opening;
  let measured: IMeasuredLids | undefined;
  const anatomical = (): IHumanLidOpening => {
    measured ??= measure(eye, sex, identity, side, notes);
    return measured.opening;
  };
  const drawn = features.draw("lids", side, eye, anatomical, (part) =>
    part.eye.every((value, i) => value === eye[i]) && part.radius > 0 && part.axial > 0 &&
    part.half[0] > 0 && part.half[1] > 0 &&
    part.under > 0 && part.under < part.lap && part.lap < 1);
  if (!measured || drawn === measured.opening) return drawn;
  const original = measured.opening;
  const inheritBreadth: boolean = drawn.breadth === original.breadth;
  const inheritBeside: boolean = drawn.beside === original.beside;
  if (!inheritBreadth && !inheritBeside) return drawn;
  if (inheritBreadth && drawn.crease === original.crease) return drawn;
  const depth: number = drawn.crease.depth;
  const height: number = depth === 0 ? 0 : drawn.crease.height;
  if (inheritBreadth && depth !== 0 && depth === original.crease.depth &&
    height === original.crease.height) return drawn;
  const crease = { height, depth };
  const fitted = measured.support(crease, inheritBreadth ? undefined : drawn.breadth);
  return {
    ...drawn,
    crease,
    creaseSupport: fitted.creaseSupport,
    breadth: fitted.breadth,
    beside: inheritBeside ? fitted.beside : drawn.beside,
  };
}

interface ILidIdentity {
  readonly face: Pick<IAutoMovieHumanFace, "eyePair" | "eyeGlobe" | "intercanthalWidth">;
}

type Support = Required<Pick<IHumanLidOpening, "breadth" | "beside" | "creaseSupport">>;

interface IMeasuredLids {
  readonly opening: IHumanLidOpening;
  readonly support: (crease: IHumanLidOpening["crease"], breadth?: IHumanLidOpening["breadth"]) => Support;
}

function measure(
  eye: AutoMovieVector3Tuple,
  sex: IAutoMovieHumanBodyMeasures["sex"],
  { face }: ILidIdentity,
  side: "left" | "right",
  notes?: IAutoMovieConstructionDiagnostic[],
): IMeasuredLids {
  const own = face.eyePair[side];
  const {
    palpebralFissureLength: length, palpebralFissureHeight: height,
    canthalTilt = TILT[sex === "female" ? 0 : 1],
    creaseDepth = CREASE_DEPTH * length,
  } = own;
  const rise: number = AutoMovieGeometryMath.tan(canthalTilt * Math.PI / 180);
  // An absent crease has no fold or support to sample. Its dormant height
  // must not widen the lid or move the junction on the brow.
  const foldHeight: number = creaseDepth === 0
    ? 0
    : own.creaseHeight ?? shareHumanHeadMean(sex, "lidCreaseHeight", "lidFissureLength") * length;

  const inside: number = face.intercanthalWidth / 2 - eye[0];
  const globe = resolveHumanEyeGlobe(face.eyeGlobe?.[side]);
  const { radial } = globe;
  const derived = humanEyeGlobeDerive(globe);
  const dome = (radius: number, off: number): number => {
    const corneaRadius: number = globe.cornealRadius + (radius - radial);
    return off < corneaRadius
      ? derived.cornealCentre + Math.sqrt(corneaRadius * corneaRadius - off * off)
      : -Infinity;
  };
  const shellOf = (centre: number): IHumanLidOpening["shell"] => (
    radius,
    left,
    up,
  ) => {
    const off: number = AutoMovieGeometryMath.hypot(left, up);
    const axialRadius: number = derived.axial + (radius - radial);
    const bend: number = TANGENT * radius;
    const clamped: number = Math.min(off, bend);
    const bendFrac: number = clamped / radius;
    const deep: number = axialRadius * Math.sqrt(1 - bendFrac * bendFrac);
    const slope: number = (axialRadius *
      bend) /
      (radius *
      Math.sqrt(radius * radius - bend * bend));
    const sclera: number = deep - Math.max(0, off - bend) * slope;
    const medial: number = CARUNCLE *
      length *
      U.smoothstepBetween(0, 1, (centre - left - length / 4) / (length / 4));
    return Math.max(sclera, dome(radius, off)) + medial;
  };
  const line = (share: number, across: number): number => length * CORNERS +
    (share -
    0.5) * across * rise;
  // The stated length runs in space from corner to corner, and the outer corner lies behind the inner one.
  const across: number = AutoMovieGeometryMath.bracketedRoot(
    (wide: number): number => {
      const deep: IHumanLidOpening["shell"] = shellOf(inside + wide / 2);
      const corner = (share: 0 | 1): number =>
        deep(radial + length * (share === 0 ? CORNER.inside : CORNER.outside), inside + share * wide, line(share, wide));
      const [up, back]: [number, number] = [wide * rise, corner(1) - corner(0)];
      return wide * wide + up * up + back * back - length * length;
    },
    0,
    length,
    CORNER_ERROR,
  );
  const middle: readonly [number, number] = [
    inside + across / 2,
    length * CORNERS,
  ];
  const shell: IHumanLidOpening["shell"] = shellOf(middle[0]);
  // The vertical measurement passes through the pupil (Gao et al., figure 1).
  // In this frame its abscissa is zero. The two corners can be at unequal
  // distances from it even for a horizontal fissure of a symmetric face.
  const pupil: number = -inside / across;
  if (inside >= 0 || inside + across <= 0) notes?.push({
    node: side === "left" ? "lids" : "lids.right",
    contract: "the pupil lies strictly between the canthi",
    detail: `The margins run from ${inside} to ${inside + across} mm relative to the pupil. The ${height} mm height is drawn across the arch instead.`,
  });
  const fullness = (share: number): number => {
    const at: number = AutoMovieGeometryMath.clampUnitInterval(share);
    const arch: number = at * (1 - at);
    if (pupil <= 0 || pupil >= 1) return 4 * arch;
    // The denominator is linear in at. The quotient reaches one at
    // the pupil with a horizontal tangent and stays strictly concave
    // even when one canthus is much farther from the pupil. The walk
    // in nearHumanLidMargin relies on that convex opening.
    const offset: number = at - pupil;
    return arch / (arch + offset * offset);
  };
  const level = (
    share: number,
    course: number,
    lid: "upper" | "lower",
    low: number,
  ): number =>
    line(share, across) +
      course * (lid === "upper" ? UPPER * height - low : low / 2 - LOWER * height);
  const edge = (
    share: number,
    lid: "upper" | "lower",
    inner: boolean,
  ): AutoMovieVector3Tuple => {
    const course: number = fullness(share);
    const [medial, lateral]: readonly [number, number] = inner
      ? [SHORTER.inside * length, SHORTER.outside * length]
      : [0, 0];
    const left: number = inside + medial + share * (across - medial - lateral);
    const up: number = level(share, course, lid, inner ? LOWERED * length : 0);
    const corner: number = CORNER.inside + share * (CORNER.outside - CORNER.inside);
    const off: number = inner
      ? FILM
      : length * (corner + (LASHES[lid] - corner) * course);
    return [left, up, shell(radial + off, left, up)];
  };

  // Share the two canthi. Walk the lower margin backwards to close the
  // perimeter, keeping the upper margin first for ties.
  const rim: [number, number][] = new Array(2 * POINTS);
  for (let i: number = 0; i <= POINTS; ++i) {
    const share: number = (1 -
      AutoMovieGeometryMath.cos(Math.PI * i / POINTS)) /
      2;
    const course: number = fullness(share);
    const x: number = inside + share * across;
    rim[i] = [x, level(share, course, "upper", 0)];
    if (i > 0 && i < POINTS)
      rim[2 * POINTS - i] = [x, level(share, course, "lower", 0)];
  }
  const segment = (x: number, y: number, end: number, high: number): IHumanLidChord => {
    const dx: number = end - x;
    const dy: number = high - y;
    return { x, y, dx, dy, squared: dx * dx + dy * dy };
  };
  const segments: IHumanLidChord[] = rim.flatMap(([x, y], i) => {
    const [end, high] = rim[(i + 1) % rim.length]!;
    // Include the pupil station used by the lid loft. In a level eye
    // the normal at this extremum is exactly vertical.
    if (x * end < 0) {
      const at: number = level(-inside / across, 1, i < POINTS ? "upper" : "lower", 0);
      return [segment(x, y, 0, at), segment(0, at, end, high)];
    }
    return [segment(x, y, end, high)];
  });
  // A calibrated crease changes the return to the brow and the head
  // recess together. Both read the original chords and pupil position.
  function support(
    { depth, height }: IHumanLidOpening["crease"],
    supplied?: IHumanLidOpening["breadth"],
  ): Support {
    // Let the support and its stations return together to the uncreased
    // section. ESTIMATE: one part in a thousand of the fissure (about a
    // tenth of a lid cell) resolves the fold enough to place its stations.
    const creaseSupport: number = U.smoothstepBetween(0, length / 1000, depth);
    const breadth: IHumanLidOpening["breadth"] = supplied ?? lidBreadth(length, height, creaseSupport);
    const beside: IHumanLidOpening["beside"] = (left, up) => {
      const share: number = (left - inside) / across;
      let vertical: number = Infinity;
      if (share >= 0 && share <= 1) {
        const course: number = fullness(share);
        const high: number = level(share, course, "upper", 0);
        const low: number = level(share, course, "lower", 0);
        if (up <= high && up >= low) return 0;
        // The analytic margin at this abscissa closes the small crescent
        // between the actual opening and its polygon.
        vertical = up > high ? up - high : low - up;
      }
      // Sink the skull by distance to the whole margin. Using only the
      // stations leaves a ridge halfway between each consecutive pair.
      const near: number = Math.floor(POINTS * AutoMovieGeometryMath.acos(1 - 2 * AutoMovieGeometryMath.clampUnitInterval(share)) / Math.PI);
      const [x, y] = nearHumanLidMargin(segments, up > line(share, across) ? near : segments.length - 1 - near, left, up);
      // The exact vertical can shorten the distance over a chord.
      // Keep the direction of the closest margin throughout: switching
      // the breadth to vertical at equal distances makes a step.
      return Math.min(vertical, Math.sqrt(x * x + y * y)) / breadth(x, y);
    };
    return { breadth, beside, creaseSupport };
  }
  const crease = { height: foldHeight, depth: creaseDepth };
  const opening: IHumanLidOpening = {
    eye,
    radius: radial,
    axial: derived.axial,
    shell,
    middle,
    ...support(crease),
    lap: LAP,
    under: UNDER,
    crease,
    cornea: (radius, left, up) =>
      dome(radius, AutoMovieGeometryMath.hypot(left, up)),
    limbus: (radius) => globe.cornealRadius + (radius - radial),
    margin: (share, lid) => edge(share, lid, false),
    half: [across / 2, height / 2],
    inner: (share, lid) => edge(share, lid, true),
  };
  return { opening, support };
}

/** The brow must clear the visible fold before the shared strip starts. */
function lidBreadth(length: number, height: number, creaseSupport: number): IHumanLidOpening["breadth"] {
  const plain: number = BREADTH.up * length;
  const raised: number = creaseSupport === 0 ? plain : Math.max(
    plain,
    (height + OVER * length) / LAP,
    (height + HUMAN_LID_CREASE * length) / UNDER,
  );
  const upward: number = creaseSupport === 1 ? raised : plain + creaseSupport * (raised - plain);
  return (left, up) => {
    const size: number = AutoMovieGeometryMath.hypot(left, up) || 1;
    const ratio: number = left / size;
    const aside: number = ratio * ratio;
    return aside * length * (left < 0 ? BREADTH.inside : BREADTH.outside) +
      (1 - aside) * (up > 0 ? upward : BREADTH.down * length);
  };
}

/**
 * From this share of their breadth on the lids go under the skin of the head, which itself goes under them inside the smaller share.
 * Between both they lie in one skin over 2.0 to 4.0 mm on a fissure of 30 mm. The rows of the head lie 2.4 mm apart, and a narrower
 * strip can fall between two of them. ESTIMATE: shares of the lid's breadth, for children and adults.
 */
const LAP: number = 0.67;
const UNDER: number = 0.48;
/** Skin of the upper lid that shows over its crease at least, so a high crease widens the lid, as a share of the fissure's length. */
const OVER: number = 0.1073;
/** Millimetres within which the breadth between the corners is found: a thousandth of the finest cell of the lids. */
const CORNER_ERROR: number = 0.00028;

/** Points of a margin at which the distance to it is looked for. */
const POINTS: number = 24;
