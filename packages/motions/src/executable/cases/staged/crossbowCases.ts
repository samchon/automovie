import { AutoMovieMotionAttention } from "../../../templates/interaction/social/AutoMovieMotionAttention";
import { AutoMovieArchetypePlyoBox, AutoMovieArchetypeProjectile, AutoMovieArchetypeStageStockBowProp } from "@automovie/archetypes";
import type { AutoMovieBodySide, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingStatement, IAutoMovieStagingValue, IAutoMovieVector3 } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { after } from "../../../internal/statement/after";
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
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import { AutoMovieMotionShooting } from "../../../templates/archery/AutoMovieMotionShooting";
import { AutoMovieMotionFace } from "../../../templates/everyday/tasks/AutoMovieMotionFace";
import { AutoMovieMotionHandling } from "../../../templates/interaction/handling/AutoMovieMotionHandling";
import { AXES } from "./AXES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { archeryTarget } from "./archeryTarget";
import { barGrip } from "./barGrip";
import { bodySeen as seen } from "./bodySeen";
import { bodyWish } from "./bodyWish";
import { companyCase } from "./companyCase";
import { goesHome } from "./goesHome";
import { gripOf } from "./gripOf";
import { inHand } from "./inHand";
import { jointKept } from "./jointKept";
import { limbs } from "./limbs";
import { metBy } from "./metBy";
import { promised } from "./promised";
import { propAct } from "./propAct";
import { standsUntil } from "./standsUntil";
import { stepsTo } from "./stepsTo";
import { triggerPulled } from "./triggerPulled";
import { upright } from "./upright";

/**
 * A crossbow is spanned with a foot in its stirrup or with a crank, gets a bolt, is brought to the
 * shoulder and shoots at a mark.
 *
 * All places, degrees and seconds are chosen, and so is the speed of the bolt.
 *
 * The string stays back until the case lets it go at the pull of the trigger, and it goes home at a
 * stated speed.
 */
export function crossbowCases(): readonly IStagedCase[] {
  return [aimed(), shot(), spannedByHand("crossbow-span-stirrup", false), spannedByHand("crossbow-span-stirrup-both", true), cranked(), loaded()];
}

/** The butt comes to the shoulder, the second hand to the fore-end, and the crossbow and the eyes look at the mark. */
function aimed(): IStagedCase {
  return companyCase("crossbow-aim", {
    seconds: 3.2, things: () => [crossbow("stirrup", [SPANNED]), bolt()],
    does: () => [...bears(), jointKept("crossbow", "string", DRAWN), jointKept("crossbow", "trigger", 0), lies(null), aims(1.4), ...onMark("aims/shown")],
  });
}

/** The trigger is drawn, the string takes the bolt along, and the crossbow stays at the shoulder. */
function shot(): IStagedCase {
  const left: IAutoMovieInstantReference = at("looses/launch");
  return companyCase("crossbow-shoot", {
    seconds: 3.4, things: () => [crossbow("stirrup", [SPANNED]), bolt(), archeryTarget({ x: SHOULDER.x, face: FAR })],
    does: () => [
      ...bears(), jointKept("crossbow", "string", DRAWN, { until: at("looses/break") }), jointKept("crossbow", "string", 0, { from: left }),
      jointKept("crossbow", "trigger", 0, { until: at("looses/way/pulls/contact") }), lies(left), aims(left), ...onMark("looses/break"),
      AutoMovieMotionShooting.shoot({
        id: "looses", location: here(), from: at("aims/shown"), keeps: [], trigger: triggerPulled({ thing: "crossbow", travel: TRIGGER, meets: 0.25 }), breaks: 0.45, lock: (2 * DRAWN) / SPEED,
        drives: [{ coordinate: { body: "crossbow", of: "string" }, value: 0 }],
        shots: [{ grip: null, thing: onPart("bolt", "nock"), leaves: { type: "speed", in: { type: "world" }, velocity: { linear: { x: 0, y: 0, z: SPEED } }, speedTolerance: 2 } }],
        kicks: [], springs: [], recovers: [propAct.comes(BUTT, atShoulder(), 0.4, propAct.within(4))], stance: UNSTATED,
      }),
      metBy(["bolt"], ["target"], { type: "stick" }), { ...after("soon", left, 0.1), location: here() },
      seen.moved(onPart("bolt", "nock"), "looses/launch", "soon", { least: 4 }, AXES.ahead), seen.apart(FORE_END, "leftPalm", "looses/end", { most: 0.06 }),
    ],
  });
}

/** The crossbow stands on its bow, a foot holds it down, and one or both hands draw the string up to the nut. */
function spannedByHand(name: string, both: boolean): IStagedCase {
  const hooks = (side: AutoMovieBodySide): IAutoMovieMotionJoin => gripOf({
    side, on: NOCK, at: { x: 0, y: 0, z: both ? (side === "right" ? -HOOK : HOOK) : 0 }, out: { x: 1, y: 0, z: 0 }, fingers: { x: 0, y: 1, z: 0 }, before: { y: 0.02, z: 0.07 }, hold: propAct.within(35),
  });
  const wayIn = { steps: [{ side: "left", to: onPart("crossbow", "stirrup"), lift: 0.12, leans: 0.35 }], seconds: 0.9 } as const;
  const spanned = "spans/value0";
  return companyCase(name, {
    seconds: 5.2, persons: [{ id: "a", moves: true }], things: () => [crossbow("stirrup", [{ of: "string", value: 0 }])],
    does: () => [
      // It stands upright with its top away from the person.
      inHand.holds("crossbow", { a: BUTT, b: bodyWish.aimed("a", { x: 0.1, y: 1.04, z: 0.39 }, AXES.up, AXES.right) }), jointKept("crossbow", "trigger", 0),
      standsUntil("a", BEGIN), stepsTo({ id: "steps", from: BEGIN, ...wayIn }),
      jointKept("crossbow", "string", 0, { until: at("spans/contact") }), jointKept("crossbow", "string", DRAWN, { from: at(spanned) }),
      propAct.shapes("right hooks", BEGIN, "right", FINGERS.claw, 0.5, at("spans/end")),
      propAct.drives({ id: "spans", from: at("steps/land1"), join: propAct.worked(hooks("right")), joint: ["crossbow", "string"], arrives: 0.9, values: [[DRAWN, 0.9]], lasts: 0.3 }), propAct.home(at("spans/end")),
      ...(both
        ? [propAct.shapes("left hooks", BEGIN, "left", FINGERS.claw, 0.5, at("spans/end")), ...propAct.steadies("left spans", "left", at("steps/land1"), propAct.worked(hooks("left")), 0.9, "spans/end")]
        : propAct.steadies("left steadies", "left", at("steps/land1"), propAct.worked(gripOf({ side: "left", on: BUTT, before: { y: 0, z: 0.02 }, hold: propAct.nearly(25) })), 0.7, "spans/end")),
      seen.apart("leftSole", onPart("crossbow", "stirrup"), ["steps/land1", spanned], { most: 0.02 }), seen.apart("rightPalm", NOCK, spanned, { most: 0.13 }),
      ...(both ? [seen.apart("leftPalm", NOCK, spanned, { most: 0.13 })] : []), seen.past("head", "hips", AXES.ahead, "spans/contact", { least: limbs.leg(0.162) }),
    ],
  });
}

/** The last turn of the crank draws the string onto the nut. */
function cranked(): IStagedCase {
  const string = { type: "coordinate", coordinate: { body: "crossbow", of: "string" } } as const;
  return companyCase("crossbow-span-cranequin", {
    seconds: 3.2, things: () => [crossbow("cranequin", [{ of: "crank", value: TURNS - 360 }, { of: "string", value: (DRAWN * (TURNS - 360)) / TURNS }]), ...trestle()],
    does: () => [
      liesReady(), jointKept("crossbow", "trigger", 0), jointKept("crossbow", "crank", TURNS - 360, { until: at("winds/contact") }), jointKept("crossbow", "crank", TURNS, { from: at("winds/value0") }),
      ...propAct.steadies("left steadies", "left", BEGIN, barGrip.join("left", { on: GRIP, radius: 0.019, turn: 180 }), 0.5, "winds/end"),
      propAct.drives({ id: "winds", from: BEGIN, join: barGrip.join("right", { on: upright(onPart("crossbow", "crank#contact")), radius: 0.012 }), joint: ["crossbow", "crank"], arrives: 0.6, values: [[TURNS, 0.7]], lasts: 0.2 }),
      propAct.shapes("right holds", STAGE_START, "right", FINGERS.gripped, 0.5, at("winds/end")), propAct.home(at("winds/end")),
      promised("the crank has not drawn the string yet", here(), at("winds/contact"), string, { most: DRAWN - 0.004 }), promised("the crank has drawn the string", here(), at("winds/value0"), string, { least: DRAWN - 0.001 }),
    ],
  });
}

/** A bolt comes from the front onto the groove, its nock to the string, and stays there. */
function loaded(): IStagedCase {
  const nock = onPart("bolt", "nock");
  const { a, b } = gripOf({ on: nock, at: { x: 0, y: -0.03, z: 0 }, out: { x: -1, y: 0, z: 0 }, fingers: { x: 0, y: -1, z: 0 } });
  return companyCase("crossbow-load-bolt", {
    seconds: 2.6, things: () => [crossbow("stirrup", [SPANNED]), bolt(), ...trestle()],
    does: () => [
      liesReady(), jointKept("crossbow", "string", DRAWN), jointKept("crossbow", "trigger", 0), inHand.holds("bolt", { a: b, b: a }, at("loads/leaves")),
      propAct.shapes("right holds", STAGE_START, "right", FINGERS.pinched, 0.2, at("loads/contact")), propAct.shapes("right opens", at("loads/contact"), "right", FINGERS.eased, at("loads/leaves"), null),
      AutoMovieMotionHandling.putDown({
        id: "loads", location: here(), from: BEGIN, grip: null, place: { a: NOCK, b: nock, clear: 0.04 }, arrives: 0.9, releases: 0.15, opens: null, returns: goesHome(), stays: null, stance: UNSTATED,
      }),
      seen.apart(nock, NOCK, "loads/end", { most: 0.003 }), seen.past(onPart("bolt", "tip"), nock, AXES.ahead, "loads/end", { least: 0.2 }), seen.apart(nock, "rightPalm", "loads/end", { least: limbs.metre(0.3) }),
    ],
  });
}

/** The right hand has the stock at the trigger from the begin on. The left one is under the fore-end once the crossbow is at the shoulder. */
function bears(): readonly IAutoMovieStagingStatement[] {
  return [
    inHand.holds("crossbow", barGrip.join("right", { on: shifted(GRIP, undefined, turnedBy("x", 180)), radius: 0.019, hold: "firm" })),
    propAct.shapes("right holds", STAGE_START, "right", triggerPulled.HAND, 0.2, null), propAct.shapes("left holds", STAGE_START, "left", FINGERS.gripped, 0.9, null),
  ];
}

/** Bring the butt to the shoulder and the eyes to the mark, and keep both there. */
function aims(lasts: AutoMovieMotionWhen): IAutoMovieStagingStatement {
  return AutoMovieMotionFace.present({
    id: "aims", location: here(), from: BEGIN, shows: { type: "placed", end: BUTT, target: atShoulder(), hold: propAct.within(3) }, arrives: 0.9,
    helps: [{ ...barGrip.join("left", { on: shifted(FORE_END, undefined, turnedBy("x", -90)), radius: 0.0413, turn: 180 }), lead: 1 }],
    aims: AutoMovieMotionAttention.parts("a", MARK).map((look) => ({ ...look, arrives: 0.6 })), works: [], lasts, returns: [], stance: UNSTATED,
  });
}

/** The shaft of the bolt points at the mark, and the second hand bears the fore-end. */
function onMark(when: string): readonly IAutoMovieStagingStatement[] {
  return [
    promised("the bolt points at the mark", here(), at(when), { type: "angle", a: { type: "world" }, axisA: AXES.back, b: onPart("bolt", "nock"), axisB: { x: 0, y: 1, z: 0 } }, { most: 4 }),
    seen.apart(FORE_END, "leftPalm", when, { most: 0.06 }),
  ];
}

/** The string has the bolt until a moment, with `null` to the end. */
function lies(until: IAutoMovieInstantReference | null): IAutoMovieStagingStatement {
  return inHand.holds("bolt", { a: onPart("bolt", "nock"), b: facing(NOCK) }, until);
}

/** Before the right shoulder, the crossbow level and its top up. */
function atShoulder(): IAutoMovieFrameReference {
  return bodyWish.aimed("a", SHOULDER, AXES.back, AXES.right);
}

/** Two narrow boxes that bear the stock beside the person, and the crossbow on them. */
function trestle(): readonly IPlacedModel[] {
  return [0.12, 0.72].map((z, index) => placeModel({
    declaration: AutoMovieArchetypePlyoBox.create({ location: here(), id: `rest${index}`, height: 0.88, width: 0.16, depth: 0.06, mass: 4 }), at: { x: RESTS.x, y: 0, z: RESTS.z + z }, fixed: true,
  }));
}
function liesReady(): IAutoMovieStagingStatement {
  return inHand.holds("crossbow", { a: BUTT, b: bodyWish.aimed("a", { ...RESTS, by: "scene" }, AXES.back, AXES.right) });
}

function crossbow(spanning: "cranequin" | "stirrup", values: readonly IAutoMovieStagingValue[]): IPlacedModel {
  return inHand.loose(AutoMovieArchetypeStageStockBowProp.create({ location: here(), id: "crossbow", spanning, triggerTravel: TRIGGER }, 1), values);
}
function bolt(): IPlacedModel {
  return inHand.loose(AutoMovieArchetypeProjectile.create({ location: here(), id: "bolt", kind: "bolt", model: "nmm11461", headWidth: 0.018, mass: 0.065, pinch: 0.03 }, 1));
}

const BEGIN = at(STAGE_START.id, 0.3);

const BUTT = onPart("crossbow", "butt");
const GRIP = onPart("crossbow", "grip");
const FORE_END = onPart("crossbow", "foreEnd");
const NOCK = onPart("crossbow", "nock");

/** Metres by which the string is drawn to the nut, and the degrees of the crank for it, as the declaration states them. */
const DRAWN: number = 0.1397;
const TURNS: number = 30 * 360;
const SPANNED: IAutoMovieStagingValue = { of: "string", value: DRAWN };
const TRIGGER: number = 0.012;

/** Metres from the nock to a hand that hooks the string beside it. */
const HOOK: number = 0.055;

/** Where the butt is at the shoulder, and where it lies on the rests. */
const SHOULDER: IAutoMovieVector3 = { x: -0.14, y: 1.45, z: 0.08 };
const RESTS: IAutoMovieVector3 = { x: -0.35, y: 0.921, z: 0 };

/** Metres to the mark, and metres a second of the bolt. */
const FAR: number = 10;
const SPEED: number = 45;
const MARK = worldAt({ x: SHOULDER.x, y: SHOULDER.y, z: FAR });
