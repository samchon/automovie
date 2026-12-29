import { AutoMovieGeometryMath, AutoMovieGeometryUnitStepOperations as U } from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { reflectHumanPoint } from "../reflectHumanPoint";
import type { IHumanNose } from "./IHumanNose";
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
/** Steps of equal angle from the end of that line round the tip to its lowest section, which lies so many radians under its middle. */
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
const POINTS: number = 24;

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
  { ahead: -0.62, aside: 0.6, inside: 0.15, low: -0.04, high: -0.38 },
  { ahead: -0.36, aside: 0.88, inside: 0.26, low: -0.042, high: -0.55 },
  { ahead: -0.06, aside: 1, inside: 0.34, low: -0.025, high: -0.65 },
  { ahead: 0.2, aside: 0.88, inside: 0.32, low: 0.015, high: -0.62 },
  { ahead: 0.44, aside: 0.68, inside: 0.24, low: 0.025, high: -0.5 },
];
/**
 * Anterior wing transition station before the wing buries into the lobule (`high` is offset from `middleOut`,
 * the lobule equator, so the fading alar groove stays proportionate across upturned and flatter nasal tips).
 */
const WING_FRONT = { ahead: 0.6, aside: 0.518, inside: 0.22, low: -0.02, high: 0.055 } as const;
/** ESTIMATE: the arch rises by up to one fifth of the available blade breadth above its chord. */
const ARCH: number = 0.2;
/** Powers of its section: under the middle it is a rim round by about half its thickness beside the nostril, and upwards it thins out into the wall. */
const RIM: readonly [under: number, upper: number] = [0.72, 1.35];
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
 * Its sections between the nostrils, whose lower side follows from that line. It tapers smoothly
 * from its sill foot into the rounded infratip lobule without a step.
 */
const COLUMELLA_FRONT: readonly Omit<IOval, "low">[] = [
  { ahead: 0.24, aside: 0.26, inside: -0.26, high: -0.4 },
  { ahead: 0.44, aside: 0.28, inside: -0.28, high: -0.4 },
];
/** Superellipse powers of exposed columella sections: smooth elliptic arch transitioning continuously into the lobule. */
const COLUMELLA_ROUND: readonly [under: number, upper: number] = [1, 1];
const COLUMELLA_ENDS: readonly [behind: number, front: number] = [-0.5, 0.8];
/**
 * Buried terminal of the columella inside the tip ball, as shares of half-width and tip radius.
 * ESTIMATE: stays strictly inside the lobule across child and adult noses so the tip underside forms one smooth continuous curve without grazing seams.
 */
const COLUMELLA_BURY = { aside: 0.255, low: 0.2, ahead: 0.35 } as const;

/**
 * Draw the nose without its nostrils as the bodies that it is made of: the ridge from the root to the round of the tip, the left wing, and
 * the columella with the sills of the nostrils. The skin joins them, which leaves the grooves round the wing.
 */
export function drawHumanNose(
  nose: IHumanNose,
): Readonly<Record<"nose" | "noseWing" | "columella", IHumanSkinSketch>> {
  const { half, long, tip: [far, over], root: [root, top], slope, place, skin } = nose;
  const detail: number = Math.max(
    DETAIL_BOUNDS[0],
    Math.min(DETAIL_BOUNDS[1], DETAIL_SHARE * long),
  );
  const [round, wide]: [number, number] = [TIP.round * long, TIP.half * half];

  // The way straight ahead of the body on the frame of the nose, whose underside rises by the slope. The skin stands upright at the root.
  const upright: number = AutoMovieGeometryMath.atan2(slope, 1);
  const towards = (angle: number): AutoMovieVector2Tuple => [
    AutoMovieGeometryMath.cos(angle),
    AutoMovieGeometryMath.sin(angle),
  ];
  const about = (
    [ahead, out]: AutoMovieVector2Tuple,
    size: number,
    angle: number,
  ): AutoMovieVector2Tuple => {
    const [on, down]: AutoMovieVector2Tuple = towards(angle);
    return [ahead + size * on, out + size * down];
  };
  const middle: AutoMovieVector2Tuple = about([far, over], -round, upright);
  const middleAhead: number = middle[0] / long;
  const middleOut: number = middle[1] / long;
  const poleOut: number = (middle[1] + round) / long;
  // The subnasale is the origin, and the tip lies one length ahead of it, so it is always outside the ball.
  const apart: number = AutoMovieGeometryMath.hypot(middleAhead, middleOut);
  const touching: number = AutoMovieGeometryMath.atan2(middleOut, middleAhead) +
    Math.PI / 2 - AutoMovieGeometryMath.acos(TIP.round / apart);
  const touch: number = Math.sqrt(apart * apart - TIP.round * TIP.round) * AutoMovieGeometryMath.cos(touching);
  /** Lower side at a way ahead: along the line as far as it touches the ball, and from there on the ball. */
  const underside = (ahead: number): number => {
    if (ahead <= touch) return ahead * AutoMovieGeometryMath.tan(touching);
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
  const columellaOvals: readonly IOval[] = [
    ...COLUMELLA_REAR,
    ...COLUMELLA_FRONT.map((one): IOval => ({ ...one, low: underside(one.ahead) })),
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
  const [ux, uy]: AutoMovieVector2Tuple = towards(upright);
  const chordSq: number = dx * dx + dy * dy;
  const denom: number = 2 * (round - (dx * ux + dy * uy));
  const maxRoot: number = denom > 0 && chordSq > round * round
    ? (chordSq - round * round) / denom
    : 0;
  const rootRadius: number = Math.min(
    ROOT_SHARE * Math.sqrt(chordSq),
    ROOT_LIMIT * maxRoot,
  );
  const before: AutoMovieVector2Tuple = about([root, top], rootRadius, upright);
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
  const ridges: readonly AutoMovieVector2Tuple[] = [
    ...BEND.map((share) => about(before, -rootRadius, upright + share * (lean - upright))),
    ...LINE.map((share): AutoMovieVector2Tuple => [from[0] + share * (to[0] - from[0]), from[1] + share * (to[1] - from[1])]),
  ];
  const down: number = middle[1] - top;

  const read = (at: number): ISection => {
    const next: number = Math.max(
      1,
      RIDGE.findIndex((section) => section.at >= at),
    );
    const [a, b]: [ISection, ISection] = [RIDGE[next - 1]!, RIDGE[next]!];
    const share: number = Math.max(0, (at - a.at) / (b.at - a.at));
    const mix = (key: keyof ISection): number => a[key] +
      share * (b[key] -
      a[key]);
    return { at, base: mix("base"), crest: mix("crest"), tip: mix("tip") };
  };
  /** One half of a section from the ridge round the left side to the midline inside the head. The tip in it has that share of its size. */
  const across = (
    [ridge, level]: AutoMovieVector2Tuple,
    { base, crest, tip }: ISection,
    size: number = 1,
  ): AutoMovieVector3Tuple[] => {
    const [foot, own]: [number, number] = [base * half, crest * half];
    const support = skin(foot, level);
    const cheek: number = Math.min(ridge - LEAST * long, support);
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
    const drop = Math.max(0, support - beside);
    const depth = buried - run;
    const turn = run > 0 ? run * (depth - drop) / (run * run + depth * drop) : 0;
    const wall = U.smoothstepBetween(...RETURN.turn, turn) * (1 - U.smoothstep(tip)) *
      U.smoothstepBetween(0, high, ridge - support);
    const side = HEIGHTS.map(([height, station]) => {
      const ordinary = (1 - height) * (high + buried);
      const anchored = high - station * (station < 0 ? buried : high);
      const under = ordinary + wall * (anchored - ordinary);
      const left = height === 0 ? last : width(under);
      if (wall === 0) return place(left, ridge - under, level);
      // Reduce the signed gap without moving the intersection. A (1 - t)^3
      // weight matches the cheek tangent at the foot (t = 0) and joins the
      // upper hyperbola C2-smoothly at t = 1, cutting mid-wall steepening
      // from smoothstep's -0.6875 derivative overshoot to -0.25.
      const distance = under - high;
      const span = distance < 0 ? RETURN.wall * high : buried;
      const gap = distance - (left - foot) * drop / run;
      const remain = Math.max(0, 1 - Math.abs(distance) / span);
      const shift = RETURN.share * wall * gap * remain * remain * remain;
      return place(left, ridge - under + shift, level);
    });
    const back: number = skin(0, level) - BEHIND.middle * long;
    return [
      ...side,
      place(0.95 * last, beside - BEHIND.beside * long, level),
      place(0.5 * last, back, level),
      place(0, back, level),
    ];
  };
  /**
   * One half of a section of the tip. The walls and the cheek behind them draw in evenly to the ball of the tip on its way round, so that
   * no two sections lie farther apart behind than in front and the outline turns evenly.
   */
  const turned = (angle: number): AutoMovieVector3Tuple[] => {
    const [size, out]: AutoMovieVector2Tuple = towards(angle);
    const ridge: AutoMovieVector2Tuple = about(middle, round, angle);
    const free: number = Math.min(1, (angle - lean) / (FREE - lean));
    const points: number = HEIGHTS.length + 2;
    const wall = free === 1
      ? undefined
      : across(ridge, read(Math.min(1, (ridge[1] - top) / down)), size);
    return Array.from({ length: points + 1 }, (_, i): AutoMovieVector3Tuple => {
      const [on, left]: AutoMovieVector2Tuple = towards(Math.PI * i / points);
      const ball: AutoMovieVector3Tuple = place(
        wide * size * left,
        middle[0] + round * size * on,
        middle[1] + round * out,
      );
      if (!wall) return ball;
      const point: AutoMovieVector3Tuple = wall[i]!;
      const mix = (axis: 0 | 1 | 2): number => point[axis] + free * (ball[axis] - point[axis]);
      return [mix(0), mix(1), mix(2)];
    });
  };
  /** Where the body starts under the skin between the brows. */
  const start: number = top - OVER * down;

  // The underside tilts with the person's nose. Read the arch in
  // world height, then lift along the section so it stays in its plane.
  const insertion = WING[1]!;
  const heightOf = ({ ahead, low }: IOval): number => place(0, ahead * long, low * long)[1];
  const rear = heightOf(insertion);
  const rise = heightOf(wingFront) - rear;
  const blade = half - nose.nostril.outer;
  const arch = (row: IOval): number => {
    const t = (row.ahead - insertion.ahead) / (wingFront.ahead - insertion.ahead);
    if (t <= 0 || t >= 1 || blade <= 0 || nose.out[1] >= 0) return 0;
    const height = rear + rise * t + 4 * ARCH * blade * t * (1 - t);
    // The correction below varies as the square of the way down.
    // Half a semiaxis bounds its derivative by the original descent.
    return Math.min(long * (row.low - row.high) / 4, Math.max(0, height - heightOf(row)) / -nose.out[1]);
  };
  const oval = (
    { ahead: on, aside, inside, low, high }: IOval,
    [under, upper]: readonly [number, number],
    lift: number,
  ): AutoMovieVector3Tuple[] => Array.from({ length: POINTS }, (_, i) => {
    const [cos, sin]: AutoMovieVector2Tuple = towards(2 * Math.PI * i / POINTS);
    const bent = (way: number, power: number): number => Math.sign(way) * AutoMovieGeometryMath.pow(Math.abs(way), power);
    const [left, out]: [number, number] = i < POINTS / 2
      ? [bent(cos, under), bent(sin, under)]
      : [bent(cos, upper), sin];
    const x = half * ((aside + inside) / 2 + (aside - inside) / 2 * left);
    const down = long * ((low + high) / 2 + (low - high) / 2 * out);
    // Leave the opening and its lining alone. The free half of the
    // blade carries the arch, fading tangentially to the widest point.
    const raised = lift > 0 && out > 0 && x > nose.nostril.outer
      ? lift * out * out * U.smoothstepBetween(nose.nostril.outer, half - blade / 2, x)
      : 0;
    return place(x, on * long, down - raised);
  });
  const body = (
    ovals: readonly IOval[],
    ends: readonly [behind: number, front: number],
    power: readonly [number, number],
  ): IHumanSkinSketch => {
    const end = (
      { aside, inside, low, high }: IOval,
      on: number,
    ): AutoMovieVector3Tuple => place(
      half * (aside + inside) / 2,
      on * long,
      long * (low + high) / 2,
    );
    return {
      detail,
      rows: ovals.map((one) => oval(
        one, one === wingTerminal || one === columellaTerminal ? [1, 1] : power,
        power === RIM ? arch(one) : 0,
      )),
      start: end(ovals[0]!, ends[0]),
      end: end(ovals.at(-1)!, ends[1]),
    };
  };
  const tipCapAhead: number = middleAhead + COLUMELLA_BURY.ahead * TIP.round;
  return {
    nose: {
      detail, half,
      rows: [
        across([skin(0, start) - LEAST * long / 2, start], RIDGE[0]!), ...ridges.map((
          point,
        ) => across(point, read(Math.min(1, (point[1] - top) / down)))),
        ...Array.from({ length: TURN + 1 }, (_, i) => turned(lean + i / TURN * (LOWEST - lean))),
      ].map((points) => [...points, ...points.slice(1, -1).reverse().map(reflectHumanPoint)]),
      start: place(0, root - BEHIND.middle * long / 2, top - 2 * OVER * down),
      end: place(0, middle[0], middle[1] + round),
    },
    noseWing: body(
      [...WING, wingFront, wingTerminal],
      [WING_ENDS[0], Math.min(WING_ENDS[1], middleAhead + WING_BURY.capAhead * TIP.round)],
      RIM,
    ),
    columella: body(columellaOvals, [COLUMELLA_ENDS[0], Math.min(COLUMELLA_ENDS[1], tipCapAhead)], COLUMELLA_ROUND),
  };
}
