import type { AutoMovieBodySide } from "@automovie/interface";

import { OPEN } from "../../../internal/statement/OPEN";
import { OPEN_TURNS } from "../../../internal/statement/OPEN_TURNS";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { here } from "../../../internal/test/here";
import { onPart } from "../../../internal/statement/onPart";
import { outOf } from "../../../internal/whole-body/outOf";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionClosing } from "../../../primitives/closing/AutoMovieMotionClosing";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionGrappling } from "../../../templates/interaction/grappling/AutoMovieMotionGrappling";
import { AXES } from "./AXES";
import { BEGIN } from "./BEGIN";
import { bodySeen as seen } from "./bodySeen";
import type { IStagedCase } from "./IStagedCase";
import { companyCase } from "./companyCase";
import { goesHome } from "./goesHome";
import { graspOf } from "./graspOf";
import { limbs } from "./limbs";
import { palmsMeet } from "./palmsMeet";
import { propAct } from "./propAct";
import { placeSitter } from "./placeSitter";
import { seatOf } from "./seatOf";
import { sitsStill } from "./sitsStill";
import { tableAt } from "./tableAt";
import { tilted } from "../../../internal/whole-body/tilted";

/**
 * Two persons sit across a table with one elbow each on it, clasp hands, sway to one and to the
 * other, and one lays the back of the other's hand on the table.
 *
 * All places, degrees and seconds are chosen.
 */
export function armWrestleCases(): readonly IStagedCase[] {
  return [wrestled("one", "right"), wrestled("other", "right"), wrestled("one", "left")];
}

/** The first one is `a`. The palm of a right hand looks to the own left, and so the winner's hand goes there. */
function wrestled(winner: "one" | "other", side: AutoMovieBodySide): IStagedCase {
  const people = [{ id: "a", z: -SEAT, facing: 0 }, { id: "b", z: SEAT, facing: 180 }] as const;
  const ahead = (who: "one" | "other"): number => ((who === "one") === (side === "right") ? 1 : -1);
  const palm = onPart("a", `${side}Palm`);
  const loser: string = winner === "one" ? "b" : "a";
  const goes = (x: number, arrives: number): propAct.IStop => [worldAt({ x, y: CLASP, z: 0 }), arrives];
  const sways: readonly [propAct.IStop, ...propAct.IStop[]] = [goes(ahead("one") * SWAY, 1), goes(ahead("other") * SWAY, 1), goes(ahead(winner) * SWAY, 1)];
  const [arrives, loads, pins, stays, back] = [1.25, 0.3, 0.6, 0.5, 1];
  const outward: number = -outOf(side);
  return companyCase(`social-arm-wrestle-${winner}-wins${side === "left" ? "-left-handed" : ""}`, {
    seconds: 0.3 + arrives + loads + 3 + pins + stays + back + 0.3, persons: [],
    things: (person) => people.flatMap(({ id, z, facing: turned }) => [placeSitter({ id, person, on: { x: 0, y: seatOf.HEIGHT, z }, facing: turned }), seatOf({ id: `stool-${id}`, z })]),
    tables: [tableAt({ x: 0, y: TOP, z: 0 }, { x: 0.5, z: 0.27 })],
    does: () => [
      ...people.map(({ id }) => sitsStill(id, here(), onPart(`stool-${id}`, "seat"))),
      AutoMovieMotionGrappling.hold({
        id: "bout", location: here(), from: BEGIN, arrives, loads, lasts: at("pinned/end"), stance: UNSTATED, returns: people.map(({ id }) => goesHome({ person: id, side, arrives: back })),
        holds: [
          { grip: palmsMeet(palm, onPart("b", `${side}Palm`), "along", 35), closes: graspOf({ side, on: "b", open: "eased" }) },
          // The elbows stay where they were planted. Each is on the side of its own shoulder.
          ...people.map(({ id, z }) => ({ grip: { a: onPart(id, `${side}Elbow`), b: facing(tableAt.spot({ x: Math.sign(z) * outward * 0.06, z: Math.sign(z) * 0.17 })), hold: OPEN_TURNS }, closes: null })),
        ],
      }),
      propAct.leads("sways", at("bout/closed"), palm, sways, OPEN_TURNS),
      AutoMovieMotionContact.rest({
        id: "pinned", location: here(), from: at("sways/end"), a: onPart("table", "top"), b: onPart(loser, `${side}HandBack`), hold: { ...tilted(50), x: OPEN, z: OPEN }, arrives: pins, lasts: stays, stance: UNSTATED,
      }),
      AutoMovieMotionClosing.close({ ...graspOf({ person: "b", side, on: "a", open: "eased" }), id: "answers", location: here(), from: at("bout/begin"), arrives: at("bout/contact"), closes: at("bout/closed"), lasts: at("bout/leaves") }),
      seen.past(palm, worldAt(ORIGIN), ahead(winner) === 1 ? AXES.left : AXES.right, "pinned/contact", { least: limbs.metre(0.1) }),
    ],
  });
}

/** Metres from the middle of the table to each seat, of the table top, and of the clasp over an upright forearm. */
const SEAT: number = 0.5;
const TOP: number = 0.736;
const CLASP: number = 1.02;

/** Metres of a sway, some degrees of a forearm. */
const SWAY: number = 0.03;
