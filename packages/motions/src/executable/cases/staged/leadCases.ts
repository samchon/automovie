import { AutoMovieArchetypeDog } from "@automovie/archetypes";
import type { AutoMovieBodySide, IAutoMovieFrameReference } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { onPart } from "../../../internal/statement/onPart";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionForce } from "../../../primitives/outside/AutoMovieMotionForce";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { AXES } from "./AXES";
import { BEGIN } from "./BEGIN";
import type { IStagedCase } from "./IStagedCase";
import { companyCase } from "./companyCase";
import { gripOf } from "./gripOf";
import { hungLine } from "./hungLine";
import { partModel } from "./partModel";
import { propAct } from "./propAct";
import { softMatter } from "./softMatter";
import { takesMatter } from "./takesMatter";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { outOf } from "../../../internal/whole-body/outOf";

/**
 * A handler has the end of a dog's lead in one hand, closes the other one on the lead, draws it up and lets it go.
 *
 * The lead is drawn in the curve in which it hangs between the ring of the collar and the hands. All places and seconds are
 * chosen.
 */
export function leadCases(): readonly IStagedCase[] {
  return [led("right", 2, 0.5), led("right", 3, 0.75), led("left", 2, 0.5)];
}

/** The hand closes in the first seconds of the act and opens in as many at its end. */
function led(side: AutoMovieBodySide, seconds: number, closes: number): IStagedCase {
  const right: boolean = side === "right";
  /** Metres of the lead from the ring to the hand that takes it, and from there to its end. */
  const [near, rest] = [0.9, 0.3] as const;
  const [other, own] = [otherOf(side), outOf(side)];
  const [ring, taken, end] = [onPart("dog", "lead"), onPart("cord", "taken"), onPart("cord", "end")];
  const { a: pads, b: ends } = gripOf({ side: other, on: worldAt({ x: -0.2 * own, y: 1, z: 0.3 }), fingers: AXES.ahead });
  // Three quarters of the way from the ring to the hand, and a tenth of its height lower.
  const hangs: IAutoMovieFrameReference = { type: "between", members: [{ frame: ring, weight: 1 }, { frame: pads, weight: 2.6 }, { frame: { type: "projected", from: pads, onto: ["ground"] }, weight: 0.4 }] };
  const [from, raised] = [BEGIN, worldAt({ x: 0.1 * own, y: 0.95, z: 0.34 })];
  return companyCase(`lead-hold-${side}-${seconds}s`, {
    seconds: 0.3 + seconds + 0.3,
    // The ring is on the left side of the dog, so a dog on the left faces the handler's back.
    things: () => [placeModel({
      declaration: partModel("dog", AutoMovieArchetypeDog.part({ massKg: AutoMovieArchetypeDog.REFERENCE.mass, collar: { width: 0.03, thickness: 0.005, leadLength: 0.04, leadRadius: softMatter.CORDS.lead.radius } })),
      at: right ? { x: -0.75, y: 0, z: 0.05 } : { x: 0.75, y: 0, z: 0.65 }, facing: right ? 0 : 180, fixed: true,
    }), hungLine({ id: "cord", matter: "lead", begins: "ring", stretches: [{ to: "taken", length: near }, { to: "end", length: rest }] })],
    does: () => [
      propAct.joins("ring holds", STAGE_START, { a: onPart("cord", "ring"), b: ring, hold: propAct.ANYHOW }, null),
      // Hands may bring its ends together and never draw them farther apart than it is long.
      AutoMovieMotionForce.pull({ id: "lead ties", location: here(), from: STAGE_START, a: ring, b: end, over: [taken], length: near + rest, stretch: null, lasts: null }),
      propAct.leads("other hand", STAGE_START, pads, [[ends, 0.3], [ends, seconds + 0.3]], propAct.within(35)), propAct.shapes("other hand holds", STAGE_START, other, FINGERS.pinched, 0.1, null),
      propAct.joins("end is held", STAGE_START, { a: end, b: pads, hold: propAct.ANYHOW, closes: 0.3 }, null), propAct.joins("lead hangs", STAGE_START, { a: taken, b: hangs, hold: propAct.ANYHOW }, at("takes/arrival1")),
      ...takesMatter({
        id: "takes", side, site: taken, from, reaches: closes - 0.1, closes: 0.1, fingers: { x: -own * Math.SQRT1_2, y: 0, z: Math.SQRT1_2 },
        places: [], until: at("lifts/end"),
      }),
      propAct.brings("lifts", at("takes/arrival1"), [propAct.comes(taken, raised, 0.4, propAct.ANYHOW)], seconds - 2 * closes - 0.4),
      propAct.home(at("lifts/end"), side, closes), ...propAct.steadies("lead hangs again", side, at("lifts/end"), { a: hangs, b: taken, hold: propAct.ANYHOW }, 0.3, null),
    ],
  });
}
