import type { IAutoMovieFrameMass, IAutoMovieStagingStatement } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { held } from "../../../internal/statement/held";
import { onPart } from "../../../internal/statement/onPart";
import { here } from "../../../internal/test/here";
import { STAGE_GRAVITY } from "../../../internal/test/staging/STAGE_GRAVITY";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { AutoMovieMotionJump } from "../../../templates/locomotion/airborne/AutoMovieMotionJump";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { AXES } from "./AXES";
import { limbs } from "./limbs";
import { promised } from "./promised";

/** The person `a` jumps on the spot in the act `hop`, and what is promised of it. */
export function hopping({ apex, still, ...jump }: hopping.IHop): readonly IAutoMovieStagingStatement[] {
  const mass: IAutoMovieFrameMass = { type: "mass", bodies: ["a"] };
  const above = (part: string) => ({ type: "distance" as const, from: onPart("ground", "top"), to: onPart("a", part), along: AXES.up });
  return [
    AutoMovieMotionJump.jump({ ...jump, id: "hop", location: here(), from: STAGE_START, body: "a", still, flight: hopping.airtime(apex) }),
    promised("it rises to its height", here(), at("hop/air"), { type: "distance", from: held(mass, at("hop/takeoff")), to: mass, along: AXES.up }, { least: apex - 0.04, most: apex + 0.04 }),
    ...SIDES.map((side) => promised(`the ${side} foot is in the air`, here(), at("hop/air"), above(`${side}ToePads`), { least: limbs.metre(0.02) })),
  ];
}
export namespace hopping {
  /** One hop on the spot. */
  export interface IHop extends Pick<AutoMovieMotionJump.IJump, "sinks" | "pushes" | "dips" | "turns"> {
    /** Seconds of standing from the begin of the staging. */
    readonly still: number;

    /** Metres by which the body rises after it has left the ground. */
    readonly apex: number;
  }

  /** Seconds in the air, up to this height and down again. */
  export function airtime(apex: number): number {
    return 2 * Math.sqrt((2 * apex) / STAGE_GRAVITY);
  }
}
