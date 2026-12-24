import { AutoMovieArchetypeDog } from "@automovie/archetypes";
import type { AutoMovieHumanSide } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { companyCase } from "./companyCase";
import { propAct } from "./propAct";

/**
 * A handler closes a hand on the lead of a dog that stands beside them, keeps it and lets it go.
 *
 * All places and seconds are chosen.
 *
 * @todo The lead waits for a cord of the model whose place its ends and its weight decide. It is a
 *   straight bar until then, so the dog stands and its lead stays level.
 */
export function leadCases(): readonly IStagedCase[] {
  return [led("right", 2, 0.5), led("right", 3, 0.75), led("left", 2, 0.5)];
}

/** The hand closes in the first seconds of the act and opens in as many at its end. */
function led(side: AutoMovieHumanSide, seconds: number, closes: number): IStagedCase {
  const right: boolean = side === "right";
  return companyCase(`lead-hold-${side}-${seconds}s`, {
    seconds: 0.3 + seconds + 0.3,
    // The lead goes out of the left side of the dog to the hand, so a dog on the left faces the handler's back.
    things: () => [placeModel({
      declaration: AutoMovieArchetypeDog.create({ location: here(), id: "dog", mass: AutoMovieArchetypeDog.REFERENCE.mass, collar: { width: 0.03, thickness: 0.005, leadLength: 1.2, leadRadius: LEAD } }, 1),
      at: right ? { x: -0.75, y: 0, z: 0.05 } : { x: 0.75, y: 0, z: 0.65 }, facing: right ? 0 : 180, fixed: true,
    })],
    does: () => [
      AutoMovieMotionContact.hold({
        ...barGrip.join(side, { on: onPart("dog", "lead"), radius: LEAD, turn: right ? 0 : 180 }), id: "leads", location: here(), from: at(STAGE_START.id, 0.3), arrives: closes, lasts: seconds - 2 * closes, stance: UNSTATED,
      }),
      propAct.shapes("hand closes", at(STAGE_START.id, 0.3), side, FINGERS.fist, closes, at("leads/end")), propAct.home(at("leads/end"), side, closes),
    ],
  });
}

/** Radius of the lead. */
const LEAD: number = 0.005;
