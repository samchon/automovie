import type { AutoMovieHumanSide, IAutoMovieInstantReference, IAutoMovieStagingStatement, IAutoMovieStagingValue } from "@automovie/interface";

import { after } from "../../../internal/statement/after";
import { at } from "../../../internal/statement/at";
import { held } from "../../../internal/statement/held";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/test/staging/onPart";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import type { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionSocial } from "../../../templates/interaction/social/AutoMovieMotionSocial";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen as seen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { digitBends } from "./digitBends";
import { goesHome } from "./goesHome";
import { handShown } from "./handShown";
import { outAt } from "./outAt";
import { promised } from "./promised";
import { propAct } from "./propAct";

/**
 * Two players beat with their fists on one clock, show a sign at one moment and take the hand back.
 *
 * All places, degrees and seconds are chosen.
 */
export function signGameCases(): readonly IStagedCase[] {
  return [
    round("play-rock-paper-scissors-rock-paper", { signs: ["rock", "paper"] }), round("play-rock-paper-scissors-paper-scissors", { signs: ["paper", "scissors"] }), round("play-rock-paper-scissors-scissors-rock", { signs: ["scissors", "rock"] }),
    // The first player wins, and both faces show it.
    round("social-rock-paper-scissors-open", { signs: ["scissors", "paper"], other: "f-average", reacts: true }),
    round("social-rock-paper-scissors-onPalm", { signs: ["rock", "scissors"], other: "f-average", reacts: true, onPalm: true }),
  ];
}

type ISign = keyof typeof SIGNS;

/** The shape of each sign and the fingers that it leaves straight. */
const SIGNS = {
  rock: { shape: "fist", straight: [] }, scissors: { shape: "two", straight: ["Index", "Middle"] }, paper: { shape: "flat", straight: ["Index", "Middle", "Ring", "Little"] },
} as const satisfies Record<string, { readonly shape: handShown.IHand["shape"]; readonly straight: readonly string[] }>;
const PEOPLE = ["a", "b"] as const;

interface IRound {
  readonly signs: readonly [ISign, ISign];

  /** Who plays against the first one. An average man when absent. */
  readonly other?: companyCase.IPerson["person"];

  /** Whether the winner grins and the loser winces. */
  readonly reacts?: boolean;

  /** Whether the first player beats the fist onto the own left palm. */
  readonly onPalm?: boolean;
}

function round(name: string, { signs, other, reacts = false, onPalm = false }: IRound): IStagedCase {
  const [raises, opens, stays, count] = [0.6, 0.25, 1.3, 3] as const;
  const cycle: number = 0.5;
  /** A palm before the own chest, metres to the left, up from the chest and ahead, whose thumb looks up. */
  const before = (person: string, up: number) => outAt({ x: -0.1, y: up, z: 0.36 }, AXES.left, AXES.ahead, held(onPart(person, "chest"), STAGE_START));
  const palm = (person: string, side: AutoMovieHumanSide = "right") => onPart(person, `${side}Palm`);
  const [first, second] = PEOPLE.map((person) => propAct.comes(palm(person), before(person, UP), raises, STEADY));
  const [low, ...others] = [[DOWN, 0.5], [UP, 1]].flatMap(([up, share]) => PEOPLE.map((person): AutoMovieMotionReach.IRepeat["places"][number] => ({ end: palm(person), target: before(person, up!), hold: STEADY, share: share!, sets: null })));
  const [bend, ...bends] = PEOPLE.flatMap((person, index) => digitBends(person, "right", SIGNS[signs[index]!].shape));
  return companyCase(name, {
    seconds: 0.3 + raises + count * cycle + opens + stays + 0.6 + 0.3, persons: [{ id: "a" }, { id: "b", at: { x: 0, y: 0, z: 1.2 }, facing: 180, ...(other === undefined ? {} : { person: other }) }],
    does: () => [
      propAct.brings("raise", BEGIN, [first!, second!], 0), ...PEOPLE.map((person) => handShown({ person, shape: "fist", from: BEGIN, arrives: 0.4, lasts: at("plays/thrown") })),
      AutoMovieMotionSocial.rockPaperScissors({
        id: "plays", location: here(), from: at("raise/end"), pumps: { touches: [], period: { least: cycle, most: cycle }, count, places: [low!, ...others] },
        places: PEOPLE.map((person) => { const { arrives: _, ...place } = propAct.comes(palm(person), before(person, DOWN), 0, STEADY); return place; }),
        signs: [bend!, ...bends], opens, stays, returns: PEOPLE.map((person) => goesHome({ person, arrives: 0.6 })), stance: { bearings: [], balanced: [] },
      }),
      // The palm that is beaten lies under the lowest place of the fist.
      ...(onPalm ? [
        propAct.brings("offers", BEGIN, [propAct.comes(palm("a", "left"), outAt({ x: -0.06, y: DOWN - 0.055, z: 0.36 }, AXES.up, { x: -1, y: 0, z: 0.4 }, held(onPart("a", "chest"), STAGE_START)), raises, STEADY)], at("plays/thrown")), propAct.home(at("offers/end"), "left"),
        seen.apart(palm("a"), palm("a", "left"), "low", { most: 0.07 }),
      ] : []),
      { ...after("low", at("raise/end"), 2.5 * cycle), location: here() },
      seen.moved(palm("a"), "raise/end", "low", { least: 0.08 }, AXES.down), seen.moved(palm("b"), "raise/end", "low", { least: 0.08 }, AXES.down),
      ...PEOPLE.flatMap((person, index) => FINGERS_SHOWN.flatMap((finger) => [
        bent(person, finger, "low", { least: 60 }), ...["shown", "leaves"].map((when) => bent(person, finger, `plays/${when}`, SIGNS[signs[index]!].straight.some((one) => one === finger) ? { most: 15 } : { least: 60 })),
      ])),
      ...(reacts ? [shows("a", ["mouthSmileLeft", "mouthSmileRight"]), shows("b", ["eyeSquintLeft", "eyeSquintRight", "mouthPressLeft", "mouthPressRight"])] : []),
    ],
  });
}

/** The first joint of a finger of the right hand. */
function bent(person: string, finger: string, when: string, within: { readonly least?: number; readonly most?: number }): IAutoMovieStagingStatement {
  return promised(`the ${finger} of ${person} at ${when.replace("/", " ")}`, here(), at(when), { type: "coordinate", coordinate: { body: person, of: `right${finger}Proximal`, axis: "flexion" } }, within);
}

/** Channels of a face that rise a little after the signs are seen, and stay. */
function shows(person: string, channels: readonly [string, ...string[]]): IAutoMovieStagingStatement {
  const values = (value: number): readonly [IAutoMovieStagingValue, ...IAutoMovieStagingValue[]] => {
    const [first, ...others] = channels.map((of) => ({ of, value }));
    return [first!, ...others];
  };
  return AutoMovieMotionPosture.play({
    id: `${person} reacts`, location: here(), from: at("plays/shown", 0.2), body: person, pace: { type: "eased" }, keys: [{ when: 0, values: values(0) }, { when: 0.35, values: values(0.7) }, { when: 0.8, values: values(0.6) }],
  });
}

const BEGIN: IAutoMovieInstantReference = at(STAGE_START.id, 0.3);
const FINGERS_SHOWN = ["Index", "Middle", "Ring", "Little"] as const;

/** Metres over the joint of the chest between which a fist beats. */
const [UP, DOWN] = [-0.03, -0.16] as const;
const STEADY = propAct.within(20);
