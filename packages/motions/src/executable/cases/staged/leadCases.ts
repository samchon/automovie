import { AutoMovieArchetypeDog } from "@automovie/archetypes";
import type { AutoMovieBodySide } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { onPart } from "../../../internal/statement/onPart";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { AXES } from "./AXES";
import { BEGIN } from "./BEGIN";
import type { IStagedCase } from "./IStagedCase";
import { companyCase } from "./companyCase";
import { gripOf } from "./gripOf";
import { propAct } from "./propAct";
import { softMatter } from "./softMatter";
import { softThing } from "./softThing";
import { takesMatter } from "./takesMatter";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { outOf } from "../../../internal/whole-body/outOf";

/**
 * A handler has the end of a dog's lead in one hand, closes the other one on the lead, draws it up and lets it go.
 *
 * The lead is a cord that hangs between the ring of the collar and the hands. All places and seconds are chosen.
 */
export function leadCases(): readonly IStagedCase[] {
  return [led("right", 2, 0.5), led("right", 3, 0.75), led("left", 2, 0.5)];
}

/** The hand closes in the first seconds of the act and opens in as many at its end. */
function led(side: AutoMovieBodySide, seconds: number, closes: number): IStagedCase {
  const right: boolean = side === "right";
  const [other, own] = [otherOf(side), outOf(side)];
  const [ring, taken, end] = [onPart("dog", "lead"), onPart("cord", "taken"), onPart("cord", "end")];
  const { a: pads, b: ends } = gripOf({ side: other, on: worldAt({ x: -0.2 * own, y: 1, z: 0.3 }), fingers: AXES.ahead });
  const [from, raised] = [BEGIN, worldAt({ x: 0.1 * own, y: 0.95, z: 0.34 })];
  return companyCase(`lead-hold-${side}-${seconds}s`, {
    seconds: 0.3 + seconds + 0.3,
    // The ring is on the left side of the dog, so a dog on the left faces the handler's back.
    things: () => [placeModel({
      declaration: AutoMovieArchetypeDog.create({ location: here(), id: "dog", mass: AutoMovieArchetypeDog.REFERENCE.mass, collar: { width: 0.03, thickness: 0.005, leadLength: 0.04, leadRadius: softMatter.CORDS.lead.radius } }, 1),
      at: right ? { x: -0.75, y: 0, z: 0.05 } : { x: 0.75, y: 0, z: 0.65 }, facing: right ? 0 : 180, fixed: true,
    })],
    // Its `+X` leaves the dog to the side of the handler.
    boxes: [softThing.cord({ id: "cord", in: ring, matter: "lead", from: ORIGIN, to: { x: 1.2, y: 0, z: 0 }, sites: { ring: 0, taken: 0.75, end: 1 } })],
    does: () => [
      propAct.joins("ring holds", STAGE_START, { a: onPart("cord", "ring"), b: ring, hold: propAct.ANYHOW }, null),
      propAct.leads("other hand", STAGE_START, pads, [[ends, 0.3], [ends, seconds + 0.3]], propAct.within(35)), propAct.shapes("other hand holds", STAGE_START, other, FINGERS.pinched, 0.1, null),
      propAct.joins("end is held", STAGE_START, { a: end, b: pads, hold: propAct.ANYHOW, closes: 0.3 }, null),
      ...takesMatter({
        // The axes of the cord are those of the dog, which on the left faces the other way.
        id: "takes", side, site: taken, from, reaches: closes - 0.1, closes: 0.1, fingers: { x: Math.SQRT1_2, y: 0, z: right ? Math.SQRT1_2 : -Math.SQRT1_2 },
        places: [], until: at("lifts/end"),
      }),
      propAct.brings("lifts", at("takes/arrival1"), [propAct.comes(taken, raised, 0.4, propAct.ANYHOW)], seconds - 2 * closes - 0.4),
      propAct.home(at("lifts/end"), side, closes),
    ],
  });
}
