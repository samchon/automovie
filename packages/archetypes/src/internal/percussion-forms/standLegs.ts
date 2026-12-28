import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { ballPiece } from "../object-parts/ballPiece";
import { rodBetween } from "../object-parts/rodBetween";

type Measure = IObjectPart.Measure;

const { plus, times } = MEASURE;

/**
 * The three straight legs of a stand, each from its column down to a rubber foot on the ground:
 * the pieces `<name>Leg0` and `<name>Foot0` and so on.
 *
 * @param name The name of the column.
 * @param legs Where they stand and how thick they are.
 */
export function standLegs(name: string, legs: IStandLegs): Record<string, IObjectPart.IPiece> {
  const [x, z] = legs.at;
  const { joint, reach, radius, tube } = legs;
  return Object.fromEntries(
    legs.headings.flatMap((heading, index) => {
      const angle: number = (heading * Math.PI) / 180;
      const foot: IObjectPart.Point = [
        plus(x, times(Math.sin(angle), reach)),
        radius,
        plus(z, times(Math.cos(angle), reach)),
      ];
      return [
        [`${name}Leg${index}`, rodBetween(radius, foot, [x, joint, z], tube)],
        [`${name}Foot${index}`, ballPiece(radius, { matter: "rubber", at: foot })],
      ];
    }),
  );
}

/** Three legs of a stand, metres and degrees. */
interface IStandLegs {
  /** The place of the column on the floor. */
  readonly at: readonly [x: Measure, z: Measure];

  /** The height at which the legs leave the column. */
  readonly joint: Measure;

  /** Distance of each foot from the column's axis. */
  readonly reach: Measure;

  /** Radius of a leg and of its foot. */
  readonly radius: Measure;

  /** The way each leg points, from `+Z` toward `+X`. */
  readonly headings: readonly number[];

  /** What the legs are made of. */
  readonly tube: Pick<IObjectPart.IPiece, "matter" | "kgPerM3">;
}
