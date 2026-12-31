import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { rodBetween } from "../object-parts/rodBetween";
import { tilted } from "../object-parts/tilted";
import { AutoMovieArchetypeMeasure } from "../../../../primitives/assembly/AutoMovieArchetypeMeasure";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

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
 * The controls are `legFold0`, `legSection0` and so on. At zero the feet stand apart
 * and the rods are drawn out. Each foot has a ground contact named `foot0` and so on.
 */
export function tripodLegs(
  legs: ITripodLegs,
  allocated: boolean,
): Record<string, IObjectPart.IComponent> {
  const { upper, lower, matter } = legs;
  const pivot = { y: { dimension: "height" }, out: { dimension: "out" } };
  const reach: Measure = { dimension: "reach" };
  const radius: Measure = { dimension: "radius" };
  const rod: Measure = { dimension: "rod" };
  const fall: Measure = { dimension: "fall" };
  const spread: Measure = { dimension: "spread" };
  const length: Measure = { dimension: "length" };
  const half: Measure = times(times(0.5, upper), length);
  const down = (share: number): IObjectPart.Point => [
    0, less(pivot.y, times(share, fall)), plus(pivot.out, times(share, spread)),
  ];
  const foot: IObjectPart.Point = [0, rod, reach];
  const leg = declareObjectPart({
    kg: allocated ? "allocated" : undefined,
    pieces: {
      tube: {
        ...rodBetween(radius, down(upper), down(0), { ...matter, color: legs.tubeColor, bore: rod, on: "fold" }),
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
      },
      rod: rodBetween(rod, foot, down(lower), { ...matter, color: legs.rodColor, on: "section" }),
      foot: {
        shape: { type: "sphere", radius: rod },
        matter: "rubber",
        at: foot,
        on: "section",
      },
    },
    moves: {
      fold: {
        type: "hinge",
        range: [0, { dimension: "fold" }],
        at: down(0),
        turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
      },
      section: {
        type: "slide",
        range: [0, legs.draw === undefined ? times(lower, length) : { dimension: "draw" }],
        at: foot,
        facing: { out: [0, fall, times(-1, spread)] },
        on: "fold",
      },
    },
    sites: {
      foot: {
        at: [0, 0, reach],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "point" },
        matter: "rubber",
        on: "section",
      },
    },
  });
  return Object.fromEntries([0, 120, 240].map((degrees, index): [string, IObjectPart.IComponent] => [
    `leg${index}`,
    {
      part: {
        part: leg,
        draw: {
          family: "tripodLeg",
          units: {
            height: "m", out: "m", reach: "m", radius: "m", rod: "m", fall: "m",
            spread: "m", length: "m", fold: "degrees", ...(legs.draw === undefined ? {} : { draw: "m" }),
          },
          laws: {
            fall: AutoMovieArchetypeMeasure.difference<string>(pivot.y, rod),
            spread: AutoMovieArchetypeMeasure.difference<string>(reach, pivot.out),
            length: { type: "distance", offsets: ["fall", "spread"] },
            ...(legs.fold === undefined
              ? { fold: { type: "inclination", rise: "spread", run: "fall" } }
              : {}),
          },
        },
        bindings: {
          height: legs.pivot.y, out: legs.pivot.out, reach: legs.reach,
          radius: legs.radius, rod: legs.rod,
          ...(legs.fold === undefined ? {} : { fold: legs.fold }),
          ...(legs.draw === undefined ? {} : { draw: legs.draw }),
        },
      },
      turn: tilted("y", plus(legs.first, degrees)),
      controls: { [`legFold${index}`]: "fold", [`legSection${index}`]: "section" },
      sites: { [`foot${index}`]: "foot" },
    },
  ]));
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

  /** How far a leg folds in, degrees. Absent, it hangs straight from the pivot. */
  readonly fold?: Measure;

  /** How far a rod is pushed in; until it comes to the pivot when absent. */
  readonly draw?: Measure;

  /** Optional finishes on the fixed upper section and the lower sliding rod. */
  readonly tubeColor?: string;
  readonly rodColor?: string;

  /** What tubes and rods are made of. */
  readonly matter: Pick<IObjectPart.IPiece, "matter" | "kgPerM3">;
}
