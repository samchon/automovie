import { AutoMovieArchetypeHarp, AutoMovieArchetypeUprightPiano } from "@automovie/archetypes";
import type { IAutoMovieStagingGroup, IAutoMovieVector3 } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { keptFrom } from "../../../internal/statement/keptFrom";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/test/staging/onPart";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionHandling } from "../../../templates/interaction/handling/AutoMovieMotionHandling";
import type { IStagedCase } from "./IStagedCase";
import { companyCase } from "./companyCase";
import { handShown } from "./handShown";
import { placeOnSeat } from "./placeOnSeat";
import { placeSitter } from "./placeSitter";
import { promised } from "./promised";
import { propAct } from "./propAct";
import { seated } from "./seated";
import { voiceOf } from "./voiceOf";

/**
 * Three notes of the right hand on the keys of a piano, with and without the pedal, and on the
 * strings of a harp, each under the finger that plays it.
 *
 * All seconds and the sizes of the piano are chosen.
 */
export function keyboardCases(): readonly IStagedCase[] {
  return [
    companyCase("handling-play-piano", { seconds: 2.6, things: () => [piano({ x: -0.209, y: 0.239, z: 0.9325 })], does: () => [curved(), ...played()] }),
    pedalled(), plucked(),
  ];
}

/** White notes by their numbers on a keyboard of 88 keys and by their pitch, and the fingers that play them. */
const NOTES = [{ key: 40, pitch: 60, digit: "Index" }, { key: 42, pitch: 62, digit: "Middle" }, { key: 44, pitch: 64, digit: "Ring" }] as const;

/** Seconds to the first note, from note to note, and of a note. */
const FIRST: number = 0.8;
const BEAT: number = 0.5;
const NOTE: number = 0.4;

/** Metres by which a key goes down, and degrees by which a pedal does. */
const DIP: number = 0.01;
const TRAVEL: number = 7.25;

/** Each finger comes to its key, presses it down and lets it up. */
function played(): readonly IAutoMovieStagingGroup[] {
  return NOTES.map(({ key, digit }, index) => propAct.drives({
    id: `note${index}`, from: at(STAGE_START.id, FIRST + index * BEAT - 0.3), join: { a: onPart("piano", `key${key}`), b: facing(onPart("a", `right${digit}Pad`)), hold: voiceOf.TIP },
    joint: ["piano", `key${key}`], arrives: 0.25, values: [[DIP, 0.05], [DIP, NOTE - 0.1], [0, 0.05]], lasts: 0.02,
  }));
}

function curved(): IAutoMovieStagingGroup {
  return handShown({ shape: "rounded", from: at(STAGE_START.id, 0.1), arrives: 0.4, lasts: null });
}

/** Whoever sits has the right heel on the floor and the ball of that foot on the pedal under all three notes. */
function pedalled(): IStagedCase {
  const pedal = onPart("piano", "damperPedal");
  const ball = onPart("a", "rightToePads");
  const ground = onPart("ground", "top");
  return companyCase("handling-play-piano-pedal", {
    seconds: 3.2, persons: [], boxes: [stool()],
    things: () => [placeSitter({ id: "a", person: "m-average", on: { x: 0, y: seated.HEIGHT, z: 0 } }), piano({ x: -0.059, y: 0, z: 0.955 })],
    does: () => [
      AutoMovieMotionContact.bear({
        id: "a sits", location: here(), from: STAGE_START, lasts: null, balanced: ["a"], pose: UNSTATED,
        ends: [
          { a: onPart("stool", "top"), b: onPart("a", "seat"), hold: placeOnSeat.LEANS }, ...placeOnSeat.soles({ left: ground }),
          // The foot tips over its heel, which stays.
          { a: ground, b: onPart("a", "rightHeel"), hold: { ...keptFrom(STAGE_START), turnX: { type: "open" } } },
        ],
      }),
      curved(), ...played(),
      propAct.drives({ id: "pedals", from: STAGE_START, join: { a: pedal, b: facing(ball), hold: propAct.nearly(35) }, joint: ["piano", "damperPedalHinge"], arrives: 0.5, values: [[TRAVEL, 0.2], [TRAVEL, 1.7], [0, 0.2]], lasts: 0.05 }),
      propAct.passes("the foot comes back", at("pedals/end"), [propAct.comes(ball, { type: "held", frame: ball, at: STAGE_START }, 0.4)]),
    ],
  });
}

/** Each finger lies on its string and leaves it as the note begins to sound. */
function plucked(): IStagedCase {
  const [first, ...others] = NOTES.map(({ pitch, digit }, index) => voiceOf(digit, onPart("a", `right${digit}Pad`), [[onPart("harp", `string${pitch}`), FIRST - 0.15 + index * BEAT, 0.15]], { hold: voiceOf.STRING, clear: 0.02 }));
  return seated(companyCase("handling-play-harp", {
    seconds: 2.6,
    things: () => [placeModel({ declaration: AutoMovieArchetypeHarp.create({ location: here(), id: "harp", ...AutoMovieArchetypeHarp.REFERENCE }), at: { x: -0.12, y: 0, z: 0.2 }, fixed: true })],
    does: () => [
      curved(), AutoMovieMotionHandling.play({ id: "plays", location: here(), from: STAGE_START, voices: [first!, ...others], supports: [], stance: UNSTATED }),
      ...NOTES.map(({ pitch, digit }) => promised(`the ${digit} is off its string`, here(), at(`plays/way/${digit}/end`, 0.15), { type: "distance", from: onPart("harp", `string${pitch}`), to: onPart("a", `right${digit}Pad`) }, { least: 0.004 })),
    ],
  }));
}

function stool(): ReturnType<typeof placeBox> {
  return placeBox({ id: "stool", half: { x: 0.18, y: seated.HEIGHT / 2, z: 0.18 }, mass: null, at: { x: 0, y: seated.HEIGHT / 2, z: 0 } });
}

/** An upright piano whose keyboard looks at whoever faces +Z. */
function piano(place: IAutoMovieVector3): IPlacedModel {
  return placeModel({
    at: place, facing: 180, fixed: true,
    declaration: AutoMovieArchetypeUprightPiano.create({
      location: here(), id: "piano", width: 1.53, height: 1.21, depth: 0.61, mass: 228, keyHeight: 0.711, octave: 0.165, keyLength: 0.15, blackLength: 0.095, dip: DIP, blackRise: 0.0127, white: 0.02, blackWidth: 0.0137, gap: 0.001,
      cheek: 0.06, fallboard: 0.015, bedThickness: 0.04, pedal: { right: 0.09, restHeight: 0.067, projection: 0.095, width: 0.047, depth: 0.115, thickness: 0.012, travel: TRAVEL },
    }, 1),
  });
}
