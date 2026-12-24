import { AutoMovieMotionAttention } from "../../../templates/interaction/social/AutoMovieMotionAttention";
import {
  AutoMovieArchetypeCleaning, AutoMovieArchetypeComb, AutoMovieArchetypeCompactMirror, AutoMovieArchetypeMakeupItem, AutoMovieArchetypeMirror, AutoMovieArchetypeShavingRazor, AutoMovieArchetypeShower, AutoMovieArchetypeToothbrush,
  AutoMovieArchetypeWashbasin,
} from "@automovie/archetypes";
import type { AutoMovieBodySide, IAutoMovieDirections, IAutoMovieFrameOffset, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingGroup, IAutoMovieStagingLayer, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { outOf } from "../../../internal/whole-body/outOf";
import { AXES } from "./AXES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { during } from "../../../internal/statement/during";
import { LAID } from "./LAID";
import type { IStagedCase } from "./IStagedCase";
import { asPerson } from "./asPerson";
import { bodySeen as seen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { gripOf } from "./gripOf";
import { handCase } from "./handCase";
import { inHand } from "./inHand";
import { jointKept } from "./jointKept";
import { letsOut } from "./letsOut";
import { limbs } from "./limbs";
import { outAt } from "./outAt";
import { playRows } from "./playRows";
import { propAct } from "./propAct";
import { skinWay } from "./skinWay";
import { softThing } from "./softThing";
import { still } from "../../../internal/expression/still";
import { tableAt } from "./tableAt";
import { takesMatter } from "./takesMatter";
import { tilted } from "../../../internal/whole-body/tilted";
import { workBench } from "./workBench";

/**
 * Teeth, hands, the face and the hair are washed, dried, combed, shaved and made up, one's own and
 * those of somebody else.
 *
 * All metres, degrees and seconds are chosen.
 *
 * A towel is a cloth. Water runs from the spout of the basin and from the head of the shower. Foam is a layer:
 * a palm or a sponge lays it down, and the blades of a razor take it off. The hair is that of whoever plays the case, and what touches it goes over the scalp.
 */
export function groomingCases(): readonly IStagedCase[] {
  return [
    tucks("right"), asPerson(tucks("left"), "f-small"), teeth(), washesHands(), washesFace(), towels(), combs(), shaves(), powders(), mascara(), looksInCompact(),
    operates(), shampoos(), washesBody(), rinses(), powdersPartner(), combsPartner(), shavesPartner(), shampoosPartner(), washesHood(), washesLegs(),
  ];
}

const BEGIN: IAutoMovieInstantReference = at(STAGE_START.id, 0.3);

/** Seconds until a hand is where it works, and back. */
const [COMES, BACK] = [0.7, 0.6];

/** A stroke there and back over a surface, again and again. */
interface IRubs {
  readonly id: string;
  readonly from: IAutoMovieInstantReference;
  readonly end: IAutoMovieFrameReference;

  /** The surface, whose `+Y` looks out of it, and the way over it in its axes. */
  readonly on: IAutoMovieFrameReference;
  readonly way: Partial<IAutoMovieVector3>;
  readonly count: number;

  /** Seconds of all strokes, and until the first one begins. */
  readonly seconds: number;
  readonly arrives?: number;
  readonly hold?: IAutoMovieDirections;
}

/** The end comes to the surface in the act `<id> comes` and goes over it in the act of the id. */
function rubs({ id, from, end, on, way, count, seconds, arrives = COMES, hold = propAct.nearly(25) }: IRubs): readonly IAutoMovieStagingGroup[] {
  return [
    propAct.passes(`${id} comes`, from, [propAct.comes(end, facing(on), arrives, hold)]),
    propAct.rounds({ id, from: at(`${id} comes/arrival0`), end, places: [[facing(shifted(on, way)), 0.5], [facing(on), 1]], count, seconds: seconds / count, hold }),
  ];
}

/** The fingers of a hand about what it holds, to the end. */
function pinches(side: AutoMovieBodySide = "right", shape: keyof typeof FINGERS = "pinched"): IAutoMovieStagingGroup {
  return propAct.shapes(`${side} fingers`, STAGE_START, side, FINGERS[shape], 0.2, null);
}

/** From the temple along the side of the head to the ear with the tip of the index. */
function tucks(side: AutoMovieBodySide): IStagedCase {
  return handCase(side === "left" ? "grooming-hair-tuck-left" : "grooming-hair-tuck", {
    back: 0.4,
    strokes: skinWay.through({ sides: [side], end: "IndexTip", fingers: FINGERS.one, tilt: 60 }, [
      // Behind the temple on the head, which has its first axis along the way ahead or back.
      { on: "Temple", arrives: 0.4, lasts: 0.2 }, { on: "Temple", arrives: 0.8, shift: { x: side === "left" ? -0.03 : 0.03, z: -0.01 } }, { on: "Ear", arrives: 0.15, lasts: 0.2 },
    ]),
  });
}

/** Metres from the outlet of the tap to the edge of the bowl, and from there to its bottom. */
const [OUTLET, BOWL] = [0.08, 0.257] as const;

/** A basin on the wall ahead, which looks at the person. */
function basin(): IPlacedModel {
  return inHand.lying(AutoMovieArchetypeWashbasin.create({
    location: here(), id: "basin", mass: 16, rim: 0.865, floorThickness: 0.015, tapDiameter: 0.04, spoutDiameter: 0.02, leverWidth: 0.015, leverHeight: 0.012, leverDepth: 0.09,
    tapOutlet: OUTLET, stream: { flow: 0.00008, speed: 0.5, falls: OUTLET + BOWL, color: letsOut.WATER },
  }, 1), { at: { x: 0, y: 0, z: 0.74 }, facing: 180, fixed: true });
}

function mirror(): IPlacedModel {
  return inHand.lying(AutoMovieArchetypeMirror.create({ location: here(), id: "mirror", kind: "wall", size: "24x36", bottom: 1.016, mass: 9 }, 1), { at: { x: 0, y: 0, z: 0.74 }, facing: 180, fixed: true });
}

function looks(toward: IAutoMovieFrameReference, lasts: number, arrives: number = 0.4): readonly IAutoMovieStagingGroup[] {
  return [AutoMovieMotionAttention.eyes({ body: "a", id: "looks", location: here(), from: BEGIN, toward, arrives, lasts })];
}

/** The face goes down over the bowl by some metres above its edge, stays there and comes up again. */
function bows(from: IAutoMovieInstantReference, above: number, stays: number | IAutoMovieInstantReference, seconds: number = 0.8): readonly IAutoMovieStagingGroup[] {
  const mouth = onPart("a", "mouth");
  return [propAct.brings("bows", from, [propAct.comes(mouth, shifted(onPart("basin", "bowl"), { y: above }), seconds)], stays), propAct.passes("comes up", at("bows/end"), [propAct.comes(mouth, held(mouth, STAGE_START), seconds)])];
}

/** The teeth at the left, before the middle and at the right are brushed eight times each, and the mouth is rinsed over the basin. */
function teeth(): IStagedCase {
  const [count, seconds, travel] = [8, 2.5, 0.25];
  const rests: playRows.IShown = { jawOpen: 0, "head.flexion": 0 };
  // The bristles look into the mouth, and the handle runs out to the right. The first axis of a mouth runs to the right.
  const at0 = (x: number, y: number): IAutoMovieFrameOffset => outAt({ x, y: y - 0.004, z: 0 }, AXES.down, AXES.right, onPart("a", "mouth"));
  const parts: readonly (readonly [IAutoMovieFrameOffset, IAutoMovieFrameOffset])[] = [[at0(-0.03, -0.012), at0(-0.018, -0.004)], [at0(-0.006, 0), at0(0.006, 0)], [at0(0.018, -0.004), at0(0.03, -0.012)]];
  const bristles = onPart("brush", "face");
  const brushed: number = COMES + 3 * seconds + 2 * travel;
  return companyCase("grooming-brush-teeth", {
    seconds: 0.3 + brushed + 0.8 + 0.7 + 0.8 + 0.5,
    things: () => [basin(), inHand.loose(AutoMovieArchetypeToothbrush.create({ location: here(), id: "brush", length: 0.185, width: 0.011, mass: 0.021, headLength: 0.028, headHeight: 0.017 }))],
    does: () => [
      // The first axis of its handle runs to the bristles.
      inHand.pinched("brush", { site: "grip", out: AXES.down, fingers: AXES.left }), pinches(),
      ...parts.flatMap(([from, to], index) => [
        propAct.passes(`part${index} comes`, index === 0 ? BEGIN : at(`part${index - 1}/end`), [propAct.comes(bristles, from, index === 0 ? COMES : travel, propAct.within(20))]),
        propAct.rounds({ id: `part${index}`, from: at(`part${index} comes/arrival0`), end: bristles, places: [[to, 0.5], [from, 1]], count, seconds: seconds / count, hold: propAct.within(20) }),
      ]),
      propAct.home(at("part2/end"), "right", BACK), ...bows(at("part2/end"), 0.15, 0.7),
      playRows("mouth", 0.3, [[0, rests], [COMES, { jawOpen: 0.25, "head.flexion": 5 }], [brushed - COMES, { jawOpen: 0.25, "head.flexion": 5 }], [0.8, { jawOpen: 0.1, "head.flexion": 15 }], [0.2, { jawOpen: 0.4, "head.flexion": 15 }], [0.5, { jawOpen: 0.1, "head.flexion": 15 }], [0.8, rests]]),
      seen.apart(bristles, "mouth", ["part0/begin", "part2/end"], { most: 0.045 }), seen.past("mouth", onPart("basin", "bowl"), seen.UP, "bows/brought", { least: 0.12, most: 0.18 }),
    ],
  });
}

/** A palm that looks up below the spout, some metres to its side. The second axis of the spout looks down, and its first one to the right. */
function underSpout(side: AutoMovieBodySide): IAutoMovieFrameOffset {
  return outAt({ x: side === "left" ? -0.05 : 0.05, y: 0.06, z: -0.06 }, AXES.down, AXES.ahead, onPart("basin", "mouth"));
}

/** The tap or the shower runs from the first second to the last one. */
const running = (thing: "basin" | "shower"): IAutoMovieStagingGroup => jointKept(thing, "pouring", 1);

/** Both palms come under the water and stay there. */
function wets(id: string, from: IAutoMovieInstantReference, stays: number = 0.8, arrives: number = COMES): IAutoMovieStagingGroup {
  const palm = (side: AutoMovieBodySide) => propAct.comes(onPart("a", `${side}Palm`), underSpout(side), arrives, propAct.within(20));
  return propAct.brings(id, from, [palm("left"), palm("right")], stays);
}

/** The lever turns the water on, one palm rubs the other one four times, and the lever turns it off. */
function washesHands(): IStagedCase {
  const [turns, back] = [40, 0.4];
  const lever = (id: string, from: IAutoMovieInstantReference, to: number) => propAct.drives({
    id, from, join: propAct.worked(gripOf({ on: onPart("basin", "tap"), out: { x: 0, y: 0.6, z: 0.8 }, fingers: { x: 0, y: 0.8, z: -0.6 }, hold: propAct.ANYHOW })), joint: ["basin", "tap"], arrives: COMES, values: [[to, back]], lasts: 0.05,
  });
  const below = shifted(underSpout("left"), { y: -0.03, z: -0.08 });
  return companyCase("grooming-wash-hands", {
    seconds: 8.6, things: () => [basin()],
    does: () => [
      lever("opens", BEGIN, turns), wets("wets", at("opens/end")), ...letsOut("basin", at("opens/contact"), [[0, 0], [1, at("opens/value0")], [1, at("closes/contact")], [0, at("closes/value0")]]),
      propAct.brings("left lies below", at("wets/end"), [propAct.comes(onPart("a", "leftPalm"), below, 0.5, propAct.within(20))], at("rubs/end")),
      ...rubs({ id: "rubs", from: at("wets/end"), end: onPart("a", "rightPalm"), on: onPart("a", "leftPalm"), way: { z: 0.05 }, count: 4, seconds: 2, arrives: 0.5, hold: propAct.nearly(15) }),
      wets("rinses", at("rubs/end"), 0.8, 0.5), lever("closes", at("rinses/end"), 0), propAct.home(at("rinses/end"), "left", BACK), propAct.home(at("closes/end"), "right", BACK),
      seen.apart("leftPalm", onPart("basin", "mouth"), ["rinses/brought", "rinses/end"], { most: 0.13 }),
    ],
  });
}

/** Both palms on a pair of places of the own body, rubbed up and down. */
function rubsBoth(from: IAutoMovieInstantReference, on: (side: AutoMovieBodySide) => IAutoMovieFrameReference, more: Pick<IRubs, "way" | "count" | "seconds" | "arrives">): readonly IAutoMovieStagingGroup[] {
  return SIDES.flatMap((side) => rubs({ ...more, id: `${side} rubs`, from, end: onPart("a", `${side}Palm`), on: on(side), hold: propAct.nearly(50) }));
}

/** Over the bowl the wet palms rub the cheeks, and bring water back to them after the rinse. */
function washesFace(): IStagedCase {
  const cheek = (side: AutoMovieBodySide) => onPart("a", `${side}Cheek`);
  const splash = (side: AutoMovieBodySide) => propAct.comes(onPart("a", `${side}Palm`), facing(cheek(side)), 0.5, propAct.nearly(50));
  return companyCase("grooming-wash-face", {
    seconds: 8.2, things: () => [basin()],
    does: () => [
      running("basin"), ...bows(BEGIN, 0.32, at("splashes/end")), wets("wets", BEGIN), ...rubsBoth(at("wets/end"), cheek, { way: { z: 0.04 }, count: 4, seconds: 2, arrives: 0.5 }),
      wets("rinses", at("right rubs/end"), 0.8, 0.5), propAct.brings("splashes", at("rinses/end"), [splash("left"), splash("right")], 0.5), ...SIDES.map((side) => propAct.home(at("splashes/end"), side, BACK)),
      seen.moved("mouth", "bows/begin", "bows/brought", { most: limbs.leg(-0.13) }, seen.UP),
    ],
  });
}

/** The shoulders-wide ends of a towel are taken from a table and drawn to and fro over the hair five times. */
function towels(): IStagedCase {
  const [width, length, height, near] = [0.5, 0.3, 0.752, 0.3];
  const back = (side: AutoMovieBodySide) => worldAt({ x: (outOf(side) * width) / 2, y: height + 0.01, z: near });
  // The higher hand is the one that draws. The palm looks to the head and the fingers point up.
  const drawn = (side: AutoMovieBodySide, way: number): IAutoMovieFrameOffset => {
    const far: boolean = way % 2 === (side === "left" ? 0 : 1);
    return outAt({ x: outOf(side) * (far ? 0.22 : 0.14), y: far ? 1.82 : 1.76, z: 0.04 }, { x: outOf(side), y: 0.4, z: 0 }, AXES.up);
  };
  return companyCase("grooming-towel-hair", {
    seconds: 6.8, tables: [tableAt({ x: 0, y: 0.75, z: 0.66 }, { x: 0.6, z: 0.4 })], boxes: [softThing.cloth({ id: "towel", width, length, matter: "terry", at: { x: 0, y: height, z: near + length / 2 } })],
    does: () => SIDES.flatMap((side) => {
      const [id, corner] = [`${side} dries`, onPart("towel", side === "left" ? "nearLeft" : "nearRight")];
      return [
        ...takesMatter({ id, side, site: corner, from: BEGIN, reaches: COMES, places: [[drawn(side, 0), 0.9], ...[1, 2, 3, 4, 5].map((way): propAct.IStop => [drawn(side, way), 0.5]), [back(side), 0.9]], until: at(`${id}/arrival8`) }),
        propAct.home(at(`${id}/arrival8`), side, BACK), seen.apart(`${side}Palm`, "crown", [`${id}/arrival2`, `${id}/arrival7`], { most: limbs.arm(0.59) }),
      ];
    }),
  });
}

/** Where the teeth of the comb touch the hair, with the length of the comb to the left and its last axis along the way that it goes. */
function onHair(person: string, site: string, along: IAutoMovieVector3, above: number = 0): IAutoMovieFrameOffset {
  return outAt({ x: 0, y: above, z: 0 }, AXES.down, along, onPart(person, site));
}

function comb(): IPlacedModel {
  return inHand.loose(AutoMovieArchetypeComb.create({ location: here(), id: "comb", length: 0.133, width: 0.026, thickness: 0.0035, mass: 0.015 }));
}

/** The comb goes from the first place to the last one and back above the hair. */
function combing(places: readonly [IAutoMovieFrameOffset, IAutoMovieFrameOffset, IAutoMovieFrameOffset], over: IAutoMovieFrameOffset, count: number, seconds: number): readonly IAutoMovieStagingStatement[] {
  const teethOf = onPart("comb", "face");
  const [first, middle, last] = places;
  return [
    // By its spine, with the palm over it and the fingers along it.
    inHand.pinched("comb", { site: "grip", out: AXES.ahead, fingers: AXES.left }), pinches(),
    propAct.passes("combs comes", BEGIN, [propAct.comes(teethOf, first, COMES, propAct.within(20))]),
    propAct.rounds({ id: "combs", from: at("combs comes/arrival0"), end: teethOf, places: [[middle, 0.3], [last, 0.55], [over, 0.8], [first, 1]], count, seconds: seconds / count, hold: propAct.within(20) }),
    propAct.home(at("combs/end"), "right", BACK), seen.moved(teethOf, "combs/begin", "combs/end", { most: 0.02 }),
  ];
}

/** Before a mirror from the forehead over the crown to the back of the head, four times, while the left palm steadies the temple. */
function combs(): IStagedCase {
  return companyCase("grooming-comb", {
    seconds: 0.3 + COMES + 3.2 + BACK + 0.4, things: () => [comb(), mirror()],
    does: () => [
      ...combing([onHair("a", "forehead", AXES.ahead), onHair("a", "crown", AXES.back), onHair("a", "headBack", AXES.back)], onHair("a", "crown", AXES.back, 0.05), 4, 3.2),
      ...propAct.steadies("steadies", "left", BEGIN, { a: facing(onPart("a", "leftTemple")), b: onPart("a", "leftPalm"), hold: propAct.nearly(50) }, COMES, "combs/end"), ...looks(onPart("mirror", "face"), 3.6),
    ],
  });
}

/** Behind somebody from the crown to the nape, three times, with the left palm on the shoulder. */
function combsPartner(): IStagedCase {
  return companyCase("grooming-comb-partner", {
    seconds: 0.3 + COMES + 3 + BACK + 0.4, persons: [{ id: "a" }, { id: "b", at: { x: 0, y: 0, z: 0.5 } }], things: () => [comb()],
    does: () => [
      ...combing([onHair("b", "crown", AXES.back), onHair("b", "headBack", AXES.back), onHair("b", "nape", AXES.back)], onHair("b", "headBack", AXES.back, 0.05), 3, 3),
      ...propAct.steadies("steadies", "left", BEGIN, { a: facing(onPart("b", "leftShoulderTop")), b: onPart("a", "leftPalm"), hold: propAct.nearly(40) }, COMES, "combs/end"),
    ],
  });
}

function razor(): IPlacedModel {
  return inHand.loose(AutoMovieArchetypeShavingRazor.create({ location: here(), id: "razor", model: "gilletteMach3", width: 0.014, headWidth: 0.04, headHeight: 0.0224, headLength: 0.015 }));
}

/** The blades go four centimetres down the skin and back above it, with the handle below them. */
function shaved(id: string, from: IAutoMovieInstantReference, on: IAutoMovieFrameReference, count: number, seconds: number, arrives: number): readonly IAutoMovieStagingGroup[] {
  const blades = onPart("razor", "face");
  const place = (z: number, above: number) => facing(shifted(on, { y: above, z }));
  return [
    propAct.passes(`${id} comes`, from, [propAct.comes(blades, place(0.02, 0), arrives, propAct.within(25))]),
    propAct.rounds({ id, from: at(`${id} comes/arrival0`), end: blades, places: [[place(-0.02, 0), 0.6], [place(0, 0.012), 0.8], [place(0.02, 0), 1]], count, seconds: seconds / count, hold: propAct.within(25) }),
  ];
}

/** Foam on the skin around some places, which only the razor takes off. */
function foamed(places: readonly (readonly [site: string, radius: number])[]): readonly IAutoMovieStagingLayer[] {
  return places.map(([site, radius]) => ({ ...LAID.foam, id: `foam ${site}`, on: site, by: [{ body: "razor" }], patches: [{ depth: 0.006, within: { site, radius } }] }));
}

/** By its handle, whose first axis runs to the blades, with the palm away from the face. */
function holdsRazor(): readonly IAutoMovieStagingGroup[] {
  return [inHand.pinched("razor", { site: "grip", out: AXES.down, fingers: AXES.left }), pinches()];
}

/** The right cheek, the chin and the upper lip before a mirror, and after each the blades are rinsed in the bowl. */
function shaves(): IStagedCase {
  const zones: readonly (readonly [string, IAutoMovieFrameReference])[] = [["cheek", onPart("a", "rightCheek")], ["chin", onPart("a", "chin")], ["lip", shifted(onPart("a", "mouth"), { z: 0.018 })]];
  return companyCase("grooming-shave", {
    seconds: 0.3 + COMES + 3 * (1.8 + 0.5 + 0.8) + 2 * 0.5 + BACK + 0.4, things: () => [razor(), basin(), mirror()],
    persons: [{ id: "a", layers: foamed([["rightCheek", 0.035], ["leftCheek", 0.035], ["chin", 0.03], ["mouth", 0.026]]) }],
    does: () => [
      ...holdsRazor(), ...looks(onPart("mirror", "face"), 2.4),
      ...zones.flatMap(([id, on], index) => [
        ...shaved(id, index === 0 ? BEGIN : at(`rinses ${zones[index - 1]![0]}/end`), on, 3, 1.8, index === 0 ? COMES : 0.5), propAct.brings(`rinses ${id}`, at(`${id}/end`), [propAct.comes(onPart("razor", "face"), onPart("basin", "bowl"), 0.5, propAct.ANYHOW)], 0.8),
        seen.apart(onPart("razor", "face"), on, `${id}/begin`, { most: 0.04 }),
      ]),
      propAct.home(at("rinses lip/end"), "right", BACK),
    ],
  });
}

const FACES_US: companyCase.IPerson = { id: "b", at: { x: 0, y: 0, z: 0.5 }, facing: 180 };

function shavesPartner(): IStagedCase {
  return companyCase("grooming-shave-partner", {
    seconds: 0.3 + COMES + 1.6 + BACK + 0.4, persons: [{ id: "a" }, { ...FACES_US, layers: foamed([["leftCheek", 0.035]]) }], things: () => [razor()],
    does: () => [...holdsRazor(), ...shaved("cheek", BEGIN, onPart("b", "leftCheek"), 2, 1.6, COMES), propAct.home(at("cheek/end"), "right", BACK), seen.apart(onPart("razor", "face"), onPart("b", "leftCheek"), ["cheek/begin", "cheek/end"], { most: 0.04 })],
  });
}

/** The lid of a compact stands open, and its glass looks at the eyes. */
function compact(): IPlacedModel {
  return inHand.loose(AutoMovieArchetypeCompactMirror.create({ location: here(), id: "compact", kind: "clamshellCompact", ...AutoMovieArchetypeCompactMirror.REFERENCE.clamshellCompact }), [{ of: "lidHinge", value: 110 }]);
}

/** The left hand has it from below and shows the glass at a place until a moment. The edge of the glass at the hinge is down. */
function shows(place: IAutoMovieVector3, until: number | IAutoMovieInstantReference): readonly IAutoMovieStagingGroup[] {
  return [
    // The first axis below its base runs to who looks into it.
    inHand.pinched("compact", { side: "left", site: "baseGrip", fingers: AXES.right, before: { y: 0.02, z: 0.07 } }), pinches("left", "cupped"), propAct.brings("shows", BEGIN, [propAct.comes(onPart("compact", "face"), outAt(place, AXES.back, AXES.down), COMES, propAct.within(20))], until), propAct.home(at("shows/end"), "left", BACK),
  ];
}
const VIEW: IAutoMovieVector3 = { x: 0.05, y: 1.5, z: 0.36 };

/** A tool of the right hand goes up the skin some metres and down again, while the left one holds the compact. */
function madeUp(name: string, { tool, tip, grip, on, way, count, seconds, view = VIEW, persons }: {
  readonly tool: () => IPlacedModel; readonly tip: string; readonly grip: string; readonly on: IAutoMovieFrameReference; readonly way: number; readonly count: number; readonly seconds: number; readonly view?: IAutoMovieVector3; readonly persons?: companyCase.ICompany["persons"];
}): IStagedCase {
  const end = onPart("tool", tip);
  return companyCase(name, {
    seconds: 0.3 + COMES + seconds + BACK + 0.4, things: () => [tool(), compact()], ...(persons === undefined ? {} : { persons }),
    does: () => [
      inHand.pinched("tool", { site: grip, fingers: AXES.ahead }), pinches(), ...shows(view, at("applies/end")), ...rubs({ id: "applies", from: BEGIN, end, on, way: { z: way }, count, seconds, hold: tilted(70) }), propAct.home(at("applies/end"), "right", BACK),
      ...(persons === undefined ? looks(onPart("compact", "face"), COMES + seconds - 0.4) : []), seen.apart(end, on, ["applies/begin", "applies/end"], { most: way + 0.01 }),
    ],
  });
}

function brush(): IPlacedModel {
  return inHand.loose(AutoMovieArchetypeMakeupItem.create({ location: here(), id: "tool", kind: "makeupBrush", ...AutoMovieArchetypeMakeupItem.REFERENCE.makeupBrush }));
}

function powders(): IStagedCase {
  return madeUp("grooming-makeup", { tool: brush, tip: "tip", grip: "grip", on: onPart("a", "rightCheek"), way: 0.03, count: 5, seconds: 2.5 });
}

/** The person looks at who is made up, and the glass is held low beside them. */
function powdersPartner(): IStagedCase {
  return madeUp("grooming-makeup-partner", { tool: brush, tip: "tip", grip: "grip", on: onPart("b", "leftCheek"), way: 0.03, count: 3, seconds: 1.5, view: { x: 0.3, y: 1.2, z: 0.3 }, persons: [{ id: "a" }, FACES_US] });
}

/** At the lashes, twelve millimetres before the middle of the right eye, and up from there. */
function mascara(): IStagedCase {
  const tool = () => inHand.loose(AutoMovieArchetypeMakeupItem.create({ location: here(), id: "tool", kind: "mascaraWand", ...AutoMovieArchetypeMakeupItem.REFERENCE.mascaraWand }));
  return madeUp("grooming-mascara", { tool, tip: "wandTip", grip: "capGrip", on: outAt(limbs.arms({ x: 0, y: 0.01, z: 0.02 }), AXES.ahead, AXES.up, onPart("a", "rightEye")), way: 0.015, count: 4, seconds: 2.4 });
}

function looksInCompact(): IStagedCase {
  return companyCase("grooming-compact-mirror", {
    seconds: 0.3 + COMES + 1.5 + BACK + 0.4, things: () => [compact()],
    does: () => [...shows(VIEW, 1.5), ...looks(onPart("compact", "face"), 1.8, COMES), seen.apart(onPart("compact", "face"), "noseBridge", ["shows/brought", "shows/end"], { least: limbs.metre(0.15), most: limbs.metre(0.45) })],
  });
}

/** The wall with the valve stands ahead, and the tray is set flush with the floor. The head is some metres from the wall, and its water ends some metres below it. */
function shower({ reach, falls }: { readonly reach: number; readonly falls: number } = { reach: 0.15, falls: SPRAY }): IPlacedModel {
  return inHand.lying(AutoMovieArchetypeShower.create({
    location: here(), id: "shower", threshold: 0.013, wallHeight: 2, wall: 0.05, seatThickness: 0.03, seatGap: 0.075, mass: 85, valveRadius: 0.03, valveProjection: 0.04, sprayHeight: SPRAY, sprayReach: reach, headRadius: 0.06, headThickness: 0.03, armRadius: 0.01, drainRadius: 0.05, drainRise: 0.002,
    stream: { flow: 0.00015, speed: 2, falls, color: letsOut.WATER },
  }, 1), { at: { x: -0.5, y: -0.013, z: 0 }, facing: 90, fixed: true });
}

/** Metres from the tray to the head of the shower. */
const SPRAY = 1.9;

function operates(): IStagedCase {
  return companyCase("grooming-shower-operatecontrol", {
    seconds: 0.3 + COMES + 4 + BACK + 0.4, things: () => [shower()],
    does: () => [
      propAct.shapes("grips", BEGIN, "right", FINGERS.rounded, COMES, at("turns/end")),
      propAct.drives({ id: "turns", from: BEGIN, join: propAct.worked(gripOf({ on: onPart("shower", "control"), before: { y: 0.03, z: 0.06 } })), joint: ["shower", "control"], arrives: COMES, values: [[90, 1.5], [70, 0.6]], lasts: 1.9 }),
      ...letsOut("shower", at("turns/contact"), [[0, 0], [1, at("turns/value0")], [0.8, at("turns/value1")]]),
      propAct.home(at("turns/end"), "right", BACK),
    ],
  });
}

/** What rubs lays foam under itself, and nothing takes it off. */
function lathered(on: string, rubbing: readonly { readonly act: string; readonly by: IAutoMovieFrameReference }[], volume: number): IAutoMovieStagingLayer {
  return { ...LAID.foam, id: `lather ${on}`, on, by: [], lays: rubbing.map(({ act, by }) => ({ during: during(at(`${act}/begin`), at(`${act}/end`)), at: by, radius: 0.04, volume })) };
}
const HAIR: IAutoMovieStagingLayer = lathered("crown", SIDES.map((side) => ({ act: `${side} rubs`, by: onPart("a", `${side}Palm`) })), 0.00008);

/** Both palms go from the temples back to the ears again and again. */
function lathers(person: string, count: number, seconds: number): readonly IAutoMovieStagingStatement[] {
  return SIDES.flatMap((side) => {
    const palm = onPart("a", `${side}Palm`);
    const [temple, ear] = ["Temple", "Ear"].map((site) => facing(onPart(person, `${side}${site}`)));
    return [
      propAct.shapes(`${side} spreads`, BEGIN, side, FINGERS.cupped, COMES, at(`${side} rubs/end`)), propAct.passes(`${side} comes`, BEGIN, [propAct.comes(palm, temple!, COMES, propAct.nearly(45))]),
      propAct.rounds({ id: `${side} rubs`, from: at(`${side} comes/arrival0`), end: palm, places: [[ear!, 0.5], [temple!, 1]], count, seconds: seconds / count, hold: propAct.nearly(45) }), propAct.home(at(`${side} rubs/end`), side, BACK),
      seen.apart(palm, onPart(person, `${side}Temple`), `${side} rubs/begin`, { most: 0.015 }),
    ];
  });
}

function shampoos(): IStagedCase {
  return companyCase("grooming-shower-shampoohair", { seconds: 0.3 + COMES + 4 + BACK + 0.4, persons: [{ id: "a", layers: [HAIR] }], things: () => [shower()], does: () => lathers("a", 4, 4) });
}

function shampoosPartner(): IStagedCase {
  return companyCase("grooming-shampoo-partner", { seconds: 0.3 + COMES + 3 + BACK + 0.4, persons: [{ id: "a" }, { id: "b", at: { x: 0, y: 0, z: 0.5 }, layers: [HAIR] }], does: () => lathers("b", 3, 3) });
}

function sponge(): IPlacedModel {
  return inHand.loose(AutoMovieArchetypeCleaning.create({ location: here(), id: "sponge", kind: "sponge", mass: 0.02 }, 1));
}

/** The palm lies on top of the sponge. */
function holdsSponge(): readonly IAutoMovieStagingGroup[] {
  return [inHand.pinched("sponge", { site: "grip", fingers: AXES.ahead, before: { y: 0.015, z: 0.05 } }), pinches("right", "cupped")];
}

/** The left shoulder, the arm below it, the chest and the belly, twice up and down each. */
function washesBody(): IStagedCase {
  const parts = ["leftShoulderTop", "leftUpperArmOuter", "sternum", "abdomen"] as const;
  return companyCase("grooming-shower-washbody", {
    seconds: 0.3 + COMES + 4 + 3 * 0.5 + BACK + 0.4, things: () => [shower(), sponge()],
    persons: [{ id: "a", layers: parts.map((part) => lathered(part, [{ act: `washes ${part}`, by: onPart("sponge", "face") }], 0.00004)) }],
    does: () => [
      ...holdsSponge(), propAct.home(at("washes abdomen/end"), "right", BACK),
      ...parts.flatMap((part, index) => [
        ...rubs({ id: `washes ${part}`, from: index === 0 ? BEGIN : at(`washes ${parts[index - 1]!}/end`), end: onPart("sponge", "face"), on: onPart("a", part), way: { z: 0.05 }, count: 2, seconds: 1, arrives: index === 0 ? COMES : 0.5 }),
        seen.apart(onPart("sponge", "face"), part, `washes ${part}/begin`, { most: 0.01 }),
      ]),
    ],
  });
}

/** The head is tipped back under the water with the palms before the cheeks. */
function rinses(): IStagedCase {
  const tips: playRows.IShown = { "head.flexion": -15 };
  const before = (side: AutoMovieBodySide) => propAct.comes(onPart("a", `${side}Palm`), facing(shifted(onPart("a", `${side}Cheek`), { y: 0.04 })), COMES, propAct.nearly(35));
  return companyCase("grooming-shower-rinseface", {
    // The head hangs over the face, and the water ends on it.
    seconds: 0.3 + COMES + 4 + BACK + 0.4, things: () => [shower({ reach: 0.38, falls: 0.3 })],
    does: () => [
      running("shower"), propAct.brings("rinses", BEGIN, [before("left"), before("right")], 4), ...SIDES.map((side) => propAct.home(at("rinses/end"), side, BACK)), playRows("tips", 0.3, [[0, still(tips)], [COMES, tips], [4, tips], [BACK, still(tips)]]),
      ...SIDES.map((side) => seen.apart(`${side}Palm`, `${side}Cheek`, ["rinses/brought", "rinses/end"], { most: limbs.arm(0.103) })),
    ],
  });
}

/** Three strokes of twelve centimetres over a level sheet. */
function washesHood(): IStagedCase {
  const patch = worldAt({ x: -0.15, y: workBench.TOP, z: 0.45 });
  return companyCase("grooming-wash-hood", {
    seconds: 0.3 + COMES + 2.4 + BACK + 0.4, things: () => [sponge()], tables: [workBench()],
    does: () => [...holdsSponge(), ...rubs({ id: "washes", from: BEGIN, end: onPart("sponge", "face"), on: patch, way: { z: 0.12 }, count: 3, seconds: 2.4 }), propAct.home(at("washes/end"), "right", BACK), seen.apart(onPart("sponge", "face"), patch, "washes/begin", { most: 0.01 })],
  });
}

/** Wetted at the basin, both palms rub the fronts of the thighs. */
function washesLegs(): IStagedCase {
  const thigh = (side: AutoMovieBodySide) => onPart("a", `${side}ThighFront`);
  return companyCase("grooming-wash-legs", {
    seconds: 6.6, things: () => [basin()],
    does: () => [
      running("basin"), wets("wets", BEGIN), ...rubsBoth(at("wets/end"), thigh, { way: { z: 0.05 }, count: 4, seconds: 2, arrives: 0.5 }), wets("rinses", at("right rubs/end"), 0.8, 0.5), ...SIDES.map((side) => propAct.home(at("rinses/end"), side, BACK)),
      ...SIDES.map((side) => seen.apart(`${side}Palm`, `${side}ThighFront`, `${side} rubs/begin`, { most: limbs.arm(0.017) })),
    ],
  });
}
