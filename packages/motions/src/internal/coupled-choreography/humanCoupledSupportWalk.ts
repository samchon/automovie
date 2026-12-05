import type {
  IAutoMovieMotionHumanCoupled,
  IAutoMovieMotionHumanMutual,
} from "@automovie/interface";

/**
 * One person walked between two helpers: each helper `bearing` on its side of
 * a supported walk, the helped person `borne` on both. The walk speed is the
 * bearers' own walk's (use the slow pace of `IAutoMovieMotionHumanWalkParams`
 * for a frail person), and the pair lasts `duration` seconds, 2 s when absent
 * (provisional); helping a frail or injured person walk.
 */
export const humanCoupledSupportWalk: IAutoMovieMotionHumanMutual<
  IAutoMovieMotionHumanCoupled.ISupportWalk,
  SupportWalk
> = {
  name: "supportWalk",
  roles: ["helper", "second", "helped"],
  act: (
    role: SupportWalkRole,
    params: IAutoMovieMotionHumanCoupled.ISupportWalk,
    cast: Readonly<Record<CastEntryItem2, string>>,
  ): IAutoMovieMotionHumanMutual.IAct => {
    const hold: object =
      params?.duration === undefined ? {} : { hold: params.duration };
    return role === "helped"
      ? {
          name: "borne",
          params: {
            ...hold,
            carry: "supported",
            partner: cast.helper,
            with: cast.second,
          },
        }
      : {
          name: "bearing",
          params: {
            ...hold,
            carry: role === "helper" ? "supported" : "supportedLeft",
            of: cast.helped,
            beside: role === "helper" ? cast.second : cast.helper,
          },
        };
  },
};

/**
 * The alternatives of `CastEntryItem2`'s site.
 */
type CastEntryItem2 = "helper" | "second" | "helped";

/**
 * The alternatives of `SupportWalkRole`'s site.
 */
type SupportWalkRole = "helper" | "second" | "helped";

/**
 * The alternatives of `SupportWalk`'s site.
 */
type SupportWalk = "helper" | "second" | "helped";
