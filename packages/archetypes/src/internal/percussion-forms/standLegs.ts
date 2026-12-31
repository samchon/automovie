import type { IObjectPart } from "../object-parts/IObjectPart";
import { ballPiece } from "../object-parts/ballPiece";
import { rodBetween } from "../object-parts/rodBetween";
import { turnedFrame } from "../part-templates/turnedFrame";

type Measure = IObjectPart.Measure;

/**
 * The three straight legs of a stand, each from its column down to a rubber foot on the ground:
 * the pieces `<name>Leg0` and `<name>Foot0` and so on.
 *
 * @param fixed The carriers of the legs and feet, one for each bearing.
 * @param name The name of the column.
 * @param legs Where they stand and how thick they are.
 */
export function standLegs(
  fixed: Record<string, IObjectPart.IPlaced>,
  name: string,
  legs: IStandLegs,
): Record<string, IObjectPart.IPiece> {
  const [x, z] = legs.at;
  const { joint, reach, radius, tube } = legs;
  return Object.fromEntries(
    legs.headings.flatMap((heading, index) => {
      const on = `${name}Bearing${index}`;
      fixed[on] = { at: [x, 0, z], ...turnedFrame("y", heading) };
      const foot: IObjectPart.Point = [0, radius, reach];
      return [
        [`${name}Leg${index}`, rodBetween(radius, foot, [0, joint, 0], { ...tube, on })],
        [`${name}Foot${index}`, ballPiece(radius, { matter: "rubber", at: foot, on })],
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
