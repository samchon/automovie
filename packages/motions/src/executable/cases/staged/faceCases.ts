import { AutoMovieMotionAttention } from "../../../templates/interaction/social/AutoMovieMotionAttention";
import {
  AutoMovieArchetypeAshtray, AutoMovieArchetypeCamera, AutoMovieArchetypeCigarette, AutoMovieArchetypeHandFan, AutoMovieArchetypeLighter, AutoMovieArchetypeMakeupItem, AutoMovieArchetypePhone,
  AutoMovieArchetypeTabletopSocialProps, AutoMovieArchetypeTissue,
} from "@automovie/archetypes";
import type { AutoMovieHumanSide, IAutoMovieDirections, IAutoMovieFrameOffset, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieModelDeclaration, IAutoMovieStagingStatement, IAutoMovieStagingValue } from "@automovie/interface";

import { ZERO } from "../../../internal/statement/ZERO";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionFace } from "../../../templates/everyday/tasks/AutoMovieMotionFace";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { AXES } from "./AXES";
import { BREATH_FACES } from "./BREATH_FACES";
import { FACES } from "../../../internal/expression/FACES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen as seen } from "./bodySeen";
import { comesTo } from "./comesTo";
import { companyCase } from "./companyCase";
import type { fingerBends } from "./fingerBends";
import { goesAlong } from "./goesAlong";
import { goesHome } from "./goesHome";
import { gripOf } from "./gripOf";
import { handAt } from "./handAt";
import { handCase } from "./handCase";
import { inHand } from "./inHand";
import { limbs } from "./limbs";
import { playRows } from "./playRows";
import { propAct } from "./propAct";
import { skinWay } from "./skinWay";
import { still } from "../../../internal/expression/still";
import { tableAt } from "./tableAt";
import { tilted } from "../../../internal/whole-body/tilted";

/**
 * Hands and things that come to the face, and things that are held before the eyes.
 *
 * All metres, degrees and seconds are chosen. A puff lasts as long as smokers were measured to draw.
 * Of a flame, smoke, cream and colour nothing is stated.
 */
export function faceCases(): readonly IStagedCase[] {
  return [...skin(), ...mimed(), ...helds(), ...watches(), ...phones(), ...films(), photographs(), selfie(), fans(), ...matches(), ...lighters(), ...smokes()];
}

const BEGIN: IAutoMovieInstantReference = at(STAGE_START.id, 0.3);
const RIGHT: readonly AutoMovieHumanSide[] = ["right"];

/** All turns as those of the target. */
const SQUARE: IAutoMovieDirections = { turnX: ZERO, turnY: ZERO, turnZ: ZERO };

/** Seconds to the face, there, and back. */
const [COMES, STAYS, BACK] = [0.45, 0.4, 0.45];

/** Fingers and palms on the skin. */
function skin(): readonly IStagedCase[] {
  const rubs = (name: string, eye: AutoMovieHumanSide): IStagedCase => {
    /** On the lid, some metres to the left of its middle. Its `+Y` looks ahead. */
    const lid = (x: number): IAutoMovieFrameReference => facing(shifted(onPart("a", `${eye}Eye`), { x, z: 0.012 }, turnedBy("x", 90)));
    // From the inner corner to the outer one.
    const out: number = eye === "left" ? 0.012 : -0.012;
    const stroke = (x: number, arrives: number, lasts?: number): handCase.IStroke => ({ arrives, ...(lasts === undefined ? {} : { lasts }), hands: { right: { fingers: FINGERS.one } }, meets: [["rightIndexPad", lid(x), tilted(60)]] });
    return handCase(`face-${name}`, {
      strokes: [stroke(-out, COMES), stroke(out, 0.25), stroke(-out, 0.25), stroke(out, 0.25), stroke(-out, 0.25, STAYS)], back: BACK, wears: { [eye === "left" ? "eyeBlinkLeft" : "eyeBlinkRight"]: 1 },
      also: [seen.moved("rightIndexPad", "gesture/stroke0", "gesture/stroke1", { least: limbs.arm(0.026) })],
    });
  };
  const goes = (name: string, hands: skinWay.IHands, stops: Parameters<typeof skinWay.through>[1], more: Partial<handCase.IShown> = {}): IStagedCase => handCase(name, { strokes: skinWay.through(hands, stops), back: BACK, ...more });
  const palm = { sides: RIGHT, end: "Palm", fingers: FINGERS.eased } as const;
  const cheek = { on: "Cheek" } as const;
  return [
    rubs("rub-eyes", "right"), rubs("rub-other-eye", "left"),
    goes("face-apply-cream", { ...palm, sides: ["left", "right"] }, [{ ...cheek, arrives: COMES }, ...skinWay.rubs(cheek, { on: "Cheek", shift: { z: 0.03 } }, 2, 0.6), { ...cheek, arrives: 0.1, lasts: STAYS }], {
      also: SIDES.map((side) => seen.moved(`${side}Palm`, "gesture/stroke0", "gesture/stroke1", { least: limbs.arm(0.035) }, seen.UP)),
    }),
    goes("face-blow-nose", { ...palm, tilt: 70 }, [{ on: "nose", arrives: COMES, lasts: STAYS }], { wears: { "head.flexion": 20, ...BREATH_FACES.sniffle } }),
    goes("face-apply-lipstick", { sides: RIGHT, end: "IndexTip", fingers: FINGERS.one, tilt: 60 }, [{ on: "mouth", arrives: COMES }, { on: "mouth", shift: { x: -0.03 }, arrives: 0.225 }, { on: "mouth", arrives: 0.225, lasts: STAYS }]),
    goes("hand-face-touch-nose", { sides: RIGHT, end: "IndexTip", fingers: FINGERS.one, tilt: 60 }, [{ on: "nose", arrives: 0.5, lasts: STAYS }], { back: 0.5 }),
    goes("hand-face-cover-mouth", { ...palm, sides: ["left"] }, [{ on: "mouth", arrives: 0.5, lasts: STAYS }], { back: 0.5 }),
    // The palm goes to its own side and never leaves the skin.
    goes("hand-face-wipe-mouth", palm, [{ on: "mouth", arrives: 0.5 }, { on: "mouth", shift: { x: 0.045 }, arrives: 0.5, lasts: STAYS }], { back: 0.5, also: [seen.moved("rightPalm", "gesture/stroke0", "gesture/stroke1", { most: limbs.arm(-0.061) }, seen.LEFT)] }),
  ];
}

/** Hands that show a flame, a watch, a phone, a camera and a fan that are not there. */
function mimed(): readonly IStagedCase[] {
  const shown = (name: string, side: AutoMovieHumanSide, places: readonly [readonly [handAt.IPlace, number], ...(readonly [handAt.IPlace, number])[]], fingers: fingerBends.IFingers, wears?: playRows.IShown): IStagedCase => {
    const [first, ...others] = places.map(([place, arrives], index): handCase.IStroke => ({ arrives, ...(index === places.length - 1 ? { lasts: STAYS } : {}), hands: { [side]: { fingers, at: place } } }));
    return handCase(name, { strokes: [first!, ...others], back: BACK, ...(wears === undefined ? {} : { wears }), also: [seen.moved(`${side}Palm`, "gesture/begin", "gesture/stroke0", { least: limbs.arm(0.26) }, seen.UP)] });
  };
  const upright = { fingers: { x: -0.3, y: 1, z: 0 }, palm: AXES.back } as const;
  const fan = (out: number, up: number, ahead: number): handAt.IPlace => ({ from: "head", out, up, ahead, fingers: { x: -0.2, y: 1, z: 0 }, palm: { x: -1, y: 0, z: -0.4 } });
  const strokes = Array.from({ length: 6 }).flatMap(() => [[fan(0.23, 0.07, 0.22), 0.1], [fan(0.17, 0.03, 0.18), 0.1]] as const);
  return [
    shown("face-light-cigarette", "right", [[{ from: "head", out: limbs.arm(0.03), up: limbs.arm(-0.05), ahead: limbs.arm(0.35), fingers: { x: -0.6, y: 0.7, z: 0.2 }, palm: { x: -0.7, y: 0, z: -0.7 } }, COMES]], FINGERS.pinched),
    shown("face-check-watch", "left", [[{ ...WRIST, out: limbs.arm(0.13), ahead: limbs.arm(0.4) }, COMES]], FINGERS.eased), shown("face-check-phone", "right", [[{ ...upright, out: limbs.arm(0.17), up: limbs.arm(-0.09), ahead: limbs.arm(0.42) }, COMES]], FINGERS.cupped, { "head.flexion": 18 }),
    shown("face-selfie", "right", [[{ ...upright, out: limbs.arm(0.13), up: limbs.arm(0.26), ahead: limbs.arm(0.66) }, COMES]], FINGERS.cupped), shown("face-fan-self", "right", [[fan(0.17, 0.03, 0.18), COMES], ...strokes], FINGERS.flat),
  ];
}

/** The back of the wrist up before the chest. */
const WRIST: handAt.IPlace = { out: limbs.arm(0.07), up: limbs.arm(0.02), ahead: limbs.arm(0.47), fingers: { x: -0.9, y: 0.1, z: 0.35 }, palm: { x: 0, y: -0.8, z: 0.6 } };

/** A thing that a hand holds from the first second on, away from the ground. */
function carried(declaration: IAutoMovieModelDeclaration, values?: readonly IAutoMovieStagingValue[]): IPlacedModel {
  const { body, ...others } = placeModel({ declaration, at: { x: 0, y: 0, z: 0 } });
  return inHand.placed({ ...others, body: { ...body, ...(body.start === undefined || values === undefined ? {} : { start: { ...body.start, values } }) } });
}

/** A brush and a tissue. */
function helds(): readonly IStagedCase[] {
  const { create, REFERENCE } = AutoMovieArchetypeMakeupItem;
  const lips = (x: number, arrives: number) => propAct.comes(facing(onPart("brush", "tip")), shifted(onPart("a", "mouth"), { x }), arrives, tilted(70));
  return [
    companyCase("face-lip-brush", {
      seconds: 2.5, things: () => [carried(create({ location: here(), id: "brush", kind: "makeupBrush", ...REFERENCE.makeupBrush }))],
      does: () => [
        inHand.pinched("brush", { site: "grip", fingers: AXES.ahead }), pinches(), propAct.passes("paints", BEGIN, [lips(0, COMES), lips(-0.03, 0.225), lips(0, 0.225), lips(0, STAYS)]), propAct.home(at("paints/end"), "right", BACK),
        seen.apart(onPart("brush", "tip"), "mouth", "paints/arrival0", { most: 0.01 }), seen.moved(onPart("brush", "tip"), "paints/arrival0", "paints/arrival1", { least: 0.02 }, seen.LEFT),
      ],
    }),
    companyCase("face-blow-nose-tissue", {
      seconds: 2.1, things: () => [carried(AutoMovieArchetypeTissue.create({ location: here(), id: "tissue", length: 0.2, width: 0.2, thickness: 0.0004, mass: 0.0016 }))],
      does: () => [
        inHand.pinched("tissue", { site: "grip", out: AXES.down, fingers: AXES.ahead, before: { z: 0.05 } }), pinches(FINGERS.cupped),
        propAct.brings("blows", BEGIN, [propAct.comes(facing(onPart("tissue", "face")), onPart("a", "nose"), COMES, tilted(60))], STAYS), propAct.home(at("blows/end"), "right", BACK),
        playRows("bows", 0.3, [[0, still(BLOWS)], [COMES, BLOWS], [STAYS, BLOWS], [BACK, still(BLOWS)]]), seen.bent("head", "blows/brought", 15, 25),
      ],
    }),
  ];
}

const BLOWS: playRows.IShown = { "head.flexion": 20, ...BREATH_FACES.sniffle };

/** The fingers of a hand about what it holds, from the first second to the end. */
function pinches(fingers: fingerBends.IFingers = FINGERS.pinched, side: AutoMovieHumanSide = "right") {
  return propAct.shapes(`${side} fingers`, STAGE_START, side, fingers, 0.2, null);
}

/** The wrist comes up, the eyes and the head go to it, and the face shows what the time means. */
function watches(): readonly IStagedCase[] {
  const read = (mood: string, wears: AutoMovieHumanSide, hold: number, shows: readonly [seconds: number, hold: number, shown: playRows.IShown] | null): IStagedCase => {
    const reacts: number = shows === null ? 0 : shows[0] + shows[1];
    const other: AutoMovieHumanSide = otherOf(wears);
    const cuff = (toElbow: number, arrives: number): handCase.IStroke => ({
      arrives, hands: { [wears]: { fingers: FINGERS.eased, at: WRIST }, [other]: { fingers: FINGERS.pinched } },
      // The `+X` of a wrist runs to the left of a body whose arms are stretched out.
      meets: [[`${other}IndexPad`, facing(shifted(onPart("a", `${wears}Wrist`), { x: wears === "left" ? -toElbow : toElbow, y: 0.01 })), tilted(60)]],
    });
    const arm: handCase.IStroke = { arrives: 0.5, lasts: hold + reacts, hands: { [wears]: { fingers: FINGERS.eased, at: WRIST } } };
    const last: string = shows === null ? "gesture/stroke1" : "gesture/stroke0";
    return handCase(`face-read-watch-${mood}`, {
      // The other hand first pushes the sleeve to the elbow.
      strokes: shows === null ? [cuff(0.03, 0.5), { ...cuff(0.075, 0.35), lasts: hold }] : [arm], back: 0.5,
      also: [
        AutoMovieMotionAttention.eyes({ body: "a", id: "reads", location: here(), from: BEGIN, toward: onPart("a", `${wears}Wrist`), arrives: 0.5, lasts: at(last) }), playRows("bows", 0.3, [[0, { "head.flexion": 0 }], [0.5, { "head.flexion": 18 }], [hold, { "head.flexion": 18 }], [0.35, { "head.flexion": shows === null ? 0 : -6 }]]),
        ...(shows === null ? [] : [playRows("reacts", 0.8 + hold, [[0, still(shows[2])], [shows[0], shows[2]], [shows[1], shows[2]], [0.5, still(shows[2])]])]),
        seen.moved(`${wears}Wrist`, "bows/begin", "gesture/stroke0", { least: limbs.arm(0.26) }, seen.UP), seen.past(`${wears}Wrist`, "sternum", seen.AHEAD, "gesture/stroke0", { least: limbs.arm(0.21) }),
      ],
    });
  };
  return [read("neutral", "left", 0.8, null), read("relieved", "right", 0.9, [0.35, 0.5, FACES.smile]), read("late", "left", 0.5, [0.2, 0.4, BREATH_FACES.gaspShock])];
}

function phone(): IPlacedModel {
  return carried(AutoMovieArchetypePhone.create({ location: here(), id: "phone", model: "iphone16" }));
}

/** The back of the phone lies on the fingers of the right hand. */
const ON_BACK = { at: { x: 0, y: 0.06, z: 0 }, out: AXES.back, fingers: { x: -0.5, y: 0.8660254, z: 0 }, before: { y: 0.02, z: 0.03 } } as const;

/** A place on the display, metres up from its middle and over the glass. */
function onGlass(up: number, over: number): IAutoMovieFrameOffset {
  return shifted(onPart("phone", "face"), { y: over, z: -up });
}

/** The eyes on something from the begin until an act of the face leaves. */
function watched(toward: IAutoMovieFrameReference, until: string): readonly IAutoMovieStagingStatement[] {
  return [AutoMovieMotionAttention.eyes({ body: "a", id: "looks", location: here(), from: BEGIN, toward, arrives: 0.5, lasts: at(until) })];
}

/** The phone before the breast, read, worked with the thumb and put away. */
function phones(): readonly IStagedCase[] {
  // The display looks back and up at the eyes, and its lower edge points down and back.
  const view: IAutoMovieFrameOffset = shifted(worldAt({ x: -0.08, y: 1.3, z: 0.36 }), undefined, turnedBy("x", -120));
  const thumb: IAutoMovieFrameReference = onPart("a", "rightThumbPad");
  const reads = (from: IAutoMovieInstantReference, works: AutoMovieMotionFace.IPresent["works"], lasts: number, returns: AutoMovieMotionFace.IPresent["returns"]) => AutoMovieMotionFace.present({
    id: "reads", location: here(), from, shows: { type: "placed", end: onPart("phone", "face"), target: view, hold: SQUARE }, arrives: 0.6, helps: [], aims: [], works, lasts, returns, stance: UNSTATED,
  });
  const bows = (start: number, stays: number) => playRows("bows", start, [[0, { "head.flexion": 0 }], [0.5, { "head.flexion": 18 }], [stays, { "head.flexion": 18 }], [0.6, { "head.flexion": 0 }]]);
  // Against the front of the thigh with its top down.
  const pocket: IAutoMovieFrameReference = onPart("a", "rightPocketFront");
  const grip = { ...ON_BACK, on: onPart("phone") } as const;
  return [
    companyCase("face-scroll-phone", {
      seconds: 4.7, things: () => [phone()],
      does: () => [
        inHand.pinched("phone", ON_BACK), pinches(HOLDING), ...watched(onPart("phone", "face"), "reads/leaves"), bows(0.3, 2.6),
        reads(BEGIN, [
          { type: "presses", waits: 0.1, presses: { end: thumb, sites: [{ on: onPart("phone", "sideButtonPush"), when: 0.2, lasts: 0.1 }], hold: propAct.nearly(60), force: null, clear: 0.01 } },
          {
            type: "repeats", waits: 0,
            repeats: { count: 2, period: { least: 0.87, most: 0.87 }, touches: [], places: [{ end: thumb, target: facing(onGlass(-0.035, 0)), share: 0.35, sets: null }, { end: thumb, target: facing(onGlass(0.005, 0)), share: 0.65, sets: null }, { end: thumb, target: facing(onGlass(-0.02, 0.015)), share: 1, sets: null }] },
          },
        ], 0.6, [goesHome({ arrives: 0.6 })]),
        seen.apart("rightThumbPad", onPart("phone", "sideButtonPush"), "reads/way/works0/contact0", { most: 0.012 }),
      ],
    }),
    companyCase("face-phone-from-pocket", {
      seconds: 5, things: () => [phone()],
      does: () => [
        propAct.takes({ id: "takes", from: BEGIN, thing: "phone", grip: gripOf(grip), lies: pocket, base: "face", arrives: 0.6, holds: at("stows/leaves") }), reads(at("takes/end"), [], 0.6, []), ...watched(onPart("phone", "face"), "reads/leaves"), bows(1.1, 1.1),
        propAct.puts({ id: "stows", from: at("reads/leaves"), thing: "phone", on: pocket, base: "face", arrives: 0.7, returns: { arrives: 0.5 } }),
        seen.moved(onPart("phone", "face"), "takes/contact", "reads/shown", { least: 0.3 }, seen.UP), seen.apart(onPart("phone", "face"), "rightPocketFront", "stows/end", { most: 0.02 }),
      ],
    }),
  ];
}

/** The fingers beside a phone, with the thumb free over the display. */
const HOLDING: fingerBends.IFingers = { Index: [15, 25, 15], Middle: [20, 30, 20], Ring: [20, 30, 20], Little: [20, 30, 20] };

/** The lens follows what it films, and the trunk turns with it. */
function films(): readonly IStagedCase[] {
  const button: IAutoMovieFrameReference = onGlass(-0.05, 0);
  const tap = (waits: number): AutoMovieMotionFace.IWork => ({ type: "presses", waits, presses: { end: onPart("a", "rightThumbPad"), sites: [{ on: button, when: 0.25, lasts: 0.1 }], hold: propAct.nearly(60), force: null, clear: 0.015 } });
  const film = (
    name: string, { top, target, works, lasts, turns, lands = false, walker = false }:
    { readonly top: "up" | "left"; readonly target: IAutoMovieFrameReference; readonly works: AutoMovieMotionFace.IPresent["works"]; readonly lasts: number; readonly turns: readonly [number, number]; readonly lands?: boolean; readonly walker?: boolean },
  ): IStagedCase => {
    // The site of the lens looks out of it, and its +Z to the lower edge of the phone.
    const lower = top === "up" ? AXES.down : AXES.right;
    const placed = handAt("left", { out: 0, up: limbs.arm(walker ? 0.17 : 0.24), ahead: limbs.arm(walker ? 0.66 : 0.7), fingers: lower, palm: AXES.ahead });
    const walks = goesAlong({ person: "b", id: "walks", from: STAGE_START, step: 0.6, steps: 6, seconds: 0.6 });
    const total: number = 0.7 + lasts + works.length * 0.75;
    return companyCase(name, {
      seconds: 0.3 + total + 0.6 + 0.4, ...(walker ? { persons: [{ id: "a" }, { id: "b", at: { x: -1.6, y: 0, z: 2.4 }, facing: 90, moves: true }] } : {}), things: () => [phone()],
      does: () => [
        inHand.pinched("phone", ON_BACK), pinches(HOLDING), ...(walker ? [walks] : []), ...watched(onPart("phone", "face"), "films/leaves"),
        AutoMovieMotionFace.present({
          id: "films", location: here(), from: BEGIN, arrives: 0.7, works, lasts, returns: [goesHome({ arrives: 0.6 })], aims: [], stance: UNSTATED,
          shows: { type: "placed", end: onPart("phone", "lens"), hold: SQUARE, target: { type: "aimed", from: placed, axis: AXES.up, toward: target, upright: { axis: AXES.ahead, toward: lower } } },
          // The left hand has the top edge between its pads.
          helps: lands ? [gripOf({ side: "left", on: onPart("phone", "topEdge"), out: AXES.back, fingers: AXES.down })] : [],
        }),
        ...(lands ? [propAct.shapes("left pinches", BEGIN, "left", FINGERS.pinched, 0.7, at("films/leaves")), propAct.home(at("films/leaves"), "left", 0.6)] : []),
        playRows("follows", 0.3, [[0, { "chest.twist": 0 }], [0.7, { "chest.twist": turns[0] }], [total - 0.7, { "chest.twist": turns[1] }], [0.6, { "chest.twist": 0 }]]),
        top === "up"
          ? seen.past(onPart("phone", "topEdge"), onPart("phone", "microphone"), seen.UP, "films/shown", { least: 0.14 })
          : seen.past(onPart("phone", "topEdge"), onPart("phone", "microphone"), seen.LEFT, "films/shown", { least: 0.1 }),
        ...(walker ? [seen.past(onPart("phone", "lens"), onPart("phone", "face"), seen.LEFT, "films/shown", { most: -0.001 }), seen.past(onPart("phone", "lens"), onPart("phone", "face"), seen.LEFT, "films/leaves", { least: 0.001 })] : []),
      ],
    });
  };
  const place: IAutoMovieFrameReference = worldAt({ x: 1.5, y: 1.35, z: 2.6 });
  return [
    film("face-film-portrait", { top: "up", target: place, works: [tap(0), tap(1.5)], lasts: 0.3, turns: [20, 20] }), film("face-film-landscape", { top: "left", target: place, works: [], lasts: 1.8, turns: [20, 20], lands: true }),
    film("face-film-a-walker", { top: "up", target: onPart("b", "sternum"), works: [tap(0)], lasts: 2.6, turns: [-25, 30], walker: true }),
  ];
}

/** The camera at the eye with the left hand under it, and the index on its button. */
function photographs(): IStagedCase {
  return companyCase("face-photograph", {
    seconds: 3, things: () => [carried(AutoMovieArchetypeCamera.create({ location: here(), id: "camera", model: "grIII" }))],
    does: () => [
      inHand.pinched("camera", { site: "grip", fingers: AXES.ahead, before: { y: 0.02, z: 0.03 } }), pinches({ Thumb: [15, 20, 20], Middle: [30, 60, 30], Ring: [30, 60, 30], Little: [30, 60, 30] }),
      propAct.shapes("cups", BEGIN, "left", FINGERS.cupped, 0.7, at("photographs/leaves")),
      AutoMovieMotionFace.present({
        id: "photographs", location: here(), from: BEGIN, arrives: 0.7, lasts: 0.3, stance: UNSTATED, returns: [goesHome({ arrives: 0.6 })],
        shows: { type: "laid", touch: { a: onPart("a", "noseBridge"), b: onPart("camera", "face"), hold: propAct.nearly(20) } },
        helps: [gripOf({ side: "left", on: onPart("camera", "support"), fingers: AXES.back, before: { z: 0.04 } })],
        aims: [{ frame: onPart("camera", "lens"), axis: AXES.up, toward: worldAt({ x: 0, y: 1.4, z: 3 }), within: 4, arrives: 0.7 }],
        works: [{ type: "presses", waits: 0.2, presses: { end: onPart("a", "rightIndexPad"), sites: [{ on: onPart("camera", "button"), when: 0.2, lasts: 0.1 }], hold: propAct.nearly(50), force: null, clear: 0.005 } }],
      }),
      propAct.home(at("photographs/leaves"), "left", 0.6), seen.past(onPart("camera", "lens"), onPart("camera", "face"), seen.AHEAD, "photographs/shown", { least: 0.02 }),
    ],
  });
}

/** The phone at arm's length above the eyes, its screen back at them. */
function selfie(): IStagedCase {
  const [screen, eyes] = [onPart("phone", "face"), onPart("a", "noseBridge")];
  return companyCase("face-selfie-phone", {
    seconds: 2.8, things: () => [phone()],
    does: () => [
      inHand.pinched("phone", ON_BACK), pinches(HOLDING), ...watched(onPart("phone", "lens"), "poses/leaves"), playRows("smiles", 0.5, [[0, still(FACES.smile)], [0.5, FACES.smile], [0.8, FACES.smile], [0.5, still(FACES.smile)]]),
      AutoMovieMotionFace.present({
        id: "poses", location: here(), from: BEGIN, arrives: 0.7, helps: [], aims: [], works: [], lasts: 0.8, returns: [goesHome({ arrives: 0.6 })], stance: UNSTATED,
        shows: { type: "placed", end: screen, target: shifted(eyes, { x: 0.1, y: 0.41, z: 0.06 }, turnedBy("x", 187)), hold: SQUARE },
      }),
      seen.past(screen, eyes, seen.AHEAD, ["poses/shown", "poses/leaves"], { least: 0.35 }), seen.past(onPart("phone", "topEdge"), onPart("phone", "microphone"), seen.UP, "poses/shown", { least: 0.14 }),
    ],
  });
}

/** A paddle fan whose blade looks at the face goes away and back. */
function fans(): IStagedCase {
  const before = (ahead: number, arrives: number) => propAct.comes(facing(onPart("fan", "face")), shifted(onPart("a", "nose"), { y: ahead, z: -0.04 }), arrives, tilted(15));
  const passes = Array.from({ length: 5 }).flatMap(() => [before(0.3, 0.2), before(0.2, 0.2)]);
  return companyCase("face-fan-held", {
    seconds: 4.1, things: () => [carried(AutoMovieArchetypeHandFan.create({ location: here(), id: "fan", kind: "paddle", ...AutoMovieArchetypeHandFan.REFERENCE.paddle }))],
    does: () => [
      inHand.round("right", "fan", "grip", 0.008), pinches(FINGERS.gripped), propAct.passes("fans", BEGIN, [before(0.2, 0.6), ...passes, before(0.2, 0.3)]), propAct.home(at("fans/end"), "right", 0.6),
      seen.apart(onPart("fan", "face"), "nose", ["fans/arrival0", "fans/end"], { least: 0.12, most: 0.36 }), seen.past(onPart("fan", "grip"), onPart("fan", "face"), seen.UP, ["fans/arrival0", "fans/end"], { most: -0.1 }),
    ],
  });
}

/** Before the mouth, a hand's width ahead of it. Its `+Y` looks up. */
const FLAME: IAutoMovieFrameOffset = shifted(onPart("a", "mouth"), limbs.arms({ y: 0.17, z: -0.02 }), turnedBy("x", 90));

/** The left hand against the wind beside a flame. */
function shield(thing: IAutoMovieFrameReference, from: IAutoMovieInstantReference, arrives: number, until: IAutoMovieInstantReference): readonly IAutoMovieStagingStatement[] {
  return [
    propAct.brings("shields", from, [comesTo(onPart("a", "leftPalm"), handAt("left", { from: "head", out: limbs.arm(0.14), up: limbs.arm(0.05), ahead: limbs.arm(0.35), fingers: AXES.up, palm: { x: -1, y: 0, z: 0 } }), arrives)], until),
    propAct.home(until, "left", 0.5), seen.apart("leftPalm", thing, "shields/brought", { least: 0.04, most: 0.12 }),
  ];
}

/** A match is drawn over the strip of a box, burns before the mouth and is shaken out. */
function matches(): readonly IStagedCase[] {
  const { create, REFERENCE: { matchbox, matchStick } } = AutoMovieArchetypeTabletopSocialProps;
  const [head, strip] = [onPart("match", "head"), onPart("box", "strikeStrip")];
  return ([false, true] as const).map((windy) => companyCase(windy ? "face-strike-match-shielded" : "face-strike-match", {
    seconds: 4.8, things: () => [carried(create({ location: here(), id: "match", kind: "matchStick", ...matchStick })), carried(create({ location: here(), id: "box", kind: "matchbox", ...matchbox }))],
    does: () => [
      // The stick goes on ahead of the fingers.
      inHand.pinched("match", { site: "grip", fingers: AXES.left }), pinches(), inHand.pinched("box", { side: "left", site: "sleeve", out: AXES.down, fingers: AXES.right }), pinches(FINGERS.cupped, "left"),
      AutoMovieMotionFace.strikeMatch({
        id: "lights", location: here(), from: BEGIN, arrives: 0.8, takes: 0.2, burns: 0.8, stance: UNSTATED, returns: [goesHome({ arrives: 0.5 })],
        strikes: {
          a: strip, b: head, hold: { ...propAct.nearly(70), x: { type: "open" }, y: ZERO, z: { type: "open" } },
          way: { points: [{ place: { x: -0.02, y: 0, z: 0 } }, { place: { x: 0.02, y: 0, z: 0 } }], attitude: { type: "free" }, pace: { type: "eased" } },
        },
        // The strip looks to the right, and the box runs ahead.
        holds: [{ end: strip, target: handAt("left", { out: limbs.arm(0.1), up: limbs.arm(-0.02), ahead: limbs.arm(0.59), fingers: AXES.down, palm: AXES.right }), hold: SQUARE, stance: UNSTATED }],
        carries: propAct.comes(head, FLAME, 1.1),
        shakes: { on: [{ type: "coordinate", coordinate: { body: "a", of: "rightHand", axis: "abduction" }, factor: 1 }], law: { type: "wave", period: 0.25, sines: [{ amplitude: 12, phase: 0 }] }, ramp: 0.1, lasts: 0.5 },
      }),
      ...(windy ? shield(head, at("lights/struck"), 1, at("lights/leaves")) : [propAct.home(at("lights/struck"), "left", 0.6)]),
      seen.moved(head, "lights/contact", "lights/struck", { least: 0.035 }, seen.AHEAD), seen.apart(head, "mouth", "lights/lit", { least: 0.09, most: 0.11 }),
    ],
  }));
}

/** The thumb rolls the wheel and keeps the valve down. */
function lighters(): readonly IStagedCase[] {
  const thumb: IAutoMovieFrameReference = onPart("a", "rightThumbPad");
  const wheel = shifted(onPart("lighter", "wheel"), { x: 0.003, z: 0.003 }, { x: 0.5, y: 0, z: -0.5, w: Math.SQRT1_2 });
  const works = (of: string, a: IAutoMovieFrameReference, waits: number, arrives: number, values: AutoMovieMotionFace.IDrives["drives"]["values"], lasts: number): AutoMovieMotionFace.IDrives => ({
    type: "drives", waits, drives: { a, b: facing(thumb), hold: propAct.nearly(50), coordinate: { body: "lighter", of }, arrives, values, pace: { type: "eased" }, lasts },
  });
  const flame: IAutoMovieFrameReference = onPart("lighter", "flame");
  const burns = (name: string, burn: number, shields: boolean): IStagedCase => companyCase(name, {
    seconds: 2.9 + burn, things: () => [carried(AutoMovieArchetypeLighter.create({ location: here(), id: "lighter", model: "J26" }), [{ of: "wheel", value: 60 }, { of: "valve", value: 0 }])],
    does: () => [
      inHand.pinched("lighter", { site: "grip", fingers: AXES.ahead, before: { y: 0.02, z: 0.04 } }), pinches({ Index: [55, 70, 40], Middle: [60, 80, 45], Ring: [65, 80, 45], Little: [65, 80, 45] }),
      AutoMovieMotionFace.present({
        id: "lights", location: here(), from: BEGIN, arrives: 0.7, helps: [], aims: [], lasts: 0.1, returns: [goesHome({ arrives: 0.6 })], stance: UNSTATED,
        shows: { type: "placed", end: flame, target: FLAME, hold: propAct.nearly(10) }, works: [works("wheel", wheel, 0, 0.2, [{ value: 0, when: 0.15 }], 0), works("valve", onPart("lighter", "valvePad"), 0, 0.1, [{ value: 0.003, when: 0.1 }, { value: 0.003, when: burn }, { value: 0, when: 0.2 }], 0)],
      }),
      ...(shields ? shield(flame, BEGIN, 0.7, at("lights/leaves")) : []), seen.apart(flame, "mouth", ["lights/shown", "lights/leaves"], { least: 0.09, most: 0.11 }),
    ],
  });
  return [burns("face-flick-lighter", 1, true), burns("face-light-cigarette-lighter", 0.4, false)];
}

/** Between the pads before the lips, and between them. */
function smokes(): readonly IStagedCase[] {
  const cigarette = () => carried(AutoMovieArchetypeCigarette.create({ location: here(), id: "cigarette", length: 0.084, diameter: 0.0079, filter: 0.025, mass: 0.0009 }, 1));
  const holds = () => [inHand.pinched("cigarette", { site: "grip", out: AXES.ahead, fingers: AXES.up }), propAct.shapes("pinches", STAGE_START, "right", { Thumb: FINGERS.pinched.Thumb, Middle: FINGERS.pinched.Middle, Ring: FINGERS.pinched.Ring, Little: FINGERS.pinched.Little }, 0.2, null)];
  const lips = (arrives: number) => propAct.comes(facing(onPart("cigarette", "mouth")), onPart("a", "mouth"), arrives, tilted(40));
  const draws = playRows("draws", 0.8, [[0, still(DRAWS)], [0.2, DRAWS], [1.8, DRAWS], [0.2, still(DRAWS)]]);
  const met = seen.apart(onPart("cigarette", "mouth"), "mouth", ["puffs/brought", "puffs/end"], { most: 0.01 });
  const exhales: playRows.IShown = { ...FACES.blowing, "head.flexion": -12, "head.twist": 15 };
  const rests = comesTo(onPart("a", "rightPalm"), handAt("right", { out: limbs.arm(0.3), up: limbs.arm(0.05), ahead: limbs.arm(0.33), fingers: { x: -0.2, y: 0.9, z: 0.3 }, palm: { x: -0.9, y: 0, z: 0.3 } }), 0.6);
  // The lit end goes down and ahead, over the middle of the tray.
  const [table, tray] = [tableAt({ x: -0.18, y: 0.9, z: 0.5 }), { x: -0.18, y: 0.9, z: 0.5 }];
  const index = (degrees: number): playRows.IShown => ({ "rightIndexProximal.flexion": degrees, "rightIndexIntermediate.flexion": 25, "rightIndexDistal.flexion": 15 });
  return [
    companyCase("face-smoke", { seconds: 3.8, things: () => [cigarette()], does: () => [...holds(), propAct.brings("puffs", BEGIN, [lips(0.6)], 1.85), propAct.home(at("puffs/end"), "right", 0.6), draws, met] }),
    companyCase("face-puff", {
      seconds: 6.3, things: () => [cigarette()],
      does: () => [
        ...holds(), propAct.brings("puffs", BEGIN, [lips(0.7)], 1.85), propAct.brings("lowers", at("puffs/end"), [rests], 2), propAct.home(at("lowers/end")), draws, met,
        playRows("exhales", 3.2, [[0, still(exhales)], [0.4, exhales], [1.6, exhales], [0.5, still(exhales)]]), seen.moved(onPart("cigarette", "mouth"), "puffs/end", "lowers/brought", { most: -0.15 }, seen.UP),
      ],
    }),
    companyCase("face-tap-ash", {
      seconds: 2.9, boxes: [table], things: () => [cigarette(), placeModel({ declaration: AutoMovieArchetypeAshtray.create({ location: here(), id: "tray", model: "harris" }), at: tray })],
      does: () => [
        ...holds(),
        propAct.brings("comes over", BEGIN, [propAct.comes(onPart("cigarette", "flame"), shifted(onPart("tray", "inside"), { y: 0.04 }, turnedBy("x", 135)), 0.6, tilted(25))], 0.75), propAct.home(at("comes over/end"), "right", 0.6),
        // It is raised over the paper and comes down on it twice.
        playRows("taps", 0.3, [[0, index(5)], [0.6, index(5)], [0.12, index(35)], [0.15, index(5)], [0.12, index(35)], [0.15, index(5)]]),
        seen.past(onPart("cigarette", "flame"), onPart("tray", "inside"), seen.UP, "comes over/brought", { least: 0.03, most: 0.05 }), seen.past(onPart("cigarette", "mouth"), onPart("cigarette", "flame"), seen.UP, "comes over/brought", { least: 0.03 }),
      ],
    }),
  ];
}

/** Cheeks drawn in at the paper. */
const DRAWS: playRows.IShown = { mouthPucker: 0.45, cheekSquintLeft: 0.2, cheekSquintRight: 0.2 };
