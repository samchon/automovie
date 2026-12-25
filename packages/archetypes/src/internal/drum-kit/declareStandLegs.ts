import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

/**
 * The three legs of a stand, each from its column at 45 degrees down to the
 * floor: the parts `<id>Leg0` to `<id>Leg2`.
 *
 * @param id The stand's name.
 * @param at Place of its column on the floor.
 * @param reach How far each foot stands from the column; the legs leave the
 *   column at the same height.
 * @param radius Radius of a leg.
 * @param turns Heading of each leg about the column, degrees from `+Z`.
 * @param color The legs' colour.
 * @returns The legs.
 */
export function declareStandLegs<D extends string>(
  id: string,
  at: Readonly<Record<"x" | "z", Bind<D>>>,
  reach: Bind<D>,
  radius: Bind<D>,
  turns: readonly [number, number, number],
  color: string,
): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, D>[] {
  return turns.map((turn, index) => ({
    id: `${id}Leg${index}`,
    shape: {
      type: "strut",
      radius,
      from: { part: null, offset: { x: at.x, y: reach, z: at.z } },
      to: {
        part: null,
        offset: { x: at.x, y: radius, z: at.z },
        turn: { y: turn },
        reach: { z: reach },
      },
      round: true,
    },
    color,
  }));
}

type Bind<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;
