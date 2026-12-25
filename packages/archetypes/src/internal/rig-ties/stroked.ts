import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelRepeat,
} from "@automovie/interface";

/**
 * A joint that goes its whole way while another one goes the whole of its own, such as a
 * flap with its lever or a rudder with its pedal.
 *
 * @param follower The joint that follows.
 * @param leader The joint that leads it.
 * @param travel How far the follower goes. Absent, its own travel.
 */
export function stroked<Dimension extends string>(
  follower: string,
  leader: string,
  travel?: IAutoMovieModelDeclaration.IBind<number, Dimension>,
): IAutoMovieModelDeclaration.INode<IAutoMovieModelRepeat.ICoupling, Dimension> {
  return {
    type: "stroke",
    id: `${follower}Stroke`,
    leader: { of: leader },
    follower: { of: follower },
    ...(travel === undefined ? {} : { travel }),
  };
}
