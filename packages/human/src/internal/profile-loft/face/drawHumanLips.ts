import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations as U,
} from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
} from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { lapHumanSkin } from "../limb/lapHumanSkin";
import { reflectHumanPoint } from "../reflectHumanPoint";
import { HUMAN_LIP_STATIONS } from "./HUMAN_LIP_STATIONS";
import type { IHumanHead } from "./IHumanHead";
import type { IHumanMouth } from "./IHumanMouth";
import { archHumanLip } from "./archHumanLip";

/**
 * Finest cell as a share of mouth width (0.5 mm on a 50 mm mouth), bounded in millimetres (`DETAIL_BOUNDS`)
 * so thin child mouths and wide adult mouths stay manifold.
 * ESTIMATE: keeps at least 1.8 cells across the lip slit across child and adult mouths.
 */
const DETAIL_SHARE: number = 0.5 / 50;
const DETAIL_BOUNDS: readonly [min: number, max: number] = [0.35, 0.65];
/**
 * Minimum ratio of corner vermilion height to lip cell size, dimensionless.
 * ESTIMATE: keeps at least 1.6 cells between border and contact near the commissures so star folds never form across child and adult mouths.
 */
const LOW_CELLS: number = 1.6;
/** Sketches as shares of the way from the midline to a corner. */
const SIDES: readonly number[] = [
  ...HUMAN_LIP_STATIONS, 0.94, 0.98,
];
/** Points of the red between the border and the line where the lips meet, as shares of the way. */
const RED: readonly number[] = [0.16, 0.34, 0.52, 0.7, 0.86, 0.95];

/**
 * The red of a lip follows a cubic Bezier curve from its border to the other
 * lip. The first control sets its fullness and the second follows the tangent
 * rising from the contact, measured from the forward axis.
 *
 * The upper red rolls out from its border by a share of its own height, `stand`. The lower one goes on from the skin under it in one line
 * and then rounds, because that skin already comes forward out of the fold over the chin. A lower red that left its border more steeply
 * than that skin stood on it as a shelf. Where the skin comes forward by less than `least` for its way up, the red rolls out by itself.
 *
 * ESTIMATE: no survey states the curve. The front lies as far ahead as surgeons read it, and both
 * lips round into the line between them at about 50 degrees, so that neither ends in a shelf. The red of the upper lip is fullest under its
 * border and not on it. Without that round it would be a wedge under an edge.
 */
const UPPER = { over: [0.45, 0.85], stand: 0.28 } as const;
const LOWER = { over: [0.35, 0.78], least: 0.18, most: 0.42 } as const;
const CONTACT_RUN: number = 1 / AutoMovieGeometryMath.tan(50 * Math.PI / 180);

/** Places of the skin outside the red as shares of its breadth. */
const BESIDE: readonly number[] = [1, 0.8, 0.6, 0.4, 0.2];
/** The red stands out less and less towards the corners: 1 - side ^ this. The lips press on each other less even before that. ESTIMATE: natural lateral vermilion taper toward the commissures across adult and child mouths. */
const FLAT: number = 3;
const PRESS: number = 2;
/** Past the corners the lips go on as skin alone, at these shares of its breadth. The red stays above its physical corner height so corners stay clear of star folds. */
const PAST: readonly number[] = [0.15, 0.4, 0.65, 0.88];
/**
 * Draw both lips from one corner of the mouth to the other.
 *
 * @param requestedDetail Optional sampling cell size in millimetres. Never alters the physical lip
 *   coordinates; refined locally to `low / 1.6` if coarser than the physical corner vermilion allows.
 * @param report Optional diagnostic callback invoked when `requestedDetail` requires local refinement.
 */
export function drawHumanLips(
  head: Pick<IHumanHead, "front" | "steep">,
  mouth: IHumanMouth,
  requestedDetail?: number,
  report?: (note: IAutoMovieConstructionDiagnostic) => void,
): IHumanSkinSketch {
  const width: number = 2 * mouth.half;
  // Physical corner vermilion floor depends solely on mouth width and slit cut height,
  // never on the sampling grid cell size.
  const maxDetail: number = Math.max(
    DETAIL_BOUNDS[0],
    Math.min(
      DETAIL_BOUNDS[1],
      Math.min(DETAIL_SHARE * width, mouth.slit.cut / 1.8),
    ),
  );
  const low: number = LOW_CELLS * maxDetail;
  const detail: number = requestedDetail === undefined
    ? maxDetail
    : Math.min(requestedDetail, maxDetail);
  if (requestedDetail !== undefined && requestedDetail > maxDetail)
    report?.({
      node: "lips",
      contract: "lip corner vermilion resolved by the sampling grid",
      detail: `The requested lip cell size of ${requestedDetail.toFixed(4)} mm exceeds the ${maxDetail.toFixed(4)} mm needed to resolve the ${low.toFixed(4)} mm corner vermilion height; locally refined to ${maxDetail.toFixed(4)} mm.`,
    });
  const reach: readonly number[] = [
    ...SIDES.map((side) => side * mouth.half),
    ...PAST.map((share) => mouth.half + share * mouth.breadth),
  ];
  // Every row meets the same dimple. Its depth is measured once on this head.
  const { half, lap, breadth, beside, under } = mouth;
  const [corner, ahead] = mouth.contact(1);
  const depth: number = head.front(half, corner) - ahead;
  const skinAt: ISkin = (x, up, sampled) => {
    const distance: number = beside(x, up);
    const sink: number = lapHumanSkin((distance - lap) / (breadth - lap));
    // The corner dimple belongs to the lip. End its relief and slope
    // where the head first returns to the common skin.
    const dimple: number = depth *
      (1 - U.smoothstepBetween(0, under, distance)) *
      (1 -
      U.smoothstepBetween(0, 1, AutoMovieGeometryMath.hypot(x - half, up - corner) / lap));
    return (sampled ?? head.front(x, up)) -
      dimple -
      (sink > 0 ? sink * head.steep(x, up) : 0);
  };
  let upperAnchor: number | undefined;
  const upperAhead = (at: number): number =>
    at === 0.45
      ? (upperAnchor ??= mouth.border(0.45, "upper")[1])
      : mouth.border(at, "upper")[1];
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
      upperAhead,
    );
    const lower: AutoMovieVector2Tuple[] = lip(
      skinAt,
      mouth,
      contact,
      x,
      "lower",
      low,
      upperAhead,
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
    half: mouth.half,
    detail,
    start: reflectHumanPoint(end),
    end,
    rows: [
      ...left.slice(1).reverse().map((row) => row.map(reflectHumanPoint)),
      ...left,
    ],
  };
}
/**
 * Minimum squared radial clearance outside the corner circle, as a share of mouth breadth squared, dimensionless.
 * ESTIMATE: prevents degenerate zero-length skin spans at the far corner station (`PAST`) across child and adult mouths.
 */
const CORNER_FLOOR: number = 0.0002;

/**
 * Depth of the lip backing wall behind the vermilion border, as a share of mouth width (~12.4 mm on a 50 mm mouth).
 * Past the corners it closes round with the skin. ESTIMATE: holds across child and adult mouths when scaled by mouth width.
 */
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
  upperAhead: (at: number) => number,
): AutoMovieVector2Tuple[] {
  const { over } = name === "upper" ? UPPER : LOWER;
  const away: number = name === "upper" ? 1 : -1;
  const [height, ahead] = mouth.border(Math.min(1, x / mouth.half), name);
  const top: number = away * Math.max(away * height, away * contact[0] + low);
  const flat: number = 1 -
    AutoMovieGeometryMath.pow(Math.min(1, x / mouth.half), FLAT);
  // The measured border supplies both coordinates. Only the extension
  // past the red needs a new sample of the surrounding skin.
  const border: AutoMovieVector2Tuple = [
    top, skinAt(x, top, top === height && x <= mouth.half ? ahead : undefined),
  ];
  const high: number = Math.abs(top - contact[0]);
  const past: number = Math.max(0, x - mouth.half);
  const floorSq: number = CORNER_FLOOR * mouth.breadth * mouth.breadth;
  const face: AutoMovieVector2Tuple[] = BESIDE.map((share): AutoMovieVector2Tuple => {
    // Past the corner the breadth lies on a circle round it.
    const up: number = top + away * share * Math.sqrt(Math.max(floorSq, mouth.breadth * mouth.breadth - past * past));
    // The border already turns into the red. The next control on
    // the face follows its slope, without a second raised contour.
    return [up, skinAt(x, up)];
  });
  const [nextUp, nextAhead] = face.at(-1)!;
  /** How far the first control stands ahead of the border, as a share of the height of the red. */
  const stand: number = name === "upper"
    ? UPPER.stand
    : LOWER.over[0] * Math.min(LOWER.most, Math.max(LOWER.least, (border[1] - nextAhead) / Math.abs(border[0] - nextUp)));
  const full: number = flat * high;
  const press: number = high *
    (1 -
    AutoMovieGeometryMath.pow(Math.min(1, x / mouth.half), PRESS));
  // Towards the corners the red runs out into the skin, straight from its border to the line.
  const fall: number = (1 - flat) * (contact[1] - border[1]);
  // The ridges beside the philtrum end at the red, which leaves its border from the arch of the teeth.
  const arch: number = name === "upper" && x < mouth.half
    ? archHumanLip(upperAhead, x / mouth.half)
    : border[1];
  const course: readonly (readonly [number, number])[] = [
    border,
    [border[0] - away * over[0] * high, arch + over[0] * fall + stand * full],
    [
      border[0] - away * over[1] * high,
      contact[1] + (1 - over[1]) * (CONTACT_RUN * press - fall),
    ],
    contact,
  ];
  return [
    ...face,
    border,
    ...RED.map((t): AutoMovieVector2Tuple => {
      const oneMinus: number = 1 - t;
      const shares: readonly number[] = [oneMinus * oneMinus * oneMinus, 3 * t * oneMinus * oneMinus, 3 * t * t * oneMinus, t * t * t];
      const mix = (axis: 0 | 1): number => course.reduce((sum, point, i) => sum + shares[i]! * point[axis], 0);
      return [mix(0), mix(1)];
    }),
  ];
}
