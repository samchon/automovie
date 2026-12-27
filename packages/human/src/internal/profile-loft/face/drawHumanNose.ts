import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { reflectHumanPoint } from "../reflectHumanPoint";
import type { IHumanNose } from "./IHumanNose";
import { prepareHumanNoseWall } from "./prepareHumanNoseWall";

/** Finest cell as a share of the way from the subnasale to the tip, 0.7 mm at 19.7 mm. */
const DETAIL_SHARE: number = 0.035;
const DETAIL_BOUNDS: readonly [min: number, max: number] = [0.5, 0.9];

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
  { at: 0, base: 0.58, crest: 0.3, tip: 0 },
  { at: 0.1, base: 0.61, crest: 0.28, tip: 0 },
  { at: 0.25, base: 0.7, crest: 0.26, tip: 0 },
  { at: 0.48, base: 0.8, crest: 0.25, tip: 0 },
  { at: 0.7, base: 0.88, crest: 0.52, tip: 0.2 },
  { at: 0.85, base: 0.93, crest: 0.68, tip: 0.6 },
  { at: 1, base: 0.94, crest: 0.55, tip: 1 },
];
/** Millimetres of the radius in which the forehead goes over into the ridge under the root. ESTIMATE: the bend between both looks round on a face. */
const ROOT: number = 11;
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
/** Heights of a section over its foot at which its points lie. */
const HEIGHTS: readonly number[] = [
  1, 0.985, 0.93, 0.83, 0.7, 0.54, 0.38, 0.23, 0.1, 0,
];
/** The foot lies so far under the skin of the face that the side crosses it steeply, and the body still deeper beside the midline and on it. Shares of the length. */
const UNDER: number = 0.2;
const BEHIND = { beside: 0.35, middle: 0.5 } as const;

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
 * ESTIMATE: an angle of 75 degrees between both alaria at the tip, 80.9 +- 8.3 on women, a wing 12 mm high on a nose 32.6 mm wide, and a
 * rim 1.5 mm over the subnasale at the widest place, over which the columella shows by as much from the side.
 */
const WING: readonly IOval[] = [
  { ahead: -0.62, aside: 0.6, inside: 0.15, low: -0.06, high: -0.38 },
  { ahead: -0.36, aside: 0.88, inside: 0.26, low: -0.065, high: -0.55 },
  { ahead: -0.06, aside: 1, inside: 0.34, low: -0.055, high: -0.65 },
  { ahead: 0.2, aside: 0.88, inside: 0.32, low: -0.015, high: -0.62 },
  { ahead: 0.44, aside: 0.68, inside: 0.25, low: 0.005, high: -0.5 },
];
/** Powers of its section: under the middle it is a rim round by about half its thickness beside the nostril, and upwards it thins out into the wall. */
const RIM: readonly [under: number, upper: number] = [0.72, 1.35];
/** Ways ahead at which the wing ends in the cheek and in the tip. */
const WING_ENDS: readonly [behind: number, front: number] = [-0.85, 0.82];
/** Inner edge and estimated centre height where the alar rim reaches the lobule. */
const RIM_END = { inside: 0.08, out: -0.2 } as const;
/**
 * The columella runs from the lip to the tip. Its foot spreads under both nostrils into their sills, which lie higher than it.
 * Between them it takes the share of the width that `layHumanNose` leaves beside the nostrils. Its front end lies inside the ball of the
 * tip, whose underside it touches, so that neither ends in a step.
 */
const COLUMELLA: readonly IOval[] = [
  { ahead: -0.3, aside: 0.72, inside: -0.72, low: -0.04, high: -0.5 },
  { ahead: -0.1, aside: 0.64, inside: -0.64, low: -0.03, high: -0.5 },
  { ahead: 0.04, aside: 0.38, inside: -0.38, low: 0, high: -0.45 },
  { ahead: 0.22, aside: 0.24, inside: -0.24, low: 0.015, high: -0.4 },
  { ahead: 0.44, aside: 0.27, inside: -0.27, low: 0.02, high: -0.4 },
];
const COLUMELLA_ENDS: readonly [behind: number, front: number] = [-0.5, 0.8];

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
  // The medial crura diverge into the tip. At its equator the last
  // column section touches the inferior pole. Halving the height
  // requires scaling its width by sqrt(1/2) for the same curvature
  // there (the transverse radius of curvature is width² / height).
  const dome: IOval = {
    ahead: middle[0] / long, aside: TIP.half * Math.SQRT1_2, inside: -TIP.half * Math.SQRT1_2,
    low: (middle[1] + round) / long, high: middle[1] / long,
  };
  // In the unit section of the lobule, keep the direction n to the
  // estimated wing centre and its inner edge. The circle (1-q)n + q u
  // touches the lobule at n. Using the original meridian u keeps the
  // outer, inferior and inner rails in phase with the preceding rim.
  const inner: number = RIM_END.inside / TIP.half;
  const x: number = (1 + inner) / 2;
  const y: number = (RIM_END.out - dome.high) / TIP.round;
  const distance: number = AutoMovieGeometryMath.hypot(x, y);
  const q: number = (x - inner * distance) / (x + distance);
  const centre: number = dome.high + TIP.round * (1 - q) * y / distance;
  const wing: IOval = {
    ahead: dome.ahead, aside: RIM_END.inside + 2 * q * TIP.half, inside: RIM_END.inside,
    low: centre + q * TIP.round, high: centre - q * TIP.round,
  };
  const before: AutoMovieVector2Tuple = about([root, top], ROOT, upright);
  // One line touches the bend before the root and the round of the tip, the one from behind it and the other from before it.
  const [run, fall]: [number, number] = [
    before[0] - middle[0],
    before[1] - middle[1],
  ];
  const lean: number = AutoMovieGeometryMath.atan2(fall, run) +
    AutoMovieGeometryMath.acos((ROOT + round) / AutoMovieGeometryMath.hypot(run, fall));
  const [from, to]: [AutoMovieVector2Tuple, AutoMovieVector2Tuple] = [
    about(before, -ROOT, lean),
    about(middle, round, lean),
  ];
  /** The line of the ridge from the root to the round of the tip: ahead and out. */
  const ridges: readonly AutoMovieVector2Tuple[] = [
    ...BEND.map((share) => about(before, -ROOT, upright + share * (lean - upright))),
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
    const cheek: number = Math.min(ridge - LEAST * long, skin(foot, level));
    const high: number = ridge - cheek;
    const width: (under: number) => number =
      prepareHumanNoseWall(high, foot, own, tip, size * round, size * wide, UNDER * long);
    const side = HEIGHTS.map((
      height,
    ): readonly [left: number, ahead: number] => {
      const under: number = (1 - height) * (high + UNDER * long);
      return [width(under), ridge - under];
    });
    const [last] = side.at(-1)!;
    const back: number = skin(0, level) - BEHIND.middle * long;
    return [
      ...side.map(([left, on]) => place(left, on, level)),
      place(0.95 * last, skin(last, level) - BEHIND.beside * long, level),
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

  const oval = (
    { ahead: on, aside, inside, low, high }: IOval,
    [under, upper]: readonly [number, number],
  ): AutoMovieVector3Tuple[] => Array.from({ length: POINTS }, (_, i) => {
    const [cos, sin]: AutoMovieVector2Tuple = towards(2 * Math.PI * i / POINTS);
    const bent = (way: number, power: number): number => Math.sign(way) * AutoMovieGeometryMath.pow(Math.abs(way), power);
    const [left, out]: [number, number] = i < POINTS / 2
      ? [bent(cos, under), bent(sin, under)]
      : [bent(cos, upper), sin];
    return place(
      half * ((aside + inside) / 2 + (aside - inside) / 2 * left),
      on * long,
      long * ((low + high) / 2 + (low - high) / 2 * out),
    );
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
      rows: ovals.map((one) => oval(one, one === wing ? [1, 1] : power)),
      start: end(ovals[0]!, ends[0]),
      end: end(ovals.at(-1)!, Math.max(ends[1], (1 + dome.ahead) / 2)),
    };
  };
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
    noseWing: body([...WING, wing], WING_ENDS, RIM),
    columella: body([...COLUMELLA, dome], COLUMELLA_ENDS, [1, 1]),
  };
}
