import type { AutoMovieHumanSide, IAutoMovieStagingStatement } from "@automovie/interface";

import type { IStagedCase } from "./IStagedCase";
import type { fingerBends } from "./fingerBends";
import { playRows } from "./playRows";
import { standingCase } from "./standingCase";
import { still } from "../../../internal/expression/still";
import { touchCase } from "./touchCase";

/**
 * The person `a` stands, takes on a face and a posture, keeps them and lets them go: the act
 * `wears`. Hands that lie on the body meanwhile are the act `touch0`.
 */
export function feltCase(name: string, { approach, lasts, recover, wears, touches, fingers, also = [] }: feltCase.IFelt): IStagedCase {
  if (touches !== undefined) return touchCase(name, { touches: [{ arrives: approach, lasts, ends: touches, ...(fingers === undefined ? {} : { fingers }) }], wears, back: recover, also });
  return standingCase(name, feltCase.BEGIN + approach + lasts + recover + 0.3, () => [
    playRows("wears", feltCase.BEGIN, [[0, still(wears)], [approach, wears], [lasts, wears], [recover, still(wears)]]), ...also,
  ]);
}
export namespace feltCase {
  /** What somebody feels, as it shows. */
  export interface IFelt {
    /** Seconds in which it comes, stays and goes. */
    readonly approach: number;
    readonly lasts: number;
    readonly recover: number;

    /** Weights of the face and degrees of joints, at least one. */
    readonly wears: playRows.IShown;

    /** Hands on the body. They hang when absent. */
    readonly touches?: touchCase.ITouch["ends"];

    /** The fingers of these hands. */
    readonly fingers?: Readonly<Partial<Record<AutoMovieHumanSide, fingerBends.IFingers>>>;

    /** Further acts and promises. */
    readonly also?: readonly IAutoMovieStagingStatement[];
  }

  /** Seconds of standing before it comes. */
  export const BEGIN: number = 0.3;
}
