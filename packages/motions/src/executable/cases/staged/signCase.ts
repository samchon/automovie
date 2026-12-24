import type { AutoMovieHumanSide, IAutoMovieStagingStatement } from "@automovie/interface";

import { SIGNS } from "../../../internal/sign/SIGNS";
import { at } from "../../../internal/statement/at";
import { held } from "../../../internal/statement/held";
import { onPart } from "../../../internal/statement/onPart";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { AutoMovieMotionSign } from "../../../templates/expression/expressive/AutoMovieMotionSign";
import { SIDES } from "../../../internal/whole-body/SIDES";
import type { IStagedCase } from "./IStagedCase";
import { promised } from "./promised";
import { standingCase } from "./standingCase";

/** The person `a` stands and gives a sign in the act `gesture`. A hand that takes no part is promised to stay where it hangs. */
export function signCase(name: string, sign: AutoMovieMotionSign.Name | AutoMovieMotionSign.ISign, { side = "right", both, times, face, also = [] }: signCase.IGiven = {}): IStagedCase {
  const { near, both: paired = false }: AutoMovieMotionSign.ISign = typeof sign === "string" ? SIGNS[sign] : sign;
  // Without a wish of their own both hands go along with a back that bends.
  const rides: boolean = near.lead === undefined && near.other === undefined && Object.keys(near.bends ?? {}).some((key) => /^(chest|spine)|Shoulder/.test(key));
  const moves = (one: AutoMovieHumanSide): boolean => rides || (one === side ? near.lead !== undefined : (both ?? paired) || near.other !== undefined);
  return standingCase(name, BEGIN + AutoMovieMotionSign.lasts(sign, times) + 0.3, () => [
    AutoMovieMotionSign.give({
      id: "gesture", location: here(), from: at(STAGE_START.id, BEGIN), body: "a", sign, side, stood: STAGE_START, ...(both === undefined ? {} : { both }), ...(times === undefined ? {} : { times }), ...(face === undefined ? {} : { face }),
    }),
    ...SIDES.filter((one) => !moves(one)).map((one) =>
      promised(`the ${one} hand stays`, here(), at("gesture/shown"), { type: "distance", from: held(onPart("a", `${one}Palm`), STAGE_START), to: onPart("a", `${one}Palm`) }, { most: 0.05 })),
    ...also,
  ]);
}
export namespace signCase {
  /** How the sign is given, with further acts and promises. */
  export interface IGiven extends Partial<Pick<AutoMovieMotionSign.IGive, "side" | "both" | "times" | "face">> {
    readonly also?: readonly IAutoMovieStagingStatement[];
  }
}

/** Seconds of standing before the sign. */
const BEGIN: number = 0.3;
