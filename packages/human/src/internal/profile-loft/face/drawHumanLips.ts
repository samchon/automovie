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
 * ESTIMATE: the supporting skin keeps a 0.8 mm return at a 50 mm mouth.
 * Limit it to eight ninths of the slit half height for thin lips and to
 * 0.56–1.04 mm over the range of supported mouth widths. These dimensions
 * belong to the continuous section even when it is sampled more finely.
 */
const CORNER_SHARE: number = 0.8 / 50;
const CORNER_BOUNDS: readonly [min: number, max: number] = [0.56, 1.04];
/** Sketches as shares of the way from the midline to a corner. */
const SIDES: readonly number[] = [
  ...HUMAN_LIP_STATIONS, 0.94, 0.98,
];
/** Points of the red between the border and the line where the lips meet, as shares of the way. */
const RED: readonly number[] = [0.16, 0.34, 0.52, 0.7, 0.86, 0.95];

/**
 * Forward travel per unit of height on the way out of the lower border and
 * back into the seal. ESTIMATE: the lips meet at 50 degrees to the forward
 * axis. The lower lip continues the slope from the chin up to this same
 * inclination. Even above a flat chin it needs a small outward turn.
 */
const MIN_LOWER_RUN: number = 0.18;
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
  const low: number = Math.max(
    CORNER_BOUNDS[0],
    Math.min(CORNER_BOUNDS[1], CORNER_SHARE * width, mouth.slit.cut * 8 / 9),
  );
  // ESTIMATE: resolve the return with 1.6 cells and the cut with 1.8
  // cells, subject to the 0.35–0.65 mm bounds of the lip loft.
  const maxDetail: number = Math.max(0.35, Math.min(0.65, width / 100, mouth.slit.cut / 1.8));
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
    const dimple: number = distance >= under ? 0 : depth *
      (1 - U.smoothstepBetween(0, under, distance)) *
      (1 - U.smoothstepBetween(0, 1, AutoMovieGeometryMath.hypot(x - half, up - corner) / lap));
    return (sampled ?? head.front(x, up)) -
      dimple -
      (sink > 0 ? sink * head.steep(x, up) : 0);
  };
  let centre: number;
  let anchor: number | undefined;
  let cornerUpper: ReturnType<IHumanMouth["border"]> | undefined;
  let cornerLower: ReturnType<IHumanMouth["border"]> | undefined;
  const left: AutoMovieVector3Tuple[][] = reach.map((x, i) => {
    const contact: readonly [number, number] = i < SIDES.length
      ? mouth.contact(SIDES[i]!)
      : [corner, skinAt(x, corner)];
    const side: number = Math.min(1, x / half);
    const past: number = Math.max(0, x - half);
    const span = Math.sqrt(Math.max(CORNER_FLOOR * breadth * breadth, breadth * breadth - past * past));
    const flat = 1 - AutoMovieGeometryMath.pow(side, FLAT);
    const pressure = 1 - AutoMovieGeometryMath.pow(side, PRESS);
    const topEdge: ReturnType<IHumanMouth["border"]> = side === 1
      ? cornerUpper ??= mouth.border(1, "upper")
      : mouth.border(side, "upper");
    if (i === 0) centre = topEdge[1];
    const arch: number = side === 1 ? topEdge[1] : archHumanLip((at) => {
      if (at === 0) return centre;
      if (at === side) return topEdge[1];
      return anchor ??= mouth.border(at, "upper")[1];
    }, side);
    const upper: AutoMovieVector2Tuple[] = lip(
      skinAt,
      mouth,
      contact,
      x,
      "upper",
      low,
      span,
      flat,
      pressure,
      topEdge,
      arch,
    );
    const bottomEdge: ReturnType<IHumanMouth["border"]> = side === 1
      ? cornerLower ??= mouth.border(1, "lower")
      : mouth.border(side, "lower");
    const lower: AutoMovieVector2Tuple[] = lip(
      skinAt,
      mouth,
      contact,
      x,
      "lower",
      low,
      span,
      flat,
      pressure,
      bottomEdge,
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
  span: number,
  flat: number,
  pressure: number,
  [height, ahead]: ReturnType<IHumanMouth["border"]>,
  upperArch?: number,
): AutoMovieVector2Tuple[] {
  const away: number = name === "upper" ? 1 : -1;
  const top: number = away * Math.max(away * height, away * contact[0] + low);
  // The measured border supplies both coordinates. Only the extension
  // past the red needs a new sample of the surrounding skin.
  const border: AutoMovieVector2Tuple = [
    top, skinAt(x, top, top === height && x <= mouth.half ? ahead : undefined),
  ];
  const high: number = Math.abs(top - contact[0]);
  const face: AutoMovieVector2Tuple[] = BESIDE.map((share): AutoMovieVector2Tuple => {
    // Past the corner the breadth lies on a circle round it.
    const up: number = top + away * share * span;
    // The border already turns into the red. The next control on
    // the face follows its slope, without a second raised contour.
    return [up, skinAt(x, up)];
  });
  const [nextUp, nextAhead] = face.at(-1)!;
  const run: number = name === "upper"
    ? CONTACT_RUN
    : Math.min(CONTACT_RUN, Math.max(MIN_LOWER_RUN, (border[1] - nextAhead) / Math.abs(top - nextUp)));
  const full: number = flat * high;
  const press: number = high * pressure;
  // Towards the corners the red runs out into the skin, straight from its border to the line.
  const fall: number = (1 - flat) * (contact[1] - border[1]);
  // The ridges beside the philtrum end at the red, which leaves its border from the arch of the teeth.
  const arch: number = upperArch !== undefined && x < mouth.half ? upperArch : border[1];
  // Cubic Hermite interpolation in height. Placing the Bezier controls at
  // thirds gives each tangent its full run. Shortening the last handle
  // flattens the body of the lip and concentrates the turn at the seal.
  const from: number = arch + (fall + run * full) / 3;
  const to: number = contact[1] + (CONTACT_RUN * press - fall) / 3;
  return [
    ...face,
    border,
    ...RED.map((t): AutoMovieVector2Tuple => {
      const s: number = 1 - t;
      return [
        top - away * high * t,
        s * s * (s * border[1] + 3 * t * from) + t * t * (3 * s * to + t * contact[1]),
      ];
    }),
  ];
}
