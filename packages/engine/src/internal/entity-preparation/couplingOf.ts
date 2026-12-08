import type {
  IAutoMovieAffordanceCoupling,
  IAutoMovieJointCoupling,
} from "@automovie/interface";

/*
 * An affordance coupling as a joint coupling keyed by the leader
 * articulation's link (its id).
 */
export function couplingOf(
  input: IAutoMovieAffordanceCoupling,
): IAutoMovieJointCoupling {
  const reversible: { reversible?: boolean } =
    input.reversible === undefined ? {} : { reversible: input.reversible };
  if (input.type === "ratio")
    return {
      type: "ratio",
      leader: input.id,
      ratio: input.ratio,
      ...reversible,
    };
  return {
    type: "table",
    leader: input.id,
    points: input.table.map(
      (
        point: IAutoMovieAffordanceCoupling.IPoint,
      ): IAutoMovieJointCoupling.IPoint => ({
        leader: point.leader,
        follower: point.follower,
      }),
    ),
    ...reversible,
  };
}
