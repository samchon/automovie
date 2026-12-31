import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { cappedSleeve } from "./cappedSleeve";

type Measure = IObjectPart.Measure;

const { plus, times } = MEASURE;

/** The outside of the foot: shares of its height and of its radius, with a tread rim below. */
const OUTLINE = [
  [0, 0.87],
  [0.05, 1],
  [0.18, 1],
  [0.35, 0.87],
  [0.9, 0.83],
  [1, 0.73],
] as const;

/** Where the tube stands in it, of its height. */
const FLOOR: number = 0.18;

/** The radius and the height of the usual foot, of its tube's radius. */
const USUAL = { radius: 1.5, height: 3.6 } as const;

/**
 * The rubber foot of an upright tube, with the ground contact under it.
 *
 * @param tube Radius of the tube, metres.
 * @param at The place on the ground under the tube.
 * @param more The foot's own radius and height where they are measured, and what carries it.
 * @returns The foot and contact, the seat and sleeve heights in metres, and the lip radius
 *   as a share of the base radius.
 */
export function rubberFoot(
  tube: Measure,
  at: IObjectPart.Point,
  more: Pick<IObjectPart.IPlaced, "on"> & {
    readonly radius?: Measure;
    readonly height?: Measure;
  } = {},
): {
  readonly piece: IObjectPart.IPiece;
  readonly seat: Measure;
  readonly height: Measure;
  readonly lipShare: number;
  readonly contact: IObjectPart.ISite;
} {
  const {
    radius = times(USUAL.radius, tube),
    height = times(USUAL.height, tube),
    ...carried
  } = more;
  const [foot, rim, ...rest] = OUTLINE.map(([up, out]) => ({
    y: times(up, height),
    radius: times(out, radius),
  }));
  const floor: Measure = times(FLOOR, height);
  return {
    piece: cappedSleeve(
      [foot!, rim!, ...rest],
      { radius: tube, open: "above", closed: floor },
      { ...carried, matter: "rubber", at },
    ),
    height,
    seat: plus(at[1], floor),
    lipShare: OUTLINE.at(-1)![1],
    contact: {
      ...carried,
      at,
      turn: OBJECT_TURNS.Y_TO_NEG_Y,
      surface: { type: "round", radius: times(OUTLINE[0][1], radius) },
      matter: "rubber",
    },
  };
}
