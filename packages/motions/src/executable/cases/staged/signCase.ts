import type { AutoMovieBodySide, IAutoMovieStagingNumber, IAutoMovieStagingStatement } from "@automovie/interface";

import { SIGNS } from "../../../internal/sign/SIGNS";
import { at } from "../../../internal/statement/at";
import { here } from "../../../internal/test/here";
import { assure } from "../../../internal/test/staging/assure";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { AutoMovieMotionSign } from "../../../templates/expression/expressive/AutoMovieMotionSign";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { bodySeen } from "./bodySeen";
import type { IStagedCase } from "./IStagedCase";
import { standingCase } from "./standingCase";

/** The person `a` stands and gives a sign in the act `gesture`. A hand that takes no part is promised to stay where it hangs. */
export function signCase(name: string, sign: AutoMovieMotionSign.Name | AutoMovieMotionSign.ISign, { side = "right", both, times, face, also = [] }: signCase.IGiven = {}): IStagedCase {
  const given: AutoMovieMotionSign.ISign = typeof sign === "string" ? SIGNS[sign] : sign;
  const { near, both: paired = false } = given;
  // Without a wish of their own both hands go along with a back that bends.
  const rides: boolean = near.lead === undefined && near.other === undefined && Object.keys(near.bends ?? {}).some((key) => /^(chest|spine)|Shoulder/.test(key));
  const moves = (one: AutoMovieBodySide): boolean => rides || (one === side ? near.lead !== undefined : (both ?? paired) || near.other !== undefined);
  const said = (): AutoMovieMotionSign.IPhrase.ISaid => {
    const choice = { sign, times: { passes: 0, cycle: 0.5, keep: 1, overlap: 0.2, back: 0.5, ...given.times, ...times } };
    assure(hasPoses(choice), () => `${name} needs a far pose for the requested passes`);
    return choice;
  };
  return standingCase(name, null, () => [
    AutoMovieMotionSign.give({
      id: "gesture", location: here(), from: at(STAGE_START.id, BEGIN), body: "a", side, stood: STAGE_START,
      ...said(), ...(both === undefined ? {} : { both }), ...(face === undefined ? {} : { face }),
    }),
    ...SIDES.filter((one) => !moves(one)).map((one) =>
      bodySeen.moved(`${one}Palm`, STAGE_START.id, "gesture/shown", { most: 0.05 })),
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

/** Dynamic catalogue choices must have the poses their timing visits. */
function hasPoses(choice: Pick<AutoMovieMotionSign.IGive, "sign" | "times">): choice is AutoMovieMotionSign.IPhrase.ISaid {
  const { sign, times } = choice;
  if (times.passes === 0 && times.ends === undefined && times.keep === 1) return true;
  const given: AutoMovieMotionSign.ISign<IAutoMovieStagingNumber> = typeof sign === "string" ? SIGNS[sign] : sign;
  return given.far !== undefined;
}

/** Seconds of standing before the sign. */
const BEGIN: number = 0.3;
