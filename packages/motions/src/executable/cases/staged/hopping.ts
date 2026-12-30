import type { IAutoMovieFrameMass, IAutoMovieStagingStatement } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { onPart } from "../../../internal/statement/onPart";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { AutoMovieMotionJump } from "../../../templates/locomotion/airborne/AutoMovieMotionJump";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { AXES } from "./AXES";
import { bodySeen as seen } from "./bodySeen";
import { GROUND_TOP } from "./GROUND_TOP";
import { limbs } from "./limbs";
import { promised } from "./promised";

/** The person `a` jumps on the spot in the act `hop`, and what is promised of it. */
export function hopping({ apex, ...jump }: hopping.IHop): readonly IAutoMovieStagingStatement[] {
  const mass: IAutoMovieFrameMass = { type: "mass", bodies: ["a"] };
  const above = (part: string) => ({ type: "distance" as const, from: GROUND_TOP, to: onPart("a", part), along: AXES.up });
  return [
    AutoMovieMotionJump.jump({
      ...jump, id: "hop", location: here(), from: STAGE_START, body: "a", ahead: 0,
      absorbed: { hips: { y: -0.215, z: -0.15 }, chest: { z: 0.032 } },
      absorbs: 0.3, stands: 0.5,
    }),
    seen.moved(mass, "hop/takeoff", "hop/air", { least: apex - 0.04, most: apex + 0.04 }, AXES.up),
    ...SIDES.map((side) => promised(`the ${side} foot is in the air`, here(), at("hop/air"), above(`${side}ToePads`), { least: limbs.metre(0.02) })),
  ];
}
export namespace hopping {
  /** One hop on the spot. */
  export interface IHop extends Pick<AutoMovieMotionJump.IJump, "turns" | "still" | "sinks" | "pushes" | "low" | "flight"> {
    /** Expected rise in metres, measured independently of the duration of the flight. */
    readonly apex: number;
  }
}
