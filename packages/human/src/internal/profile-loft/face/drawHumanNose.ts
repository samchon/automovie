import {
  AutoMovieGeometryMath,
  AutoMovieGeometryPchip64,
  AutoMovieGeometryPchipField64,
  AutoMovieGeometryUnitStepOperations,
} from "@automovie/geometry";
import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { HUMAN_ALARE } from "./HUMAN_ALARE";
import type { IHumanNasalSection } from "./IHumanNasalSection";
import type { IHumanNose } from "./IHumanNose";
import { fitHumanSeptum } from "./fitHumanSeptum";
import { partHumanNose } from "./partHumanNose";
import { prepareHumanAlarBlade } from "./prepareHumanAlarBlade";
import { prepareHumanNoseWall } from "./prepareHumanNoseWall";

/** Finest cell as a share of the way from the subnasale to the tip, 0.55 mm at 19.7 mm so alar and columella rims stay smooth. */
const DETAIL_SHARE: number = 0.028;
const DETAIL_BOUNDS: readonly [min: number, max: number] = [0.45, 0.72];

/**
 * A section across the ridge. It falls to a side as `sqrt(left ^ 2 + crest ^ 2) - crest`, a hyperbola: round over the crest, and then a
 * wall down to the cheek. How steep that wall is follows from the height of the ridge over the cheek.
 */
interface ISection {
  /** Share of the way down from the root to the middle of the tip. */
  readonly at: number;
  /** Way aside at which the side meets the cheek, and the one at which the crest has passed into the wall, as shares of half the width. */
  readonly base: number;
  readonly crest: number;
  /** How much of the section has the outline of the tip in place of the hyperbola. */
  readonly tip: number;
}
/**
 * ESTIMATE: no survey states sections of the skin. Between its soft edges the ridge is 10 to 12 mm broad at the root of a woman and
 * 11 to 13 at that of a man, and 7 to 9 and 8 to 11 at the lower end of the bone, half of the way down. The sides meet the cheek 18 to
 * 21 and 19 to 23 apart at the root, and 23 to 26 and 25 to 29 at the end of the bone: the bony base is 0.7 to 0.8 of the width of the
 * wings. Under the bone the walls lie in the wings, and the ridge widens into the tip.
 */
const RIDGE: readonly ISection[] = [
  { at: 0, base: 0.62, crest: 0.32, tip: 0 },
  { at: 0.1, base: 0.65, crest: 0.31, tip: 0 },
  { at: 0.25, base: 0.7, crest: 0.3, tip: 0 },
  { at: 0.48, base: 0.8, crest: 0.28, tip: 0 },
  { at: 0.7, base: 0.88, crest: 0.55, tip: 0.2 },
  { at: 0.85, base: 0.93, crest: 0.7, tip: 0.6 },
  { at: 1, base: 0.94, crest: 0.55, tip: 1 },
];
// A single slope at each measured height keeps the two walls tangent
// through the bone-cartilage transition. The tip widens monotonically.
const PROFILE = new AutoMovieGeometryPchipField64(
  RIDGE.map(({ at }) => at),
  RIDGE.map(({ base, crest, tip }) => [base, crest, tip]),
);
/**
 * Radius of the bend between forehead and ridge, seen from the side, as a share of the way from the root to the middle of the tip. A short
 * nose has no line that touches both that bend and the tip beyond a greatest radius, of which the bend takes at most the second share.
 * ESTIMATE: 10.7 mm on a bridge 35.5 mm long. Man and woman differ in it by the length of their own nose, and in the breadth of the ridge
 * by its width, 36.1 for 32.6 mm, as the breadths above do.
 */
const ROOT_SHARE: number = 0.3;
const ROOT_LIMIT: number = 0.9;
/** Shares at which sections lie along that bend and along the straight line under it. */
const BEND: readonly number[] = [0, 0.5, 1];
const LINE: readonly number[] = [0.25, 0.5, 0.75];
/** Equal angular steps on each side of pronasale down to the lower return, in radians. */
const TURN: number = 6;
const LOWEST: number = 1.35;
/** Radians under its middle at which the tip has left the walls of the nose, which end inside the wings, and is a ball alone. */
const FREE: number = 0.85;
/** Share of the way down to the middle of the tip by which the body starts over the root, under the skin between the brows. */
const OVER: number = 0.08;
/** The ridge stands at least this share of the length over the cheek, also where it comes up from under that skin. */
const LEAST: number = 0.1;
/**
 * ESTIMATE: keep the crest and closing ring. On a steep wall put
 * a column at the cheek and one on either side within the first
 * quarter of each return. Ordinary heights span the full section.
 * Wall heights count from the foot in shares of exposed height
 * above it and buried depth below it.
 */
const HEIGHTS: readonly (readonly [ordinary: number, wall: number])[] = [
  [1, 1], [0.985, 0.98], [0.93, 0.91], [0.83, 0.78], [0.7, 0.58],
  [0.54, 0.34], [0.38, 0.12], [0.23, 0], [0.1, -0.25], [0, -1],
];
/** Depth past the foot and burial beside the midline and on it, in shares of the length. */
const UNDER: number = 0.2;
const BEHIND = { beside: 0.35, middle: 0.5 } as const;
/**
 * ESTIMATE: bring the lower half of the wall four fifths of the way
 * towards the cheek tangent. Leave a finite crossing for the union.
 * Introduce the return between turns of about 18 and 34 degrees,
 * expressed as tangents. Release it as the tip replaces the wall.
 */
const RETURN = { wall: 0.5, share: 0.8, turn: [1 / 3, 2 / 3] } as const;

/**
 * The tip is round about its middle, and its foremost place is the pronasale: its radius on the midline as a share of the length, and half
 * its breadth as one of half the width. Its underside then lies as low as the columella. The line of the ridge touches it.
 *
 * ESTIMATE: a lobule half as broad as the wings.
 */
const TIP = { round: 0.4, half: 0.455 } as const;
const POINTS: number = 2 * (HEIGHTS.length + 2);

/** An oval across a body that runs from behind to the front. All ways ahead and out are shares of the length, all ways aside of half the width. */
interface IOval {
  readonly ahead: number;
  /** Its outer and its inner side, or its side and its reflection where the body lies on the midline. */
  readonly aside: number;
  readonly inside: number;
  /** Its lower and its upper side. */
  readonly low: number;
  readonly high: number;
}
/**
 * The wing rises obliquely out of the cheek, is widest and highest at the alare and runs thinner into the side of the tip. Its free rim
 * is an arch from the cheek to the tip. It rises less to the front than the columella, so one hardly looks into the nose from before it.
 *
 * ESTIMATE: an angle of 75 degrees between both alaria at the tip, 80.9 +- 8.3 on women, and a wing 12 mm high on a nose 32.6 mm wide.
 * The lower controls locate the lining. The free edge rises over the chord from the insertion to the lobule.
 */
const WING: readonly IOval[] = [
  { ahead: -0.62, aside: 0.6, inside: 0.15, low: -0.036, high: -0.38 },
  { ahead: -0.36, aside: 0.88, inside: 0.26, low: -0.03, high: -0.55 },
  { ahead: HUMAN_ALARE.ahead, aside: 1, inside: 0.34, low: -0.022, high: -0.65 },
  { ahead: 0.2, aside: 0.88, inside: 0.32, low: -0.014, high: -0.62 },
  { ahead: 0.44, aside: 0.68, inside: 0.24, low: -0.012, high: -0.5 },
];
/**
 * Anterior wing transition station before the wing buries into the lobule (`high` is offset from `middleOut`,
 * the lobule equator, so the fading alar groove stays proportionate across upturned and flatter nasal tips).
 */
const WING_FRONT = { ahead: 0.6, aside: 0.518, inside: 0.22, low: -0.03, high: 0.055 } as const;
/** ESTIMATE: gentle arch rise above its chord so the outer alar rim stays round without a lower triangular pinch. */
const ARCH: number = 0.035;
/**
 * ESTIMATE: the free blade occupies half of the outer semiaxis.
 * Its returning quadrant is circular in millimetres, independent of
 * how high this section stands above the nasal base.
 */
const BLADE: number = 0.5;
const UPPER: number = 1.35;
const towards = (angle: number): AutoMovieVector2Tuple => [
  AutoMovieGeometryMath.cos(angle), AutoMovieGeometryMath.sin(angle),
];
// The station angles are independent of the person. Only the radii,
// blade thickness and nasal frame vary with the measurements.
const BEARINGS = Array.from({ length: POINTS }, (_, i) => towards(2 * Math.PI * i / POINTS));
const RIM = BEARINGS.map(([cos, sin], i): AutoMovieVector2Tuple =>
  i < POINTS / 2 ? [cos, sin] : [Math.sign(cos) * AutoMovieGeometryMath.pow(Math.abs(cos), UPPER), sin]);
// Leave the first span for the vertical wall and the last for the
// underside. The two tangencies belong to the same circular arc.
const QUADRANT = Array.from({ length: POINTS / 4 - 1 }, (_, i) =>
  towards(Math.PI / 2 * i / (POINTS / 4 - 2)));
/** Ways ahead at which the wing ends in the cheek and in the tip. */
const WING_ENDS: readonly [behind: number, front: number] = [-0.85, 0.82];
/**
 * Buried terminal of the alar wing inside the lobule, as shares of half-width and tip radius (`capAhead` caps the anterior pole).
 * ESTIMATE: crosses strictly inside the lobule (never tangentially grazing) across child and adult noses so no loose crumbs or sawtooth seams form.
 */
const WING_BURY = { aside: 0.26, inside: 0.08, low: 0.45, high: -0.2, ahead: 0.25, capAhead: 0.5 } as const;
/**
 * The columella runs from the lip to the tip. Its foot spreads under both nostrils into their sills, which lie higher than it.
 * Between them it takes the share of the width that `layHumanNose` leaves beside the nostrils. From the foot on its underside is the
 * line from the subnasale that touches the ball of the tip, so that both are one outline from the side. It ends inside that ball.
 */
const COLUMELLA_REAR: readonly IOval[] = [
  { ahead: -0.3, aside: 0.64, inside: -0.64, low: -0.04, high: -0.5 },
  { ahead: -0.1, aside: 0.5, inside: -0.5, low: -0.03, high: -0.5 },
  { ahead: 0.04, aside: 0.32, inside: -0.32, low: 0, high: -0.45 },
];
/**
 * ESTIMATE the soft edge beyond the measured septal support at a third
 * of the alar radius by the sill and a half radius under the lobule.
 * The paired cuts determine how much of this edge remains exposed.
 */
const COLUMELLA_FRONT = [
  { ahead: 0.24, flare: 1 / 3, high: -0.4 },
  { ahead: 0.44, flare: 1 / 2, high: -0.4 },
] as const;
const COLUMELLA_ENDS: readonly [behind: number, front: number] = [-0.5, 0.8];
/**
 * Buried terminal of the columella inside the tip ball, as shares of half-width and tip radius.
 * ESTIMATE: stays strictly inside the lobule across child and adult noses so the tip underside forms one smooth continuous curve without grazing seams.
 */
const COLUMELLA_BURY = { aside: 0.255, low: 0.2, ahead: 0.35 } as const;

interface IBridge {
  readonly breadth: number;
  readonly missed: (detail: string) => void;
}

type Nose = ReturnType<typeof partHumanNose>;
type IOpening = Pick<IHumanNose.INostril, "outer" | "profile">;
interface IPassage extends IOpening {
  readonly cut: IHumanSkinSketch;
}
type Openings = () => Readonly<Record<"left" | "right", IPassage>>;
type OpenNose = Nose & Readonly<Record<"nostril" | "nostril.right", IHumanSkinSketch>>;
type Course = Pick<Nose, "nose" | "noseWing" | "noseWing.right" | "columella">;

/** Draw one uninterrupted ridge and both passage walls for the shared head grid. */
export function drawHumanNose(
  nose: IHumanNose, openings: Openings | undefined, bridge: IBridge | undefined, drawing: "course",
): Course & Partial<Pick<OpenNose, "nostril" | "nostril.right">>;

/**
 * Draw the nose without its nostrils as the bodies that it is made of: the ridge from the root to the round of the tip, the left wing, and
 * the columella with the sills of the nostrils. The skin joins them, which leaves the grooves round the wing.
 */
export function drawHumanNose(nose: IHumanNose, openings?: undefined, bridge?: IBridge): Nose;
/** Fit the bridge first, then use each requested passage to constrain its own free wing. */
export function drawHumanNose(nose: IHumanNose, openings: Openings, bridge?: IBridge): OpenNose;
export function drawHumanNose(nose: IHumanNose, openings?: Openings, bridge?: IBridge, drawing?: "course"): Nose | OpenNose | Course {
  const { half, long, tip: [far, over], root: [root, top], slope, place, skin } = nose;
  const detail: number = Math.max(
    DETAIL_BOUNDS[0],
    Math.min(DETAIL_BOUNDS[1], DETAIL_SHARE * long),
  );
  const [round, wide]: [number, number] = [TIP.round * long, TIP.half * half];

  // The way straight ahead of the body on the frame of the nose, whose underside rises by the slope. The skin stands upright at the root.
  const upright: number = AutoMovieGeometryMath.atan2(slope, 1);
  const about = (
    [ahead, out]: AutoMovieVector2Tuple,
    size: number,
    angle: number,
  ): AutoMovieVector2Tuple => {
    const [on, down]: AutoMovieVector2Tuple = towards(angle);
    return [ahead + size * on, out + size * down];
  };
  const [ux, uy]: AutoMovieVector2Tuple = towards(upright);
  const middle: AutoMovieVector2Tuple = [far - round * ux, over - round * uy];
  const middleAhead: number = middle[0] / long;
  const middleOut: number = middle[1] / long;
  const poleOut: number = (middle[1] + round) / long;
  // The subnasale is the origin, and the tip lies one length ahead of it, so it is always outside the ball.
  const apart: number = AutoMovieGeometryMath.hypot(middleAhead, middleOut);
  const touching: number = AutoMovieGeometryMath.atan2(middleOut, middleAhead) +
    Math.PI / 2 - AutoMovieGeometryMath.acos(TIP.round / apart);
  const touch: number = Math.sqrt(apart * apart - TIP.round * TIP.round) * AutoMovieGeometryMath.cos(touching);
  const tangent = AutoMovieGeometryMath.tan(touching);
  /** Lower side at a way ahead: along the line as far as it touches the ball, and from there on the ball. */
  const underside = (ahead: number): number => {
    if (ahead <= touch) return ahead * tangent;
    const past: number = ahead - middleAhead;
    return middleOut + Math.sqrt(TIP.round * TIP.round - past * past);
  };
  const columellaTerminal: IOval = {
    ahead: middleAhead,
    aside: COLUMELLA_BURY.aside,
    inside: -COLUMELLA_BURY.aside,
    low: poleOut - COLUMELLA_BURY.low * TIP.round,
    high: middleOut,
  };
  // Read the tissue left outside the rotated opening. A nominal blade
  // radius can exceed the available wall when both diameters are given.
  let outer: number = -Infinity;
  for (const [, x] of nose.nostril.profile) outer = Math.max(outer, x);
  const radius: number = Math.max(0, half - nose.nostril.left - outer) / 2;
  const columellaOvals: readonly IOval[] = [
    ...COLUMELLA_REAR,
    ...COLUMELLA_FRONT.map(({ ahead, flare, high }): IOval => {
      const aside: number = (nose.septum + flare * radius) / half;
      return { ahead, aside, inside: -aside, low: underside(ahead), high };
    }),
    columellaTerminal,
  ];
  // Cross the alar wing cleanly inside the tip lobule past the anterior
  // fading groove at 0.60, keeping nonzero interior clearance from the lobule shell.
  const wingFront: IOval = {
    ahead: WING_FRONT.ahead,
    aside: WING_FRONT.aside,
    inside: WING_FRONT.inside,
    low: WING_FRONT.low,
    high: middleOut + WING_FRONT.high,
  };
  const wingTerminal: IOval = {
    ahead: middleAhead + WING_BURY.ahead * TIP.round,
    aside: WING_BURY.aside,
    inside: WING_BURY.inside,
    low: middleOut + WING_BURY.low * TIP.round,
    high: middleOut + WING_BURY.high * TIP.round,
  };
  const [dx, dy]: [number, number] = [root - middle[0], top - middle[1]];
  const chordSq: number = dx * dx + dy * dy;
  const denom: number = 2 * (round - (dx * ux + dy * uy));
  const maxRoot: number = denom > 0 && chordSq > round * round
    ? (chordSq - round * round) / denom
    : 0;
  const rootRadius: number = Math.min(
    ROOT_SHARE * Math.sqrt(chordSq),
    ROOT_LIMIT * maxRoot,
  );
  const before: AutoMovieVector2Tuple = [root + rootRadius * ux, top + rootRadius * uy];
  // One line touches the bend before the root and the round of the tip, the one from behind it and the other from before it.
  const [run, fall]: [number, number] = [
    before[0] - middle[0],
    before[1] - middle[1],
  ];
  const span: number = AutoMovieGeometryMath.hypot(run, fall);
  const lean: number = AutoMovieGeometryMath.atan2(fall, run) +
    AutoMovieGeometryMath.acos(span > 0 ? Math.min(1, (rootRadius + round) / span) : 1);
  const [from, to]: [AutoMovieVector2Tuple, AutoMovieVector2Tuple] = [
    about(before, -rootRadius, lean),
    about(middle, round, lean),
  ];
  /** The line of the ridge from the root to the round of the tip: ahead and out. */
  // Divide the straight ridge at the observed foot of the nasal wall.
  // Both halves keep the same number of intervals and the tangent
  // sections of the root and lobule stay in their original places.
  const bridgeLevel: number | undefined = bridge && nose.wall?.at(-1)?.[0];
  const pin: number | undefined = bridgeLevel !== undefined && bridgeLevel > from[1] && bridgeLevel < to[1]
    ? (bridgeLevel - from[1]) / (to[1] - from[1])
    : undefined;
  if (bridge && pin === undefined)
    bridge.missed(`The projected foot lies outside the straight ridge from ${from[1]} to ${to[1]} mm. Kept the cheek support and the tangent sections.`);
  const straight = (t: number): AutoMovieVector2Tuple => {
    const share: number = pin === undefined ? t : t <= 0.5 ? 2 * t * pin : pin + (2 * t - 1) * (1 - pin);
    return [
      from[0] + share * (to[0] - from[0]),
      pin !== undefined && t === 0.5 ? bridgeLevel! : from[1] + share * (to[1] - from[1]),
    ];
  };
  // A root with no room for a bend still has a straight bridge.
  // Spread the same sections from the root to the tangent instead
  // of collapsing the first three sections onto one station.
  const ridges: readonly AutoMovieVector2Tuple[] = rootRadius === 0 || lean === upright
    ? Array.from({ length: BEND.length + LINE.length }, (_, i) => straight(i / (BEND.length + LINE.length)))
    : [
      ...BEND.map((share) => about(before, -rootRadius, upright + share * (lean - upright))),
      ...LINE.map(straight),
    ];
  const down: number = middle[1] - top;

  // The bony wall has a separate breadth from the alae. Draw it on
  // the side of the nasal frame and read it at the dorsal sections.
  // Where the projected orbit doubles back there is no single-valued
  // guide and the transverse sections retain their anatomical prior.
  const wall = nose.wall;
  const rail = wall && wall.every(([level], i) => i === 0 || level > wall[i - 1]![0])
    ? new AutoMovieGeometryPchip64(wall.map(([level]) => level), wall.map(([, width]) => width))
    : undefined;
  const read = (at: number): ISection => {
    const level = AutoMovieGeometryMath.clamp(at, 0, 1);
    const profile = PROFILE.at(level);
    const base = profile[0]!;
    const crest = profile[1]!;
    const tip = profile[2]!;
    if (!rail || !wall || tip === 1) return { at: level, base, crest, tip };
    const out = top + down * level;
    const start = wall[0]![0];
    const end = wall.at(-1)![0];
    const breadth = rail.at(AutoMovieGeometryMath.clamp(out, start, end)) / half;
    // Leave the brow and the turning lobule unchanged. The foot
    // must lie beyond the tangent of the lobule wherever it is used.
    const hold = AutoMovieGeometryUnitStepOperations.smoothstepBetween(top, Math.max(start, top + OVER * down), out) *
      (1 - AutoMovieGeometryUnitStepOperations.smoothstepBetween(Math.min(end, middle[1] - OVER * down), middle[1], out));
    const fitted = base + hold * (breadth - base);
    if (tip > 0 && fitted <= TIP.half) return { at: level, base, crest, tip };
    return { at: level, base: fitted, crest: crest * fitted / base, tip };
  };
  /** One half of a section from the ridge round the left side to the midline inside the head. The tip in it has that share of its size. */
  const across = (
    [ridge, level]: AutoMovieVector2Tuple,
    { base, crest, tip }: ISection,
    size: number = 1,
    median?: number,
  ): AutoMovieVector2Tuple[] => {
    const [foot, own]: [number, number] = [base * half, crest * half];
    const measured: boolean = pin !== undefined && level === bridgeLevel;
    const support = skin(foot, level);
    const cheek: number = Math.min(ridge - LEAST * long, support);
    if (measured && cheek !== support)
      bridge!.missed(`The cheek reaches ${support} mm ahead at the measured foot. The ridge leaves room for ${cheek} mm.`);
    const high: number = ridge - cheek;
    const buried = UNDER * long;
    const width: (under: number) => number =
      prepareHumanNoseWall(high, foot, own, tip, size * round, size * wide, buried);
    const last = width(high + buried);
    const beside = skin(last, level);
    // The buried continuation in prepareHumanNoseWall widens by
    // run = buried * tangent / (1 + tangent). Its tangent vector
    // at the foot is therefore (run, buried - run) in left/depth.
    // Compare it to the cheek secant by cross product over dot product.
    const run = last - foot;
    // Estimate the tangent at the shared foot from the two adjacent
    // cheek spans. A local maximum or minimum has a horizontal tangent.
    const medianSkin = median ?? skin(0, level);
    const drop = run > 0 ? Math.max(0, -run * AutoMovieGeometryPchip64.slopes(
      [0, foot, last], [medianSkin, support, beside],
    )[1]!) : 0;
    const depth = buried - run;
    const turn = run > 0 ? run * (depth - drop) / (run * run + depth * drop) : 0;
    const wall = AutoMovieGeometryUnitStepOperations.smoothstepBetween(...RETURN.turn, turn) * (1 - AutoMovieGeometryUnitStepOperations.smoothstep(tip)) *
      AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, high, ridge - support);
    const side = HEIGHTS.map(([height, station]): AutoMovieVector2Tuple => {
      const ordinary = (1 - height) * (high + buried);
      const anchored = high - station * (station < 0 ? buried : high);
      // Keep a column exactly at the caliper on the measured section.
      const under = measured ? anchored : ordinary + wall * (anchored - ordinary);
      const left = height === 0 ? last : width(under);
      if (wall === 0) return [left, ridge - under];
      // Reduce the signed gap without moving the intersection. A (1 - t)^3
      // weight matches the cheek tangent at the foot (t = 0) and joins the
      // upper hyperbola C2-smoothly at t = 1, cutting mid-wall steepening
      // from smoothstep's -0.6875 derivative overshoot to -0.25.
      const distance = under - high;
      const span = distance < 0 ? RETURN.wall * high : buried;
      const gap = distance - (left - foot) * drop / run;
      const remain = Math.max(0, 1 - Math.abs(distance) / span);
      const shift = RETURN.share * wall * gap * remain * remain * remain;
      return [left, ridge - under + shift];
    });
    const back: number = medianSkin - BEHIND.middle * long;
    return [
      ...side,
      [0.95 * last, beside - BEHIND.beside * long],
      [0.5 * last, back],
      [0, back],
    ];
  };
  /**
   * One half of a section of the tip. The walls and the cheek behind them draw in evenly to the ball of the tip on its way round, so that
   * no two sections lie farther apart behind than in front and the outline turns evenly.
   */
  const turned = (angle: number): IHumanNasalSection => {
    const [size, out]: AutoMovieVector2Tuple = towards(angle);
    const ridge: AutoMovieVector2Tuple = [middle[0] + round * size, middle[1] + round * out];
    const free: number = AutoMovieGeometryUnitStepOperations.smoothstepBetween(lean, FREE, angle);
    const points: number = HEIGHTS.length + 2;
    const wall = free === 1
      ? undefined
      : across(ridge, read(Math.min(1, (ridge[1] - top) / down)), size);
    const profile = Array.from({ length: points + 1 }, (_, i): AutoMovieVector2Tuple => {
      const [on, left]: AutoMovieVector2Tuple = BEARINGS[i]!;
      const ball: AutoMovieVector2Tuple = [
        wide * size * left,
        middle[0] + round * size * on,
      ];
      if (!wall) return ball;
      const point = wall[i]!;
      const mix = (axis: 0 | 1): number => point[axis] + free * (ball[axis] - point[axis]);
      return [mix(0), mix(1)];
    });
    return section(ridge[1], profile);
  };
  /** Where the body starts under the skin between the brows. */
  const start: number = top - OVER * down;
  const rootSkin: number = skin(0, start);

  // The underside tilts with the person's nose. Read the arch in
  // world height, then lift along the section so it stays in its plane.
  const insertion = WING[1]!;
  const heightOf = ({ ahead, low }: IOval): number => place(0, ahead * long, low * long)[1];
  const rear = heightOf(insertion);
  const rise = heightOf(wingFront) - rear;
  const arch = (row: IOval, blade: number): number => {
    const t = (row.ahead - insertion.ahead) / (wingFront.ahead - insertion.ahead);
    if (t <= 0 || t >= 1 || blade <= 0 || nose.out[1] >= 0) return 0;
    const height = rear + rise * t + 4 * ARCH * blade * t * (1 - t);
    // The correction below varies as the square of the way down.
    // Half a semiaxis bounds its derivative by the original descent.
    return Math.min(long * (row.low - row.high) / 4, Math.max(0, height - heightOf(row)) / -nose.out[1]);
  };
  const oval = (
    { ahead: on, aside, inside, low, high }: IOval,
    contour: readonly AutoMovieVector2Tuple[],
    lift: number,
    outer: number,
  ): IHumanNasalSection => {
    const centre = (aside + inside) / 2;
    const width = (aside - inside) / 2;
    const middle = (low + high) / 2;
    const depth = (low - high) / 2;
    const ahead = on * long;
    const radius = Math.min(BLADE * half * width, 0.8 * long * depth);
    // The widest point is measured independently of the upper groove
    // and the underside. Return to both with zero displacement and
    // slope, keeping the entire medial wall on its original course.
    const shift = contour === RIM && on === HUMAN_ALARE.ahead ? HUMAN_ALARE.out - middle : 0;
    const profile = contour.map(([left, out], i): AutoMovieVector2Tuple => {
      const arc = contour === RIM ? QUADRANT[i - 1] : undefined;
      if (arc) {
        left = 1 - radius * (1 - arc[0]) / (half * width);
        out = 1 - radius * (1 - arc[1]) / (long * depth);
      }
      const x = half * (centre + width * left);
      const support = shift * AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, 1, left) * AutoMovieGeometryUnitStepOperations.smoothstepBetween(1, 0, Math.abs(out));
      const down = long * (middle + depth * out + support);
      // Leave the opening and its lining alone. Blend the arch smoothly across the full
      // outer alar blade so the free rim curves continuously without a lateral hook or notch.
      const raised = lift > 0 && out > 0 && x > outer
        ? lift * out * out * AutoMovieGeometryUnitStepOperations.smoothstepBetween(outer, half, x)
        : 0;
      return [x, down - raised];
    });
    return { level: ahead, profile };
  };
  const body = (
    ovals: readonly IOval[],
    ends: readonly [behind: number, front: number],
    contour: readonly AutoMovieVector2Tuple[],
    outer: number = half,
  ): Parameters<typeof partHumanNose>[6] => ({
    sections: ovals.map((one) => oval(
      one, one === wingTerminal ? BEARINGS : contour,
      contour === RIM ? arch(one, half - outer) : 0,
      outer,
    )),
    ends: [ends[0] * long, ends[1] * long],
  });
  // On an upturned nose the terminal can pass the nominal cap.
  // Keep the cap inside the ball and strictly ahead of its last
  // section. Keep half of the available burial for the closing fan.
  const cap = (terminal: number, nominal: number, radiusShare: number): number => {
    const limit: number = middleAhead + radiusShare * TIP.round;
    return Math.min(limit, Math.max(nominal, (terminal + limit) / 2));
  };
  const ridge = [
    section(start, across([rootSkin - LEAST * long / 2, start], RIDGE[0]!, 1, rootSkin)),
    ...ridges.map((point) => {
      const shape: ISection = read(Math.min(1, (point[1] - top) / down));
      if (pin === undefined || point[1] !== bridgeLevel) return section(point[1], across(point, shape));
      const base: number = bridge!.breadth / (2 * half);
      // A tip tangent needs a foot wider than the lobule. On a narrow
      // measured bridge use the hyperbolic wall up to this station.
      return section(point[1], across(point, {
        ...shape, base, crest: shape.crest * base / shape.base,
        tip: base > TIP.half ? shape.tip : 0,
      }));
    }),
  ];
  // Preserve the actual forward pole of the lobule. The angular
  // steps on each side meet there without moving either tangency.
  const tip = Array.from({ length: TURN + 1 }, (_, i) => {
    const t = i / TURN;
    if (upright <= lean || upright >= LOWEST) return turned(lean + t * (LOWEST - lean));
    return turned(t < 0.5 ? lean + 2 * t * (upright - lean) : upright + (2 * t - 1) * (LOWEST - upright));
  });
  const pair = openings?.();
  const left: IOpening = pair?.left ?? nose.nostril;
  const wing = ({ outer, profile }: IOpening): Parameters<typeof partHumanNose>[7] => {
    const blade = prepareHumanAlarBlade(nose, profile);
    // Carry the wall around the opening up to the anterior groove.
    // Release it into the lobule with zero slope at the buried end.
    const ovals: IOval[] = [...WING, wingFront].map((row) => {
      const reach = blade(row.ahead * long) / half;
      if (reach <= row.aside) return row;
      const hold = AutoMovieGeometryUnitStepOperations.smoothstepBetween(wingTerminal.ahead, WING.at(-1)!.ahead, row.ahead);
      return { ...row, aside: row.aside + hold * (reach - row.aside) };
    });
    return body(
      [...ovals, wingTerminal],
      [WING_ENDS[0], cap(wingTerminal.ahead, WING_ENDS[1], WING_BURY.capAhead)],
      RIM,
      outer,
    );
  };
  const right = pair?.right;
  const unequal = right && (right.outer !== left.outer ||
    right.profile.length !== left.profile.length ||
    (right.profile !== left.profile && right.profile.some(([y, x], i) =>
      y !== left.profile[i]![0] || x !== left.profile[i]![1])));
  const septum = body(
    columellaOvals, [COLUMELLA_ENDS[0], cap(middleAhead, COLUMELLA_ENDS[1], COLUMELLA_BURY.ahead)], BEARINGS,
  );
  // The sill and the terminal buried in the lobule stay fixed.
  const sections = septum.sections.map((section, i) =>
    i < COLUMELLA_REAR.length || i === septum.sections.length - 1
      ? section
      : fitHumanSeptum(nose, section, left.profile, right?.profile ?? left.profile));
  const startPoint: AutoMovieVector2Tuple = [root - BEHIND.middle * long / 2, top - 2 * OVER * down];
  const endPoint: AutoMovieVector2Tuple = [middle[0], middle[1] + round];
  const course = [
    nose, detail, ridge, tip,
    startPoint, endPoint,
    { ...septum, sections },
    wing(left),
    right && unequal ? wing(right) : undefined,
  ] as const;
  return {
    ...(drawing ? partHumanNose(...course, drawing) : partHumanNose(...course)),
    ...(pair && { nostril: pair.left.cut, "nostril.right": pair.right.cut }),
  };
}

/** Close the two halves at their common crest and buried median. */
function section(level: number, half: readonly AutoMovieVector2Tuple[]): IHumanNasalSection {
  const other = half.slice(1, -1).reverse().map(([left, ahead]): AutoMovieVector2Tuple => [-left, ahead]);
  return { level, profile: [...half, ...other] };
}
