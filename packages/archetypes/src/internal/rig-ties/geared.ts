import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelRepeat,
} from "@automovie/interface";

/**
 * A joint that turns or slides at a fixed ratio to another one, such as a wheel in mesh
 * with a wheel, a rack on its pinion or a second leaf that opens with the first.
 *
 * @param follower The joint that follows.
 * @param leader The joint that leads it, or that of another copy in a repeat.
 * @param ratio The way of the follower over the one of the leader. Absent, both go alike.
 */
export function geared<Dimension extends string>(
  follower: string,
  leader: string | IAutoMovieModelRepeat.ICoordinate,
  ratio: IAutoMovieModelDeclaration.IBind<number, Dimension> = 1,
): IAutoMovieModelDeclaration.INode<IAutoMovieModelRepeat.ICoupling, Dimension> {
  return {
    type: "sum",
    id: `${follower}Gear`,
    terms: [
      { coordinate: { of: follower }, factor: 1 },
      {
        coordinate: typeof leader === "string" ? { of: leader } : leader,
        factor: typeof ratio === "number"
          ? -ratio
          : { operator: "*", left: -1, right: ratio },
      },
    ],
    range: { least: 0, most: 0 },
  };
}
