import type { AutoMovieHumanSide, IAutoMovieStagingStatement } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { here } from "../../../internal/test/here";
import { onPart } from "../../../internal/test/staging/onPart";
import { promised } from "./promised";

/** What is seen of a leg of the person `a` at a moment. */
export namespace legSeen {
  /** The knee is bent by degrees between two bounds. */
  export function bent(side: AutoMovieHumanSide, moment: string, least: number, most: number): IAutoMovieStagingStatement {
    return promised(`the ${side} knee at ${named(moment)}`, here(), at(moment), { type: "coordinate", coordinate: { body: "a", of: `${side}LowerLeg`, axis: "flexion" } }, { least, most });
  }

  /** The line from hip to knee is level within some degrees. */
  export function levelThigh(side: AutoMovieHumanSide, moment: string, within: number = 15): IAutoMovieStagingStatement {
    return promised(`the ${side} thigh is level at ${named(moment)}`, here(), at(moment), {
      type: "angle", a: { type: "world" }, axisA: { x: 0, y: 1, z: 0 },
      b: { type: "aimed", from: onPart("a", `${side}UpperLeg`), axis: AHEAD, toward: onPart("a", `${side}LowerLeg`) }, axisB: AHEAD,
    }, { least: 90 - within, most: 90 + within });
  }

  /** An id has no slash. */
  function named(moment: string): string {
    return moment.split("/").at(-1)!;
  }
}

const AHEAD = { x: 0, y: 0, z: 1 };
