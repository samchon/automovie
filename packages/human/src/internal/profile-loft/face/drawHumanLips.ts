import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations as U,
  type AutoMovieGeometryLoftAssembly,
} from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import { lapHumanSkin } from "../limb/lapHumanSkin";
import { reflectHumanPoint } from "../reflectHumanPoint";
import { HUMAN_LIP_STATIONS } from "./HUMAN_LIP_STATIONS";
import type { IHumanHead } from "./IHumanHead";
import type { IHumanMouth } from "./IHumanMouth";
import { archHumanLip } from "./archHumanLip";

/** Finest cell as a share of mouth width (0.5 mm on a 50 mm mouth), bounded so thin child mouths and wide adult mouths stay manifold. */
const DETAIL_SHARE: number = 0.5 / 50;
const DETAIL_BOUNDS: readonly [min: number, max: number] = [0.35, 0.65];
/** Sketches as shares of the way from the midline to a corner. */
const SIDES: readonly number[] = [
  ...HUMAN_LIP_STATIONS, 0.94, 0.98,
];
/** Points of the red between the border and the line where the lips meet, as shares of the way. */
const RED: readonly number[] = [0.16, 0.34, 0.52, 0.7, 0.86, 0.95];

/**
 * The red of a lip follows a cubic Bezier curve from its border to the other
 * lip. Its two inner points lie at the first shares of the lip's height from the
 * border, and stand the second shares of it before the border and the contact.
 * ESTIMATE: no survey states the curve. The front lies as far ahead as surgeons read it, and both
 * lips round into the line between them at about 50 degrees, so that neither ends in a shelf. The red of the upper lip is fullest under its
 * border and not on it. Without that round it would be a wedge under an edge.
 */
const UPPER = { over: [0.45, 0.85], stand: [0.33, 0.34] } as const;
const LOWER = { over: [0.3, 0.8], stand: [0.5, 0.25] } as const;

/** Places of the skin outside the red as shares of its breadth, and the lift of the border (white roll) as a share of the mouth's width. */
const BESIDE: readonly number[] = [1, 0.8, 0.6, 0.4, 0.2];
const ROLL: number = 0.011;
/** The red stands out less and less towards the corners: 1 - side ^ this. The lips press on each other less even before that. ESTIMATE: read on one woman. */
const FLAT: number = 4.958;
const PRESS: number = 2;
/** Past the corners the lips go on as skin alone, at these shares of its breadth. The red keeps this multiple of the cell size near them so corners stay clear of star folds. */
const PAST: readonly number[] = [0.15, 0.4, 0.65, 0.88];
/** Draw both lips from one corner of the mouth to the other. */
export function drawHumanLips(
  head: Pick<IHumanHead, "front" | "steep">,
  mouth: IHumanMouth,
): AutoMovieGeometryLoftAssembly.ISketch {
  const width: number = 2 * mouth.half;
  const detail: number = Math.max(
    DETAIL_BOUNDS[0],
    Math.min(
      DETAIL_BOUNDS[1],
      Math.min(DETAIL_SHARE * width, mouth.slit.cut / 1.8),
    ),
  );
  const low: number = LOW_CELLS * detail;
  const reach: readonly number[] = [
    ...SIDES.map((side) => side * mouth.half),
    ...PAST.map((share) => mouth.half + share * mouth.breadth),
  ];
  // Every row meets the same dimple. Its depth is measured once on this head.
  const { half, lap, breadth, beside } = mouth;
  const [corner, ahead] = mouth.contact(1);
  const depth: number = head.front(half, corner) - ahead;
  const skinAt: ISkin = (x, up, sampled) => {
    const under: number = lapHumanSkin((beside(x, up) - lap) / (breadth - lap));
    const dimple: number = depth *
      (1 -
      U.smoothstepBetween(0, 1, AutoMovieGeometryMath.hypot(x - half, up - corner) / lap));
    return (sampled ?? head.front(x, up)) -
      dimple -
      (under > 0 ? under * head.steep(x, up) : 0);
  };
  const left: AutoMovieVector3Tuple[][] = reach.map((x, i) => {
    const contact: readonly [number, number] = i < SIDES.length
      ? mouth.contact(SIDES[i]!)
      : [corner, skinAt(x, corner)];
    const upper: AutoMovieVector2Tuple[] = lip(
      skinAt,
      mouth,
      contact,
      x,
      "upper",
      low,
    );
    const lower: AutoMovieVector2Tuple[] = lip(
      skinAt,
      mouth,
      contact,
      x,
      "lower",
      low,
    );
    const [[top, over], [bottom, under]]: [AutoMovieVector2Tuple, AutoMovieVector2Tuple] = [
      upper[0]!,
      lower[0]!,
    ];
    const deep: number = behind(mouth, x);
    const body: AutoMovieVector2Tuple[] = [
      [bottom, under - deep],
      [(top + bottom) / 2, (over + under) / 2 - deep],
      [top, over - deep],
    ];
    return [...upper, contact, ...lower.reverse(), ...body].map(
      ([up, ahead]): AutoMovieVector3Tuple => [x, up, ahead],
    );
  });
  const far: number = mouth.half + mouth.breadth;
  const end: AutoMovieVector3Tuple = [
    far,
    corner,
    skinAt(far, corner) - behind(mouth, reach.at(-1)!) / 2,
  ];
  return {
    detail,
    start: reflectHumanPoint(end),
    end,
    rows: [
      ...left.slice(1).reverse().map((row) => row.map(reflectHumanPoint)),
      ...left,
    ],
  };
}
const LOW_CELLS: number = 1.6;
/** Minimum squared radial clearance outside the corner circle, as a share of mouth breadth squared. */
const CORNER_FLOOR: number = 0.0002;

/** The body of the lips lies this far behind their border, as a share of the mouth's width. Past the corners it closes round with the skin. */
const BEHIND: number = 0.2471;

type ISkin = (x: number, up: number, sampled?: number) => number;

/** Depth of the body behind the border. */
function behind({ half, breadth }: IHumanMouth, x: number): number {
  const ratio: number = Math.max(0, x - half) / breadth;
  return BEHIND * 2 * half * Math.sqrt(Math.max(0, 1 - ratio * ratio));
}

/** Skin of one lip from outside the red to the line where the lips meet, up and forward. */
function lip(
  skinAt: ISkin,
  mouth: IHumanMouth,
  contact: readonly [number, number],
  x: number,
  name: "upper" | "lower",
  low: number,
): AutoMovieVector2Tuple[] {
  const { over, stand } = name === "upper" ? UPPER : LOWER;
  const away: number = name === "upper" ? 1 : -1;
  const [height, ahead] = mouth.border(Math.min(1, x / mouth.half), name);
  const top: number = away * Math.max(away * height, away * contact[0] + low);
  const flat: number = 1 -
    AutoMovieGeometryMath.pow(Math.min(1, x / mouth.half), FLAT);
  const roll: number = flat *
    ROLL *
    2 *
    mouth.half *
    Math.min(1, Math.max(0, Math.abs(top - contact[0]) / low - 1) / 3);
  // The measured border supplies both coordinates. Only the extension
  // past the red needs a new sample of the surrounding skin.
  const border: AutoMovieVector2Tuple = [
    top, skinAt(x, top, top === height && x <= mouth.half ? ahead : undefined),
  ];
  const high: number = Math.abs(top - contact[0]);
  const past: number = Math.max(0, x - mouth.half);
  const full: number = flat * high;
  const press: number = high *
    (1 -
    AutoMovieGeometryMath.pow(Math.min(1, x / mouth.half), PRESS));
  // Towards the corners the red runs out into the skin, straight from its border to the line.
  const fall: number = (1 - flat) * (contact[1] - border[1]);
  // The ridges beside the philtrum end at the red, which leaves its border from the arch of the teeth.
  const arch: number = name === "upper" && x < mouth.half
    ? archHumanLip((side) => mouth.border(side, name)[1], x / mouth.half)
    : border[1];
  const course: readonly (readonly [number, number])[] = [
    border,
    [border[0] - away * over[0] * high, arch + over[0] * fall + stand[0] * full],
    [
      border[0] - away * over[1] * high,
      contact[1] - (1 - over[1]) * fall + stand[1] * press,
    ],
    contact,
  ];
  const floorSq: number = CORNER_FLOOR * mouth.breadth * mouth.breadth;
  return [
    ...BESIDE.map((share, i): AutoMovieVector2Tuple => {
      // Past the corner the breadth lies on a circle round it.
      const up: number = top + away * share * Math.sqrt(Math.max(floorSq, mouth.breadth * mouth.breadth - past * past));
      const drawn = skinAt(x, up);
      if (i !== BESIDE.length - 1 || roll === 0) return [up, drawn];
      // The white roll belongs to the skin just outside the vermilion.
      // Blend it with the philtral ridge without lifting the landmark.
      const ridge = Math.max(0, drawn - arch);
      return [up, drawn + (AutoMovieGeometryMath.hypot(ridge, roll) - ridge)];
    }),
    border,
    ...RED.map((t): AutoMovieVector2Tuple => {
      const oneMinus: number = 1 - t;
      const shares: readonly number[] = [oneMinus * oneMinus * oneMinus, 3 * t * oneMinus * oneMinus, 3 * t * t * oneMinus, t * t * t];
      const mix = (axis: 0 | 1): number => course.reduce((sum, point, i) => sum + shares[i]! * point[axis], 0);
      return [mix(0), mix(1)];
    }),
  ];
}
