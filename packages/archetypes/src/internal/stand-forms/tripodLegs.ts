import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { rodBetween } from "../object-parts/rodBetween";

type Measure = IObjectPart.Measure;

const { plus, less, times, root, sine, cosine } = MEASURE;

/** The clamp round the mouth of a leg's upper tube, of that tube's radius: height and radius. */
const LOCK = [
  [0, 1.28],
  [0.4, 1.36],
  [2.3, 1.36],
  [2.6, 1],
] as const;

/**
 * Three legs round the origin, each of an upper tube that folds in at its pivot and of a rod
 * that is pushed up into it, on a rubber foot.
 *
 * The pieces are `leg0`, `legRod0`, `foot0` and so on, the moves `legFold0` and
 * `legSection0`, and the site `foot0` bears on the ground. Both moves stand at 0 where the
 * feet are spread and the rods drawn out.
 */
export function tripodLegs(legs: ITripodLegs): {
  readonly pieces: Record<string, IObjectPart.IPiece>;
  readonly moves: Record<string, IObjectPart.IMove>;
  readonly sites: Record<string, IObjectPart.ISite>;
} {
  const { pivot, reach, radius, rod, upper, lower, matter } = legs;
  const pieces: Record<string, IObjectPart.IPiece> = {};
  const moves: Record<string, IObjectPart.IMove> = {};
  const sites: Record<string, IObjectPart.ISite> = {};
  const [fall, spread] = [less(pivot.y, rod), less(reach, pivot.out)];
  const length: Measure = root(plus(times(fall, fall), times(spread, spread)));
  const half: Measure = times(0.5 * upper, length);
  for (const [index, degrees] of [0, 120, 240].entries()) {
    const turnDeg: number = legs.first + degrees;
    const [across, ahead]: readonly [Measure, Measure] = [sine(turnDeg), cosine(turnDeg)];
    /** A share of the way down the leg, from its pivot to the middle of its foot. */
    const down = (share: number): IObjectPart.Point => {
      const out: Measure = plus(pivot.out, times(share, spread));
      return [times(across, out), less(pivot.y, times(share, fall)), times(ahead, out)];
    };
    const [fold, section] = [`legFold${index}`, `legSection${index}`];
    pieces[`leg${index}`] = {
      ...rodBetween(radius, down(upper), down(0), { ...matter, bore: rod, on: fold }),
      drawing: {
        type: "revolve",
        profile: [
          { x: rod, y: times(-1, half) },
          ...LOCK.map(([up, out]) => ({
            x: times(out, radius),
            y: less(times(up, radius), half),
          })),
          { x: radius, y: half },
          { x: rod, y: half },
        ],
      },
    };
    const lowerRod: IObjectPart.IPiece = rodBetween(rod, down(1), down(lower), {
      ...matter,
      on: section,
    });
    pieces[`legRod${index}`] = lowerRod;
    pieces[`foot${index}`] = {
      shape: { type: "sphere", radius: rod },
      volume: times((4 / 3) * Math.PI, times(rod, times(rod, rod))),
      matter: "rubber",
      at: down(1),
      on: section,
    };
    const [footX, footY, footZ] = down(1);
    sites[`foot${index}`] = {
      at: [footX, less(footY, rod), footZ],
      turn: OBJECT_TURNS.Y_TO_NEG_Y,
      surface: { type: "point" },
      matter: "rubber",
      on: section,
    };
    // The hinge's axis turns with the leg, and about it the foot comes in.
    const halfDeg: number = 0.5 * turnDeg;
    const side: Measure = times(Math.SQRT1_2, sine(halfDeg));
    const front: Measure = times(Math.SQRT1_2, cosine(halfDeg));
    moves[fold] = {
      type: "hinge",
      range: [0, legs.fold],
      at: down(0),
      turn: [times(-1, side), side, times(-1, front), front],
    };
    moves[section] = {
      type: "slide",
      range: [0, legs.draw ?? times(lower, length)],
      at: lowerRod.at,
      turn: lowerRod.turn,
      on: fold,
    };
  }
  return { pieces, moves, sites };
}

/** Three equal legs, metres and degrees. */
interface ITripodLegs {
  /** The middle of a pivot: its height and its distance from the axis. */
  readonly pivot: { readonly y: Measure; readonly out: Measure };

  /** Distance of the middle of a foot from the axis. */
  readonly reach: Measure;

  /** Radius of the upper tube. */
  readonly radius: Measure;

  /** Radius of the rod in it. */
  readonly rod: Measure;

  /** Where the upper tube ends, of the way from the pivot to the foot. */
  readonly upper: number;

  /** Where the rod begins, of the same way. */
  readonly lower: number;

  /** The way from the front that the first leg points, degrees toward `+X`. */
  readonly first: number;

  /** How far a leg folds in, degrees. */
  readonly fold: Measure;

  /** How far a rod is pushed in; until it comes to the pivot when absent. */
  readonly draw?: Measure;

  /** What tubes and rods are made of. */
  readonly matter: Pick<IObjectPart.IPiece, "matter" | "kgPerM3">;
}
