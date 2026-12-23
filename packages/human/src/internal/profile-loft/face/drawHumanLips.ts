import type { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type { AutoMovieVector2Tuple, AutoMovieVector3Tuple } from "@automovie/interface";

import { lapHumanSkin } from "../limb/lapHumanSkin";
import type { IHumanHead } from "./IHumanHead";
import type { IHumanMouth } from "./IHumanMouth";

const DETAIL: number = 1.4;
/** Sketches as shares of the way from the midline to a corner. */
const SIDES: readonly number[] = [0, 0.1, 0.2, 0.3, 0.41, 0.52, 0.63, 0.73, 0.82, 0.9, 0.965];
/** Points of the red between the border and the line where the lips meet, as shares of the way. */
const RED: readonly number[] = [0.16, 0.34, 0.52, 0.7, 0.86, 0.95];

/**
 * The red of a lip follows a cubic Bezier curve from its border to the other
 * lip. Its two inner points lie at the first shares of the lip's height from the
 * border, and stand the second shares of it before the border and the contact.
 */
const UPPER = { over: [0.49, 0.95], stand: [0.12, 0.53] } as const;
const LOWER = { over: [0.21, 0.88], stand: [0.37, 0.38] } as const;

/** Places of the skin outside the red as shares of its breadth, and the lift of the border in millimetres. */
const BESIDE: readonly number[] = [1, 0.8, 0.6, 0.4, 0.2];
const ROLL: number = 0.3;
/** Past the corners the lips go on as skin alone, at these shares of its breadth. The red keeps this height there and near them, in millimetres. */
const PAST: readonly number[] = [0.15, 0.4, 0.65, 0.88];
const LOW: number = 0.8;
/** The body of the lips lies this far behind their border, and their ends this far under the skin. */
const BEHIND: number = 13;
const SUNK: number = 2.5;

/** Draw both lips from one corner of the mouth to the other. */
export function drawHumanLips(head: IHumanHead, mouth: IHumanMouth): AutoMovieGeometryLoftAssembly.ISketch {
  const reach: readonly number[] = [...SIDES.map((side) => side * mouth.half), ...PAST.map((share) => mouth.half + share * mouth.breadth)];
  const left: AutoMovieVector3Tuple[][] = reach.map((x) => {
    const upper: AutoMovieVector2Tuple[] = lip(head, mouth, x, "upper");
    const lower: AutoMovieVector2Tuple[] = lip(head, mouth, x, "lower");
    const [[top, over], [bottom, under]]: [AutoMovieVector2Tuple, AutoMovieVector2Tuple] = [upper[0]!, lower[0]!];
    const body: AutoMovieVector2Tuple[] = [
      [bottom, under - BEHIND], [(top + bottom) / 2, (over + under) / 2 - BEHIND], [top, over - BEHIND],
    ];
    return [...upper, contactAt(head, mouth, x), ...lower.reverse(), ...body].map(([up, ahead]): AutoMovieVector3Tuple => [x, up, ahead]);
  });
  const far: number = mouth.half + mouth.breadth;
  const [corner] = mouth.contact(1);
  const end: AutoMovieVector3Tuple = [far, corner, head.front(far, corner) - SUNK];
  return { detail: DETAIL, start: reflect(end), end, rows: [...left.slice(1).reverse().map((row) => row.map(reflect)), ...left] };
}

/** Line where the lips meet, and the skin past its end. */
function contactAt(head: IHumanHead, mouth: IHumanMouth, x: number): readonly [number, number] {
  if (x <= mouth.half) return mouth.contact(x / mouth.half);
  const [corner] = mouth.contact(1);
  return [corner, skinAt(head, mouth, x, corner)];
}

/** Skin round the red, which goes under the skin of the head. */
function skinAt(head: IHumanHead, { beside, breadth, lap }: IHumanMouth, x: number, up: number): number {
  return head.front(x, up) - lapHumanSkin((beside(x, up) - lap) / (breadth - lap));
}

/** Skin of one lip from outside the red to the line where the lips meet, up and forward. */
function lip(head: IHumanHead, mouth: IHumanMouth, x: number, name: "upper" | "lower"): AutoMovieVector2Tuple[] {
  const { over, stand } = name === "upper" ? UPPER : LOWER;
  const away: number = name === "upper" ? 1 : -1;
  const contact: readonly [number, number] = contactAt(head, mouth, x);
  const [height] = mouth.border(Math.min(1, x / mouth.half), name);
  const top: number = away * Math.max(away * height, away * contact[0] + LOW);
  const roll: number = ROLL * Math.min(1, Math.max(0, Math.abs(top - contact[0]) / LOW - 1) / 3);
  const border: readonly [number, number] = [top, skinAt(head, mouth, x, top)];
  const high: number = Math.abs(top - contact[0]);
  const past: number = Math.max(0, x - mouth.half);
  /** The red ends in the corner. */
  const full: number = past > 0 ? 0 : high;
  const course: readonly (readonly [number, number])[] = [
    border, [border[0] - away * over[0] * high, border[1] + stand[0] * full],
    [border[0] - away * over[1] * high, contact[1] + stand[1] * full], contact,
  ];
  return [
    ...BESIDE.map((share): AutoMovieVector2Tuple => {
      // Past the corner the breadth lies on a circle round it.
      const up: number = top + away * share * Math.sqrt(Math.max(0.01, mouth.breadth ** 2 - past ** 2));
      return [up, skinAt(head, mouth, x, up)];
    }),
    [border[0], border[1] + roll],
    ...RED.map((t): AutoMovieVector2Tuple => {
      const shares: readonly number[] = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3];
      const mix = (axis: 0 | 1): number => course.reduce((sum, point, i) => sum + shares[i]! * point[axis], 0);
      return [mix(0), mix(1)];
    }),
  ];
}

function reflect([left, up, ahead]: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  return [-left, up, ahead];
}
