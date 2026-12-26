import type { AutoMovieBodySide, IAutoMovieStagingStatement } from "@automovie/interface";

import { SIGNS } from "../../../internal/sign/SIGNS";
import { at } from "../../../internal/statement/at";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { AutoMovieMotionSign } from "../../../templates/expression/expressive/AutoMovieMotionSign";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { bodySeen as seen } from "./bodySeen";
import type { IStagedCase } from "./IStagedCase";
import { standingCase } from "./standingCase";

/** The person `a` stands and gives a sign in the act `gesture`. A hand that takes no part is promised to stay where it hangs. */
export function signCase(name: string, sign: AutoMovieMotionSign.Name | AutoMovieMotionSign.ISign, { side = "right", both, times, face, also = [] }: signCase.IGiven = {}): IStagedCase {
  const { near, both: paired = false }: AutoMovieMotionSign.ISign = typeof sign === "string" ? SIGNS[sign] : sign;
  // Without a wish of their own both hands go along with a back that bends.
  const rides: boolean = near.lead === undefined && near.other === undefined && Object.keys(near.bends ?? {}).some((key) => /^(chest|spine)|Shoulder/.test(key));
  const moves = (one: AutoMovieBodySide): boolean => rides || (one === side ? near.lead !== undefined : (both ?? paired) || near.other !== undefined);
  const given: AutoMovieMotionSign.ISign = typeof sign === "string" ? SIGNS[sign] : sign;
  const resolved = { count: 0, cycle: 0.5, keep: 1, back: 0.5, ...given.times, ...times } satisfies AutoMovieMotionSign.IResolvedTimes;
  const { arrives, count, cycle, lasts: stays, back } = resolved;
  const duration: number = (typeof arrives === "number" ? arrives : 0) + (given.far === undefined ? 0 : count * cycle) + (typeof stays === "number" ? stays : 0) + (back ?? 0);
  return standingCase(name, BEGIN + duration + 0.3, () => [
    AutoMovieMotionSign.give({
      id: "gesture", location: here(), from: at(STAGE_START.id, BEGIN), body: "a", sign, side, stood: STAGE_START, ...(both === undefined ? {} : { both }), times: resolved, ...(face === undefined ? {} : { face }),
    }),
    ...SIDES.filter((one) => !moves(one)).map((one) =>
      seen.moved(`${one}Palm`, STAGE_START.id, "gesture/shown", { most: 0.05 })),
    ...also,
  ]);
}
export namespace signCase {
  /** How the sign is given, with further acts and promises. */
  export interface IGiven extends Partial<Pick<AutoMovieMotionSign.IGive, "side" | "both" | "face">> {
    readonly times?: Partial<AutoMovieMotionSign.ISign.ITimes>;
    readonly also?: readonly IAutoMovieStagingStatement[];
  }
}

/** Seconds of standing before the sign. */
const BEGIN: number = 0.3;
