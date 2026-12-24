import type { IAutoMovieSolidJoin } from "../../geometry/solid/IAutoMovieSolidJoin";

/** What a join keeps at its rails when its input does not state it. */
export const SOLID_JOIN_CONTINUITY: IAutoMovieSolidJoin.IContinuity = {
  part: "curvature",
  host: "curvature",
};
