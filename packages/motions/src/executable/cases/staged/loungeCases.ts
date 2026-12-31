import { AutoMovieArchetypePillow, AutoMovieArchetypeSeat } from "@automovie/archetypes";
import type { AutoMovieBodySide, IAutoMovieDirections, IAutoMovieInstantReference, IAutoMovieStagingGroup, IAutoMovieStagingStatement } from "@automovie/interface";

import { OPEN } from "../../../internal/statement/OPEN";
import { OPEN_TURNS } from "../../../internal/statement/OPEN_TURNS";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { keptFrom } from "../../../internal/statement/keptFrom";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import type { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { AXES } from "./AXES";
import { FACES } from "../../../internal/expression/FACES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { chestLifted } from "./chestLifted";
import { GIVES } from "./GIVES";
import { GROUND_TOP } from "./GROUND_TOP";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { floorWay } from "./floorWay";
import { footRaised } from "./footRaised";
import { footing } from "./footing";
import { goesOn } from "./goesOn";
import { gripOf } from "./gripOf";
import { idleCase } from "./idleCase";
import { inHand } from "./inHand";
import { liesOnBack } from "./liesOnBack";
import { limbs } from "./limbs";
import { onSides } from "./onSides";
import { pair } from "../../../internal/expression/pair";
import { partModel } from "./partModel";
import { placeOnSeat } from "./placeOnSeat";
import type { playRows } from "./playRows";
import { propAct } from "./propAct";
import { satCase } from "./satCase";
import { seatWay } from "./seatWay";
import { tilted } from "../../../internal/whole-body/tilted";
import { outOf } from "../../../internal/whole-body/outOf";
import { ON_FACE } from "./ON_FACE";
import { BEGIN } from "./BEGIN";
import { ORIGIN } from "../../../internal/statement/ORIGIN";

type IContact = AutoMovieMotionPassage.ICourse.IContact;

const { beats, clasped, KEPT, lies, ON_THIGHS, stir, turned } = idleCase;

/**
 * Moods of somebody who sits, lies on the back, lounges on a sofa, hugs the knees on the ground or
 * swivels on an office chair.
 *
 * The seats have the sizes of their references. All masses, degrees and seconds are chosen.
 */
export function loungeCases(): readonly IStagedCase[] {
  return [...seatedMoods(), slouches(), ...lying(), sprawls("stretched"), sprawls("crossed"), curls(), hugsKnees(false), hugsKnees(true), swivels(), greets()];
}

/** Every seat is the body `chair`. Its front edge looks ahead. */
const SEAT: string = "chair";

interface IPlace {
  readonly kind: "dining" | "armchair" | "sofa";

  /** Metres from the ground to the seat, and from its middle ahead to where the person sits. */
  readonly height: number;
  readonly ahead: number;
}
const { dining, armchair, sofa, office } = AutoMovieArchetypeSeat.REFERENCE;
const DINING: IPlace = { kind: "dining", height: dining.seatHeight!, ahead: 0 };
const ARMCHAIR: IPlace = { kind: "armchair", height: armchair.seatHeight!, ahead: 0.05 };
const SOFA: IPlace = { kind: "sofa", height: sofa.seatHeight!, ahead: 0.02 };

/** Half the way between the two places of the sofa, on whose right one the person sits. */
const BESIDE: number = sofa.seatWidth! / 2;

function chairOf({ kind, ahead }: IPlace): IPlacedModel {
  return placeModel({
    declaration: kind === "dining" ? partModel(SEAT, AutoMovieArchetypeSeat.part({ kind, mass: 15 }))
      : kind === "sofa" ? partModel(SEAT, AutoMovieArchetypeSeat.part({ kind, places: 2, mass: 20, squeeze: GIVES.seat }))
      : partModel(SEAT, AutoMovieArchetypeSeat.part({ kind, mass: 15, squeeze: GIVES.seat })),
    at: { x: kind === "sofa" ? BESIDE : 0, y: 0, z: -ahead }, fixed: true,
  });
}

/** The attitude of a person who sits on a seat from the first second to the last one. */
function sits(name: string, place: IPlace, { bears = [], beside, ...idle }: idleCase.IIdle): IStagedCase {
  return satCase(name, { on: { x: 0, y: place.height, z: 0 } }, idleCase.setOf({
    balanced: [], ...idle, beside: (person) => [chairOf(place), ...(beside?.(person) ?? [])], bears: [seatWay.bears({ from: "begin", to: null, sets: null }, onPart(SEAT, place.kind === "sofa" ? "top" : "seat")), ...bears],
  }));
}

function seatedMoods(): readonly IStagedCase[] {
  const laid = SIDES.map((side) => bodySeen.apart(`${side}Palm`, `${side}ThighFront`, ["set/settled", "set/kept"], { most: limbs.arm(0.051) }));
  const joined = bodySeen.apart("leftPalm", "rightPalm", ["set/settled", "set/kept"], { most: limbs.arm(0.206) });
  const dull: playRows.IShown = pair({ eyeDroop: 0.45, mouthPress: 0.2 });
  const low = clasped(limbs.arm(-0.35), limbs.arm(0.45));
  return [
    sits("idle-seated-neutral", DINING, { pose: ON_THIGHS, also: laid }),
    // Forward over the knees, with a nod.
    sits("idle-seated-attentive", DINING, {
      pose: { chest: limbs.legs({ z: 0.07 }), ...ON_THIGHS }, plays: [{ id: "rests", rest: { "spine.flexion": 14, "chest.flexion": 8, "neck.flexion": -8, ...FACES.listening } }, { id: "nods", rest: { "head.flexion": -6 }, stirs: stir({ "head.flexion": -6 }, { "head.flexion": 1 }, [1.5, 0.2, 0.05, 0.3]) }],
      also: [...laid, bodySeen.moved("sternum", "set/begin", "set/settled", { least: limbs.leg(0.05) }, AXES.ahead)],
    }),
    // The right heel bounces 215 times in a minute over the ball of its foot.
    sits("idle-seated-nervous", DINING, {
      pose: low, legs: { sides: ["right"], through: [], on: [floorWay.tucked("right", 0, { from: "still", to: "home", sets: null })] },
      plays: [
        { id: "rests", rest: { "chest.flexion": 6, ...FACES.worried } }, { id: "darts", rest: turned(0, 0), stirs: [...stir(turned(0, 0), turned(10, 16), [0.8, 0.2, 0.3, 0.2]), ...stir(turned(0, 0), turned(-10, -16), [0.9, 0.2, 0.3, 0.2])] },
        { id: "bounces", rest: { "rightFoot.flexion": 0 }, stirs: beats({ "rightFoot.flexion": 0 }, { "rightFoot.flexion": -12 }, { after: 0, count: 17, seconds: 60 / 215 }) },
      ],
      also: [joined, bodySeen.moved("rightHeel", "bounces/key1", "bounces/key2", { least: limbs.leg(0.011) }, AXES.up), bodySeen.moved("leftSole", "set/begin", "set/home", { most: limbs.leg(0.002) })],
    }),
    // The toes of the right foot tap over a heel that stays.
    sits("idle-seated-impatient", DINING, {
      pose: ON_THIGHS, legs: { sides: ["right"], through: [], on: [footing("rightHeel", {}, { from: "still", to: "home", sets: null })] },
      plays: [{ id: "rests", rest: FACES.impatient }, { id: "taps", rest: { "rightFoot.flexion": 0 }, stirs: beats({ "rightFoot.flexion": 0 }, { "rightFoot.flexion": 14 }, { after: 0.4, count: 8, seconds: 0.5 }) }],
      also: laid,
    }),
    // The head in both hands, over elbows on the knees.
    sits("idle-seated-head-in-hands", DINING, {
      pose: { chest: limbs.legs({ y: -0.13, z: 0.3 }), hands: onSides.EASED, meets: SIDES.flatMap((side) => [lies(`${side}Elbow`, `${side}Knee`, 70), lies(`${side}Palm`, `${side}Temple`, 70)]) },
      plays: [{ id: "rests", rest: { "neck.flexion": 14, "head.flexion": 10, ...FACES.defeated } }],
      also: SIDES.map((side) => bodySeen.apart(`${side}Palm`, `${side}Temple`, ["set/settled", "set/kept"], { most: limbs.arm(0.051) })),
    }),
    // The chin on the right hand, whose elbow is over the thigh.
    sits("idle-seated-bored", DINING, {
      pose: { chest: limbs.legs({ z: 0.1 }), hands: onSides.EASED, meets: [lies("rightPalm", "chin", 70), lies("leftPalm", "leftThighFront")] },
      plays: [{ id: "rests", rest: { "spine.flexion": 14, "neck.flexion": 4, ...dull } }, { id: "sighs", rest: chestLifted(10, 0), stirs: stir(chestLifted(10, 0), chestLifted(6, 8), [2.2, 0.8, 0.2, 0.9]) }],
      also: [bodySeen.apart("rightPalm", "chin", ["set/settled", "set/kept"], { most: limbs.arm(0.051) })],
    }),
    sits("idle-seated-formal", DINING, { pose: low, plays: [{ id: "rests", rest: { "chest.flexion": -4 } }], also: [joined, bodySeen.bent("chest", "set/settled", -7, -2)] }),
    sits("idle-seated-exhausted", DINING, {
      pose: { chest: limbs.legs({ z: 0.09 }), ...ON_THIGHS },
      plays: [{ id: "rests", rest: { "spine.flexion": 12, "neck.flexion": 12, "head.flexion": 10, ...FACES.panting } }, { id: "breathes", rest: chestLifted(14, 0), stirs: beats(chestLifted(14, 0), chestLifted(9, 8), { after: 0, count: 2, seconds: 60 / 26 }) }],
      also: [...laid, bodySeen.bent("head", "set/settled", 7, 13)],
    }),
  ];
}

/** Both heels go out ahead. Crossed, the right one lies on the other side of the left one. */
function legsOut(kind: "stretched" | "crossed"): idleCase.ILegs {
  const [left, right] = kind === "crossed" ? [{ x: 0.02, z: 0.31 }, { x: 0.27, z: 0.36 }] as const : [{ x: 0.04, z: 0.33 }, { x: -0.04, z: 0.33 }] as const;
  return {
    sides: SIDES, through: [footRaised("left", limbs.legs({ x: left.x / 2, y: 0.04, z: left.z / 2 })), footRaised("right", limbs.legs({ x: right.x / 2, y: kind === "crossed" ? 0.13 : 0.04, z: right.z / 2 }))],
    on: [footing("leftHeel", limbs.legs(left), KEPT), footing("rightHeel", limbs.legs(right), KEPT)],
  };
}
const legsSeen = (kind: "stretched" | "crossed"): readonly IAutoMovieStagingStatement[] => [
  bodySeen.moved("leftSole", "set/begin", "set/settled", { least: limbs.leg(0.11) }, AXES.ahead), bodySeen.past("rightSole", "leftSole", kind === "crossed" ? AXES.left : AXES.right, ["set/settled", "set/kept"], { least: limbs.leg(0.05) }),
];

/** The back of the seat bears the trunk wherever it comes to it. */
function backed(): IContact {
  return { a: onPart(SEAT, "back"), b: onPart("a", "upperBack"), hold: { ...tilted(45), ...ON_FACE }, ...KEPT };
}

function slouches(): IStagedCase {
  return sits("idle-seated-slouch", ARMCHAIR, {
    settles: 0.9, leaves: 0.8, lasts: 6.7, pose: { chest: limbs.legs({ z: -0.12 }), ...ON_THIGHS }, legs: legsOut("crossed"), bears: [backed()], also: legsSeen("crossed"),
  });
}

/** The left arm lies along the top of the back. */
function sprawls(legs: "stretched" | "crossed"): IStagedCase {
  return sits(`idle-sofa-sprawl-${legs}`, SOFA, {
    settles: 0.9, leaves: 0.8, lasts: 6.7, legs: legsOut(legs), bears: [backed()],
    pose: { chest: limbs.legs({ z: -0.14 }), hands: onSides.EASED, meets: [["leftPalm", facing(shifted(onPart(SEAT, "backTopDrape"), { x: 0.15 })), tilted(40)], lies("rightPalm", "rightThighFront")] },
    also: [...legsSeen(legs), bodySeen.apart("leftPalm", onPart(SEAT, "backTopDrape"), ["set/settled", "set/kept"], { most: 0.2 })],
  });
}

/** Both feet come up on the seat to the left, and both hands draw a cushion to the breast. The left one had it from the begin. */
function curls(): IStagedCase {
  const [settles, lasts] = [0.9, 6.7];
  const onSofa = (side: AutoMovieBodySide, x: number): IContact => ({ a: shifted(onPart(SEAT, "top"), { x: x - BESIDE, z: 0.12 }), b: onPart("a", `${side}Sole`), hold: tilted(50), ...KEPT });
  const corner = { out: AXES.ahead, fingers: AXES.down } as const;
  const shown = sits("idle-curl-up-with-pillow", SOFA, {
    settles, leaves: 0.8, lasts, pose: { chest: limbs.legs({ z: -0.05 }), hands: { left: { fingers: FINGERS.pinched }, right: { fingers: FINGERS.pinched } } },
    beside: () => [inHand.loose(partModel("cushion", AutoMovieArchetypePillow.part({ kind: "throwCushion", squeeze: GIVES.pillow })))],
    legs: { sides: SIDES, through: [footRaised("left", limbs.legs({ x: 0.22, y: 0.55, z: -0.02 })), footRaised("right", limbs.legs({ x: 0.22, y: 0.55, z: -0.02 }))], on: [onSofa("left", 0.45), onSofa("right", 0.32)] },
    also: SIDES.map((side) => bodySeen.moved(`${side}Sole`, "set/begin", "set/settled", { least: limbs.leg(0.22) }, AXES.up)),
  });
  return goesOn(shown.name, shown, {
    seconds: 0,
    does: () => [
      inHand.pinched("cushion", { site: "leftCornerGrip", side: "left", ...corner }),
      propAct.keeps("hugs", BEGIN, propAct.comes(onPart("cushion", "centerHug"), facing(onPart("a", "sternum")), settles, propAct.nearly(30))),
      ...propAct.steadies("helps", "right", BEGIN, propAct.worked(gripOf({ side: "right", on: onPart("cushion", "rightCornerGrip"), ...corner })), settles, null),
    ],
  });
}

/** From a seat on the ground with bent knees: the feet come in, each palm goes round the other shin, and the chin may come to a knee. */
function hugsKnees(chin: boolean): IStagedCase {
  const inward = (side: AutoMovieBodySide) => FOOT_PARTS.map((part) => footing(`${side}${part}`, limbs.legs({ z: -0.11 }), KEPT));
  return satCase(`idle-floor-hug-knees${chin ? "-chin" : ""}`, { on: ORIGIN, ahead: 48 }, idleCase.setOf({
    settles: 0.9, leaves: 0.8, lasts: 6.7, balanced: [], bears: [seatWay.bears({ from: "begin", to: null, sets: null }, GROUND_TOP)],
    pose: {
      chest: limbs.legs({ z: chin ? 0.15 : 0.09 }), hands: onSides.EASED,
      meets: [lies("leftPalm", "rightShin", 60), lies("rightPalm", "leftShin", 60), ...(chin ? [lies("chin", "leftKnee", 80)] : [])],
    },
    plays: [{ id: "bows", rest: { "spine.flexion": 12, "chest.flexion": 10 } }],
    legs: { sides: SIDES, through: SIDES.map((side) => footRaised(side, limbs.legs({ y: 0.02, z: -0.05 }))), on: SIDES.flatMap(inward) },
    also: [
      bodySeen.moved("leftKnee", "set/begin", "set/settled", { least: limbs.leg(0.022) }, AXES.up), bodySeen.apart("leftPalm", "rightShin", ["set/settled", "set/kept"], { most: limbs.arm(0.051) }), bodySeen.apart("rightPalm", "leftShin", ["set/settled", "set/kept"], { most: limbs.arm(0.051) }),
      ...(chin ? [bodySeen.apart("chin", "leftKnee", ["set/settled", "set/kept"], { most: limbs.leg(0.032) })] : []),
    ],
  }));
}

function lying(): readonly IStagedCase[] {
  const seconds = { settles: 0.5, between: 5, leaves: 0.5 } as const;
  const [rest, sleeps] = [turned(0, 0), { ...pair({ eyeBlink: 1 }), jawOpen: 0.05 }];
  const lain = (name: string, plays: readonly idleCase.IPlay[], also: readonly IAutoMovieStagingStatement[]): IStagedCase => companyCase(`idle-lying-${name}`, {
    seconds: 6.6, persons: [], things: (person) => [liesOnBack.placed({ id: "a", person, at: ORIGIN })], does: () => [stays([]), ...plays.map((play) => idleCase.played(play, seconds)), ...also],
  });
  return [
    // The head rolls once to the side and back.
    lain("asleep", [{ id: "rests", rest: sleeps }, { id: "rolls", rest, stirs: stir(rest, turned(8, 10), [1.6, 0.8, 0.4, 0.8]) }], [bodySeen.turned("head", "chest", "rolls/key3", { least: 10, most: 25 })]),
    lain("awakeCalm", [{ id: "rests", rest: FACES.content }], [bodySeen.moved("crown", "rests/key0", ["rests/key1", "rests/key2"], { most: limbs.leg(0.021) })]),
    // To both sides, and one deep breath.
    lain("awakeRestless", [
      { id: "rolls", rest, stirs: [...stir(rest, turned(14, 18), [0.3, 0.5, 0.2, 0.4]), ...stir(rest, turned(-14, -18), [0.3, 0.5, 0.2, 0.4])] }, { id: "sighs", rest: chestLifted(0, 0), stirs: stir(chestLifted(0, 0), chestLifted(-4, 6), [2.9, 0.8, 0.2, 0.8]) },
    ], [bodySeen.turned("head", "chest", "rolls/key3", { least: 20, most: 40 }), bodySeen.turned("head", "chest", "rolls/key7", { least: -40, most: -20 })]),
    lounges(),
  ];
}

/** On the ground on the back. A head that rolls takes the place that bears it along, and a part that is left out may come up. */
function stays(free: readonly string[]): IAutoMovieStagingGroup {
  const [first, ...others] = ["seat", "upperBack", "headBack", "leftHeel", "rightHeel"].filter((part) => !free.includes(part)).map((part) => ({
    a: GROUND_TOP, b: onPart("a", part), hold: part === "headBack" ? { ...OPEN_TURNS, ...ON_FACE } : LAIN,
  }));
  return AutoMovieMotionContact.bear({ id: "a lies", location: here(), from: STAGE_START, lasts: null, balanced: [], pose: UNSTATED, ends: [first!, ...others] });
}

/** Both hands go behind the head, and the left ankle goes over the right one. */
function lounges(): IStagedCase {
  const [ankle, ground] = [shifted(onPart("a", "leftCalf"), limbs.legs({ z: -0.15 })), GROUND_TOP];
  const until: IAutoMovieInstantReference = at("reclines/end");
  return companyCase("idle-lying-lounging", {
    seconds: 6.8, persons: [], things: (person) => [liesOnBack.placed({ id: "a", person, at: ORIGIN })],
    does: () => [
      stays(["leftHeel", "headBack"]),
      propAct.brings("reclines", BEGIN, [behind("left", 0.9), behind("right", 0.9)], 4.2),
      ...SIDES.flatMap((side) => [propAct.shapes(`${side} hand`, BEGIN, side, FINGERS.eased, 0.6, until), propAct.home(until, side, 0.8)]),
      AutoMovieMotionContact.rest({ id: "crosses", location: here(), from: BEGIN, a: shifted(onPart("a", "rightShin"), limbs.legs({ z: -0.15 })), b: ankle, hold: tilted(60), arrives: 0.9, lasts: until, stance: UNSTATED }),
      AutoMovieMotionContact.rest({ id: "uncrosses", location: here(), from: until, a: ground, b: onPart("a", "leftHeel"), hold: LAIN, arrives: 0.8, lasts: null, stance: UNSTATED }),
      ...SIDES.map((side) => bodySeen.apart(`${side}Palm`, "headBack", ["reclines/brought", "reclines/end"], { most: limbs.arm(0.206) })), bodySeen.moved("leftHeel", "crosses/begin", "crosses/contact", { least: limbs.leg(0.033) }, AXES.up), bodySeen.past("leftHeel", "leftKnee", AXES.right, "crosses/contact", { least: 0 }),
    ],
  });
}

/** The palm comes on the back of the head, beside the other one. Its +X goes to the left. */
function behind(side: AutoMovieBodySide, arrives: number) {
  return propAct.comes(onPart("a", `${side}Palm`), facing(shifted(onPart("a", "headBack"), limbs.arms({ x: 0.09 * outOf(side) }))), arrives, tilted(50));
}

/** The seat of an office chair turns with its sitter while the balls of the feet stay, and its back gives way by some degrees. */
function turnsOn(name: string, seconds: number, { swivel, recline, does }: { readonly swivel: readonly (readonly [when: number, degrees: number])[]; readonly recline: number; readonly does: () => readonly IAutoMovieStagingStatement[] }): IStagedCase {
  const [first, ...others] = swivel.map(([when, value]) => ({ when, values: [{ of: "swivel", value }] as const }));
  const toes = ([side, ...rest]: readonly [AutoMovieBodySide, ...AutoMovieBodySide[]]) => {
    const ball = (one: AutoMovieBodySide) => ({ a: GROUND_TOP, b: onPart("a", `${one}ToePads`), hold: { ...keptFrom(STAGE_START), ...OPEN_TURNS } });
    return [ball(side), ...rest.map(ball)] as const;
  };
  return companyCase(name, {
    seconds, persons: [],
    things: (person) => [
      placeModel({ declaration: partModel(SEAT, AutoMovieArchetypeSeat.part({ kind: "office", mass: 15, squeeze: GIVES.seat })), at: ORIGIN, fixed: true }), placeOnSeat({ person, seat: onPart(SEAT, "seat"), back: 0.24, sole: office.seatHeight! }),
    ],
    does: () => [
      placeOnSeat.stays(onPart(SEAT, "seat"), {}), AutoMovieMotionContact.bear({ id: "feet stand", location: here(), from: STAGE_START, lasts: null, balanced: [], pose: UNSTATED, ends: toes(["left", "right"]) }),
      AutoMovieMotionPosture.play({ id: "swivels", location: here(), from: STAGE_START, body: SEAT, pace: { type: "keyed" }, keys: [first!, ...others] }),
      AutoMovieMotionPosture.play({ id: "reclines", location: here(), from: STAGE_START, body: SEAT, pace: { type: "keyed" }, keys: [{ when: 0.3, values: [{ of: "recline", value: 0 }] }, { when: 0.5, values: [{ of: "recline", value: recline }] }, { when: seconds - 1.6, values: [{ of: "recline", value: recline }] }, { when: 0.5, values: [{ of: "recline", value: 0 }] }] }),
      ...does(),
    ],
  });
}

/** Back with both hands behind the head, 25 degrees to the left and as many to the right. */
function swivels(): IStagedCase {
  return turnsOn("idle-office-chair-swivel", 7, {
    recline: 15, swivel: [[0, 0], [1.3, 0], [0.8, 25], [0.1, 25], [1.6, -25], [0.1, -25], [0.8, 0]],
    does: () => [
      AutoMovieMotionContact.rest({ id: "leans back", location: here(), from: BEGIN, a: onPart(SEAT, "back"), b: onPart("a", "upperBack"), hold: { ...tilted(45), ...ON_FACE }, arrives: 0.5, lasts: at(STAGE_START.id, 5.7), stance: UNSTATED }),
      propAct.brings("reaches back", BEGIN, [behind("left", 0.6), behind("right", 0.6)], 4.8),
      ...SIDES.map((side) => propAct.shapes(`${side} hand`, BEGIN, side, FINGERS.eased, 0.6, at("reaches back/end"))),
      ...SIDES.map((side) => propAct.home(at("reaches back/end"), side, 0.6)),
      bodySeen.moved("sternum", "reaches back/begin", "reaches back/brought", { most: limbs.leg(-0.022) }, AXES.ahead),
      // The back of the chair stands behind the axis, so it goes the other way.
      bodySeen.moved(onPart(SEAT, "back"), "swivels/key1", "swivels/key2", { most: -0.04 }, AXES.left), bodySeen.moved(onPart(SEAT, "back"), "swivels/key3", "swivels/key4", { least: 0.08 }, AXES.left),
    ],
  });
}

/** Round to somebody who came in from the left, and it stays so. */
function greets(): IStagedCase {
  const gaze = { "neck.twist": 6, "head.twist": 10 } as const;
  return turnsOn("idle-office-chair-to-visitor", 4.1, {
    recline: 0, swivel: [[0, 0], [0.8, 0], [0.8, 35], [2.5, 35]],
    does: () => [
      idleCase.played({ id: "greets", rest: { ...gaze, ...FACES.smile } }, { settles: 0.5, between: 1.6, leaves: 0.8 }),
      bodySeen.moved(onPart(SEAT, "back"), "swivels/key1", "swivels/key2", { most: -0.04 }, AXES.left), bodySeen.past("sternum", "upperBack", AXES.left, ["swivels/key2", "swivels/key3"], { least: limbs.leg(0.05) }),
    ],
  });
}

/** What lies on the ground stays where it is and may roll. */
const LAIN: IAutoMovieDirections = { ...keptFrom(STAGE_START), turnX: OPEN, turnZ: OPEN };
