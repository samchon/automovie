import { AutoMovieArchetypeEarbuds, AutoMovieArchetypeHeadphones, AutoMovieArchetypePhone } from "@automovie/archetypes";
import type { AutoMovieHumanSide, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { AXES } from "./AXES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { bodySeen as seen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { goesAlong } from "./goesAlong";
import { gripOf } from "./gripOf";
import { handHangs } from "./handHangs";
import { inHand } from "./inHand";
import { limbs } from "./limbs";
import { outAt } from "./outAt";
import { playRows } from "./playRows";
import { propAct } from "./propAct";
import { standsUntil } from "./standsUntil";
import { tilted } from "../../../internal/whole-body/tilted";
import { workBench } from "./workBench";
import { shoulders } from "../../../internal/expression/shoulders";
import { says } from "./says";

/**
 * Calls at the ear, earbuds out of their case and into it, and headphones on, round the neck, off and off one ear.
 *
 * All metres, degrees and seconds are chosen.
 */
export function techCases(): readonly IStagedCase[] {
  return [calls(), callsWalking(), cradles(), earbuds("on"), earbuds("off"), puts(), slipsToNeck(), takesOff(), freesOneEar()];
}

const BEGIN: IAutoMovieInstantReference = at(STAGE_START.id, 0.3);
const { loose, lying } = inHand;
const { SQUARE, joins, nearly, steadies } = propAct;

/** The back of the phone lies on the fingers of the right hand, and the thumb stays free. */
const ON_BACK = { at: { x: 0, y: 0.06, z: 0 }, out: AXES.back, fingers: { x: -0.5, y: 0.8660254, z: 0 }, before: { y: 0.02, z: 0.03 } } as const;
const { Index, Middle, Ring, Little } = FINGERS.cupped;

/** From the ear to the mouth, and to the shoulder: metres up and ahead of the head. */
const ALONG = { mouth: { up: -0.75, ahead: 0.65 }, shoulder: { up: -0.35, ahead: 0.95 } } as const;

const phone = (): IPlacedModel => loose(AutoMovieArchetypePhone.create({ location: here(), id: "phone", model: "iphone16" }));
const SCREEN: IAutoMovieFrameReference = onPart("phone", "face");

/** Its `+Y` looks out of the glass and its `+Z` down to the microphone. */
const EARPIECE: IAutoMovieFrameReference = onPart("phone", "earpiece");

/** Before the breast, wherever it goes, with the glass toward the eyes. Of the breastbone `+X` looks to the right, `+Y` ahead and `+Z` up. */
const VIEW: IAutoMovieFrameReference = outAt(limbs.arms({ x: 0.14, y: 0.43, z: 0 }), { x: 0, y: -0.87, z: 0.5 }, { x: 0, y: -0.5, z: -0.87 }, onPart("a", "sternum"));

/** At the right ear, whose `+X` looks back, `+Y` out of the head and `+Z` up. */
function atEar({ up, ahead }: (typeof ALONG)[keyof typeof ALONG]): IAutoMovieFrameReference {
  return outAt(limbs.arms({ x: 0, y: 0.01, z: 0 }), { x: 0, y: -1, z: 0 }, { x: -ahead, y: 0, z: up }, onPart("a", "rightEar"));
}

/** Seconds from the begin until the phone is at the ear, and from there until it has been hung up. */
const RINGS = 0.3 + 0.7 + 0.6 + 0.12 + 0.7;
const HANGS = 0.7 + 0.5 + 0.12;

/** The phone is raised and answered, is at the ear until a moment, and is looked at again and hung up. */
function called(along: (typeof ALONG)[keyof typeof ALONG], until: IAutoMovieInstantReference): readonly IAutoMovieStagingStatement[] {
  const taps = (id: string, from: string, waits: number) => propAct.presses(id, at(from), "rightThumbPad", [[shifted(SCREEN, { z: 0.02 }), waits, 0.1]], { hold: nearly(60), clear: 0.015 });
  return [
    propAct.shapes("holds", STAGE_START, "right", { Index, Middle, Ring, Little }, 0.2, null), propAct.leads("shows", BEGIN, SCREEN, [[VIEW, 0.7]]), taps("answers", "shows/arrival0", 0.6),
    propAct.brings("listens", at("answers/end"), [propAct.comes(EARPIECE, atEar(along), 0.7, nearly(12))], until), propAct.leads("shows again", at("listens/end"), SCREEN, [[VIEW, 0.7]]), taps("hangs up", "shows again/arrival0", 0.5),
    seen.apart(EARPIECE, "rightEar", ["listens/brought", "listens/end"], { most: 0.02 }), ...["answers", "hangs up"].map((id) => seen.apart("rightThumbPad", SCREEN, `${id}/contact0`, { most: 0.03 })),
  ];
}

/** Somebody greets, listens with two nods and hangs up. */
function calls(): IStagedCase {
  const [tilts, nods, low] = [{ "head.abduction": 5, "head.flexion": 0 }, { "head.abduction": 5, "head.flexion": 6 }, { "head.abduction": 0, "head.flexion": 0 }];
  return companyCase("tech-phone-call", {
    seconds: RINGS + 2.8 + HANGS + 0.8, things: () => [phone()],
    does: () => [
      says("greets", "a", at("listens/brought"), 0.7), inHand.pinched("phone", ON_BACK), ...called(ALONG.mouth, at("listens/brought", 2.8)), propAct.home(at("hangs up/end"), "right", 0.6),
      playRows("nods", RINGS - 0.5, [[0, low], [0.5, tilts], [1.2, tilts], [0.4, nods], [0.4, tilts], [0.4, nods], [0.4, tilts], [0.5, low]]),
      // The microphone is ahead of the ear and under it, by the mouth.
      seen.past(onPart("phone", "microphone"), EARPIECE, seen.AHEAD, "listens/brought", { least: 0.05 }), seen.past(onPart("phone", "microphone"), EARPIECE, seen.UP, "listens/brought", { most: -0.05 }),
    ],
  });
}

function callsWalking(): IStagedCase {
  const gait = { step: 0.6, steps: 10, seconds: 0.55 } as const;
  return companyCase("tech-phone-call-walking", {
    seconds: 0.3 + goesAlong.lasts(gait) + 0.8, persons: [{ id: "a", moves: true }], things: () => [phone()],
    does: () => [
      standsUntil("a", at("walks/begin")), goesAlong({ ...gait, id: "walks", from: BEGIN }), inHand.pinched("phone", ON_BACK), ...called(ALONG.mouth, at("listens/brought", 2)), says("says", "a", at("listens/brought"), 2), propAct.passes("hangs", at("hangs up/end"), [handHangs("right", 0.6)]),
      seen.moved(onPart("a"), "listens/brought", "listens/end", { least: limbs.leg(1.613) }, seen.AHEAD),
    ],
  });
}

/** The head bends over the phone and holds it on the raised shoulder, while the hand leaves it for a while. */
function cradles(): IStagedCase {
  const [free, bent] = [{ "head.abduction": 0, ...shoulders({}, ["right"]) }, { "head.abduction": 18, ...shoulders({ up: 20 }, ["right"]) }];
  const [settles, rests, hold] = [0.4, 1.8, 0.8];
  const lasts: number = hold + settles + rests + 0.4 + hold;
  return companyCase("tech-phone-cradle", {
    seconds: RINGS + lasts + HANGS + 0.8, things: () => [phone()],
    does: () => [
      inHand.pinched("phone", ON_BACK, at("lets go/begin")), ...called(ALONG.shoulder, at("listens/brought", lasts)), propAct.home(at("hangs up/end"), "right", 0.6),
      playRows("bends", RINGS + hold, [[0, free], [settles, bent], [rests + 0.2, bent], [0.4, free]]),
      joins("cradled", at("lets go/begin"), { a: EARPIECE, b: atEar(ALONG.shoulder), hold: nearly(12) }, at("takes back/lifts")),
      { ...propAct.home(at("bends/key1"), "right", 0.6), id: "lets go" },
      propAct.takes({ id: "takes back", from: at("bends/key1", rests - 0.5), thing: "phone", grip: gripOf({ ...ON_BACK, on: onPart("phone") }), lies: null, arrives: 0.5, loads: 0.1, closes: { digits: ["Index", "Middle", "Ring", "Little"], open: "cupped" } }),
      seen.apart("rightPalm", onPart("phone"), "lets go/arrival0", { least: limbs.metre(0.2) }),
    ],
  });
}

/** Metres from the mouth of a pocket down to the foot of a bud in it. */
const DEEP: number = 0.02925;

/** The left hand holds the case and its thumb the lid, while the right one brings one bud after the other. */
function earbuds(way: "on" | "off"): IStagedCase {
  const { earbud, chargingCase } = AutoMovieArchetypeEarbuds.REFERENCE;
  const order: readonly AutoMovieHumanSide[] = ["right", "left"];
  const slot = (side: AutoMovieHumanSide): IAutoMovieFrameReference => shifted(onPart("case", `${side}Slot`), { y: -DEEP });
  const worn = (side: AutoMovieHumanSide) => ({ a: onPart(`${side} bud`, "wear"), b: facing(onPart("a", `${side}Ear`)) });
  const goes = (side: AutoMovieHumanSide, from: IAutoMovieInstantReference): readonly IAutoMovieStagingStatement[] => {
    const thing: string = `${side} bud`;
    const put = { id: `puts ${side}`, from: at(`takes ${side}/end`), thing, arrives: 0.6, releases: 0.35, returns: null } as const;
    return [
      inHand.holds(thing, way === "on" ? { a: onPart(thing), b: slot(side) } : worn(side), at(`takes ${side}/lifts`)),
      propAct.takes({ id: `takes ${side}`, from, thing, grip: gripOf({ on: onPart(thing, "stemGrip") }), lies: null, arrives: 0.6, loads: 0.1, closes: { digits: ["Thumb", "Index"] }, holds: at(`puts ${side}/leaves`) }),
      way === "on" ? propAct.puts({ ...put, base: "wear", on: onPart("a", `${side}Ear`), hold: nearly(20) }) : propAct.puts({ ...put, on: slot(side) }),
      // The stem hangs under the ear.
      ...(way === "on" ? [seen.past(onPart(thing, "stemGrip"), onPart(thing, "wear"), seen.UP, `puts ${side}/end`, { most: 0 })] : [seen.apart(onPart(thing, "stemGrip"), onPart("case", `${side}Slot`), `puts ${side}/end`, { most: 0.03 })]),
    ];
  };
  return companyCase(`tech-earbuds-${way}`, {
    seconds: 6.6,
    things: () => [
      loose(AutoMovieArchetypeEarbuds.create({ location: here(), id: "case", kind: "chargingCase", ...chargingCase })),
      ...order.map((side) => loose(AutoMovieArchetypeEarbuds.create({ location: here(), id: `${side} bud`, kind: "earbud", side, ...earbud }))),
    ],
    does: () => [
      inHand.pinched("case", { side: "left", site: "caseGrip" }), propAct.shapes("holds", STAGE_START, "left", { Index, Middle, Ring, Little }, 0.2, null),
      propAct.brings("offers", BEGIN, [propAct.comes(onPart("case"), outAt({ x: 0.05, y: 1.15, z: 0.32 }, AXES.up, AXES.ahead), 0.5, SQUARE)], at("lid/end")), propAct.home(at("offers/end"), "left", 0.6),
      propAct.drives({ id: "lid", from: BEGIN, join: { a: onPart("case", "lidPush"), b: facing(onPart("a", "leftThumbPad")), hold: tilted(60) }, joint: ["case", "lid"], arrives: 0.4, values: [[100, 0.2], [100, at("puts left/end")], [0, 0.2]], lasts: 0.05 }),
      ...goes("right", at("lid/value0")), ...goes("left", at("puts right/end")), propAct.home(at("puts left/end"), "right", 0.5),
      seen.moved(onPart("case", "lidPush"), "lid/contact", "lid/value0", { least: 0.01 }, seen.UP), seen.moved(onPart("case", "lidPush"), "lid/value1", "lid/value2", { most: -0.01 }, seen.UP),
    ],
  });
}

/** The inside of the band, whose `+Y` looks down and whose `+Z` looks to the left, and the same place with the axes of the head that wears it. */
const TOP: IAutoMovieFrameReference = onPart("headphones", "headWear");
const BAND: IAutoMovieFrameReference = outAt({ x: 0, y: 0, z: 0 }, AXES.down, AXES.left, TOP);

/** Metres up and ahead of the crown. */
function over(up: number, ahead: number = 0): IAutoMovieFrameReference {
  return shifted(onPart("a", "crown"), { y: up, z: ahead });
}

/** The band behind the head, and round the neck, where its top lies behind the nape. */
const BEHIND: IAutoMovieFrameReference = shifted(onPart("a", "headBack"), limbs.arms({ y: 0.12 }));
const ROUND: IAutoMovieFrameReference = shifted(onPart("a", "neck"), limbs.arms({ y: 0.05, z: 0.23 }), turnedBy("x", -90));

const PLACE: IAutoMovieVector3 = workBench.place(-0.1, 0.45);
const REST: IAutoMovieFrameReference = workBench.spot(PLACE.x, PLACE.z);
const { overEar } = AutoMovieArchetypeHeadphones.REFERENCE;

/** Both hands, or the right one alone, hold the cups between two moments. */
function onCups(lies: IAutoMovieFrameReference | null, until: IAutoMovieInstantReference, alone: boolean = false): readonly IAutoMovieStagingStatement[] {
  const cup = (side: AutoMovieHumanSide) => barGrip.join(side, { on: onPart("headphones", `${side}Cup`), radius: 0.02 });
  return [
    propAct.takes({ id: "takes", from: BEGIN, thing: "headphones", grip: cup("right"), lies, arrives: 0.7, closes: { digits: ["Thumb", "Index", "Middle", "Ring"], open: "cupped" }, holds: until }),
    ...(alone ? [] : [propAct.shapes("closes too", BEGIN, "left", FINGERS.cupped, 0.7, until), ...steadies("holds too", "left", BEGIN, cup("left"), 0.7, until)]),
  ];
}

/** Headphones on a bench, or on the head until the hands have them. */
function headphones(name: string, worn: boolean, seconds: number, does: () => readonly IAutoMovieStagingStatement[]): IStagedCase {
  return companyCase(`tech-headphones-${name}`, {
    seconds, boxes: [workBench()],
    things: () => {
      const model = AutoMovieArchetypeHeadphones.create({ location: here(), id: "headphones", kind: "overEar", ...overEar });
      return [worn ? loose(model) : lying(model, { at: PLACE })];
    },
    does: () => [...(worn ? [inHand.holds("headphones", { a: BAND, b: over(0) }, at("takes/lifts"))] : []), ...does()],
  });
}

const EARS = { on: { most: 0.03 }, off: { least: 0.08 } } as const;
const ears = (when: seen.IWhen, within: (typeof EARS)[keyof typeof EARS]): readonly IAutoMovieStagingStatement[] => SIDES.map((side) => seen.apart(onPart("headphones", `${side}EarSeat`), `${side}Ear`, when, within));

/** Off the bench, over the brow and down on the crown. */
function puts(): IStagedCase {
  return headphones("on", false, 4, () => [
    ...onCups(REST, LETS), propAct.leads("goes", at("takes/end"), BAND, [[over(0.1, 0.18), 0.6], [over(0.06), 0.35], [over(0), 0.3]]), joins("sits", at("goes/arrival2"), { a: BAND, b: over(0) }, null), propAct.home(LETS, "right", 0.5), ...ears("goes/arrival2", EARS.on),
  ]);
}

/** The hands let go a little after the headphones sit. */
const LETS: IAutoMovieInstantReference = at("sits/begin", 0.15);

/** Up off the ears, back over the crown, and down round the neck. */
function slipsToNeck(): IStagedCase {
  const thing: IAutoMovieFrameReference = onPart("headphones");
  return headphones("around-neck", true, 4, () => [
    ...onCups(null, LETS), propAct.passes("goes", at("takes/end"), [propAct.comes(BAND, over(0.05), 0.3, SQUARE), propAct.comes(BAND, BEHIND, 0.5, SQUARE), propAct.comes(thing, ROUND, 0.5, SQUARE)]), joins("sits", at("goes/arrival2"), { a: thing, b: ROUND }, null), propAct.home(LETS, "right", 0.5),
    ...ears("takes/contact", EARS.on), ...ears("goes/arrival2", EARS.off), seen.apart(onPart("headphones", "neckWear"), "nape", "goes/arrival2", { most: 0.08 }),
  ]);
}

function takesOff(): IStagedCase {
  return headphones("off", true, 4.2, () => [
    ...onCups(null, at("puts/leaves")), propAct.leads("goes", at("takes/end"), BAND, [[over(0.06), 0.3], [over(0.1, 0.18), 0.35]]), propAct.puts({ id: "puts", from: at("goes/arrival1"), thing: "headphones", on: REST, arrives: 0.7 }),
    ...ears("takes/contact", EARS.on), seen.moved(TOP, "takes/contact", "puts/contact", { most: limbs.metre(-0.4) }, seen.UP),
  ]);
}

/** The right cup goes back behind its ear and stays there. */
function freesOneEar(): IStagedCase {
  const slipped: IAutoMovieFrameReference = shifted(over(0), undefined, turnedBy("y", -20));
  return headphones("one-ear", true, 2.8, () => [
    ...onCups(null, at("stays/begin"), true), propAct.leads("goes", at("takes/end"), BAND, [[slipped, 0.4]]), joins("stays", at("goes/arrival0"), { a: BAND, b: slipped }, null), propAct.home(at("stays/begin"), "right", 0.5),
    ...ears("takes/contact", EARS.on), seen.moved(onPart("headphones", "rightCup"), "takes/contact", "goes/arrival0", { most: -0.02 }, seen.AHEAD),
  ]);
}
