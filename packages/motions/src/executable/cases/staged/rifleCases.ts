import { attentionParts } from "../../../internal/social/attentionParts";
import { AutoMovieArchetypeProjectile, AutoMovieArchetypeStagePercussionRifle } from "@automovie/archetypes";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieBodySide, IAutoMovieFrameOffset, IAutoMovieInstantReference, IAutoMovieStagingGroup, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { after } from "../../../internal/statement/after";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { worldAt } from "../../../internal/test/staging/worldAt";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionShooting } from "../../../templates/archery/AutoMovieMotionShooting";
import { AutoMovieMotionFace } from "../../../templates/everyday/tasks/AutoMovieMotionFace";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { AXES } from "./AXES";
import { BEGIN } from "./BEGIN";
import { inclined } from "./inclined";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { bodySeen as seen } from "./bodySeen";
import { bodyWish } from "./bodyWish";
import { chargedShot } from "./chargedShot";
import { companyCase } from "./companyCase";
import { digitBends } from "./digitBends";
import { inHand } from "./inHand";
import { jointKept } from "./jointKept";
import { promised } from "./promised";
import { propAct } from "./propAct";
import { triggerPulled } from "./triggerPulled";
import { outOf } from "../../../internal/whole-body/outOf";

/**
 * A soldier makes a percussion rifle ready, brings it to the shoulder and fires it, and two of
 * them fire on words of command.
 *
 * All places, degrees and seconds are chosen, and so is the speed of the ball.
 *
 * The cock falls by stated values from the pull of the trigger on.
 */
export function rifleCases(): readonly IStagedCase[] {
  return [
    madeReady(), presented("rifle-present", "right"), presented("rifle-present-left", "left"), laidIn(),
    fired("rifle-fire", "heard"), fired("rifle-fire-round", "shown"), fired("rifle-misfire", "none"), volley(),
  ];
}

/** Who has which rifle, at which shoulder, and how far to the left of the middle. */
interface ISoldier {
  readonly person: string;
  readonly rifle: string;
  readonly side: AutoMovieBodySide;
  readonly x: number;
}
const ALONE: ISoldier = { person: "a", rifle: "rifle", side: "right", x: 0 };

/** Where the butt is before the shoulder, metres, and degrees by which the muzzle is raised. */
interface ICarriage {
  readonly up: number;
  readonly ahead: number;
  readonly rise: number;
}

/** The rifle comes before the chest with the muzzle up, and the thumb draws the cock back. */
function madeReady(): IStagedCase {
  return companyCase("rifle-make-ready", {
    seconds: 2.6, persons: [placed(ALONE)], things: () => [rifle(ALONE, 0)],
    does: () => [
      ...hasRifle(ALONE), jointKept("rifle", "trigger", 0), jointKept("rifle", "cock", 0, { until: at("cocks/contact") }), jointKept("rifle", "cock", COCKED, { from: at("cocks/value0") }),
      brought(ALONE, READY, "raises", BEGIN, 1.4),
      propAct.drives({
        id: "cocks", from: at("raises/shown"), join: { a: onPart("rifle", "hammer"), b: facing(onPart("a", "rightThumbPad")), hold: propAct.nearly(60) }, joint: ["rifle", "cock"], arrives: 0.3, values: [[COCKED, 0.35]], lasts: 0.1,
      }),
      ...pointed(ALONE, "raises/shown", READY.rise), seen.apart("rightThumbPad", onPart("rifle", "hammer"), "cocks/value0", { most: 0.015 }),
    ],
  });
}

/** The butt comes to one shoulder or the other, the head to the stock, and the rifle points at the mark. */
function presented(name: string, side: AutoMovieBodySide): IStagedCase {
  const soldier: ISoldier = { ...ALONE, side };
  return companyCase(name, {
    seconds: 2.6, persons: [placed(soldier)], things: () => [rifle(soldier, COCKED)],
    does: () => [
      ...hasRifle(soldier), jointKept("rifle", "trigger", 0), jointKept("rifle", "cock", COCKED), brought(soldier, AIM, "raises", BEGIN, 1.2), ...pointed(soldier, "raises/shown", 0),
      seen.apart(onPart("rifle", "butt"), `${side}UpperArm`, "raises/shown", { most: 0.14 }), seen.apart(onPart("rifle", "foreEnd"), `${otherOf(side)}Palm`, "raises/shown", { most: 0.05 }),
    ],
  });
}

/** A rifle with a deeper butt is laid into the shoulder itself, and its barrel is pointed from there. */
function laidIn(): IStagedCase {
  const { SIZES, BUILD } = AutoMovieArchetypeStagePercussionRifle;
  const pocket = shifted(onPart("a", "rightChest"), { z: 0.07 });
  return companyCase("rifle-present-butt", {
    seconds: 2.6, persons: [placed(ALONE)],
    things: () => [inHand.loose(AutoMovieArchetypeStagePercussionRifle.create({
      location: here(), id: "rifle", cap: true, sizes: { ...SIZES, width: 1.1 * SIZES.width, depth: 1.15 * SIZES.depth }, build: { butt: 1.2 * BUILD.butt, comb: 1.2 * BUILD.comb },
    }), [{ of: "cock", value: COCKED }])],
    does: () => [
      ...hasRifle(ALONE), jointKept("rifle", "trigger", 0), jointKept("rifle", "cock", COCKED),
      AutoMovieMotionFace.present({
        id: "raises", location: here(), from: BEGIN, shows: { type: "laid", touch: { a: pocket, b: onPart("rifle", "butt"), hold: propAct.nearly(35) } }, arrives: 0.8, helps: [supports(ALONE)],
        aims: [
          { frame: onPart("rifle", "mouth"), axis: AXES.up, toward: markOf(ALONE), within: 2, arrives: 0.8 }, ...attentionParts("a", markOf(ALONE)).map((look) => ({ ...look, arrives: 0.7 })),
        ],
        works: [], lasts: 1.2, returns: [], stance: UNSTATED,
      }),
      ...pointed(ALONE, "raises/shown", 0), seen.apart(onPart("rifle", "butt"), pocket, "raises/shown", { most: 0.005 }),
    ],
  });
}

/** What the shot is: a ball that is shown, one that is only felt, or none, when the cap fails. */
type Shot = "shown" | "heard" | "none";

/** The rifle is brought up and fires, or it does not, and the one who has expected the kick lets the muzzle dip. */
function fired(name: string, shot: Shot): IStagedCase {
  return companyCase(name, {
    seconds: 2.6, persons: [placed(ALONE)], things: () => [rifle(ALONE, COCKED), ...(shot === "shown" ? [ball("ball")] : [])],
    does: () => [...hasRifle(ALONE), brought(ALONE, AIM, "raises", BEGIN, at("fires/launch")), ...fires(ALONE, "fires", at("raises/shown"), shot, "ball"), ...pointed(ALONE, "fires/break", 0)],
  });
}

/** Two soldiers bring their rifles up on one word and fire on the next one. The cap of the first one fails. */
function volley(): IStagedCase {
  const [first, second]: readonly [ISoldier, ISoldier] = [{ ...ALONE, rifle: "rifleA", x: 0.5 }, { person: "b", rifle: "rifleB", side: "right", x: -0.5 }];
  const said = (word: string, seconds: number): IAutoMovieStagingStatement => ({ ...after(word, STAGE_START, seconds), location: here() });
  return companyCase("rifle-volley", {
    seconds: 4.4, persons: [placed(first), placed(second)], things: () => [rifle(first, COCKED), rifle(second, COCKED), ball("ballB")],
    does: () => [
      said("present", 0.6), said("fire", 2.4),
      ...[first, second].flatMap((soldier) => {
        const { person } = soldier;
        return [...hasRifle(soldier), brought(soldier, AIM, `${person} raises`, at("present"), at(`${person} fires/launch`)), ...fires(soldier, `${person} fires`, at("fire"), soldier === first ? "none" : "shown", "ballB")];
      }),
      ...pointed(first, "fire", 0), ...pointed(second, "fire", 0),
    ],
  });
}

/** Draw the trigger, let the cock fall, take the kick and come back on the mark. */
function fires(soldier: ISoldier, id: string, from: IAutoMovieInstantReference, shot: Shot, ballId: string): readonly IAutoMovieStagingStatement[] {
  const { person, rifle: thing, side } = soldier;
  const [launch, muzzle] = [at(`${id}/launch`), onPart(thing, "mouth")];
  const soon = `${person} soon`;
  const back = (arrives: number, rise: number = 0) => propAct.comes(onPart(thing, "grip"), carried(soldier, { ...AIM, rise }), arrives, propAct.within(2));
  return [
    jointKept(thing, "trigger", 0, { until: at(`${id}/way/pulls/contact`) }), jointKept(thing, "cock", COCKED, { until: at(`${id}/break`) }), jointKept(thing, "cock", 0, { from: launch }),
    AutoMovieMotionShooting.shoot({
      id, location: here(), from, keeps: [], trigger: triggerPulled({ thing, travel: TRIGGER, person, side }), breaks: 0.3, lock: LOCK, drives: [{ coordinate: { body: thing, of: "cock" }, value: 0 }],
      shots: shot === "shown" ? [{ grip: null, thing: onPart(ballId, "body"), leaves: null }] : [],
      // The rifle goes back into the shoulder, its muzzle rises, and the chest follows.
      kicks: shot === "none" ? [] : [{
        on: [{ type: "frame", frame: onPart(thing, "grip"), in: { type: "world" }, move: { x: 0, y: 0, z: -0.02 }, turn: { x: -3, y: 0, z: 0 } }, { type: "coordinate", coordinate: { body: person, of: "chest", axis: "flexion" }, factor: -2, delay: 0.03 }],
        rises: 0.05, holds: null, returns: 0.28,
      }],
      springs: [],
      recovers: shot === "none" ? [back(0.12, -4)] : [back(0.33)], stance: UNSTATED,
    }),
    AutoMovieMotionReach.bring({ ...back(shot === "none" ? 0.24 : 0.1), id: `${id} stays`, location: here(), from: at(`${id}/end`), stays: null, stance: UNSTATED }),
    { ...after(soon, launch, 0.05), location: here() },
    ...(shot === "none"
      ? [seen.moved(muzzle, `${id}/launch`, `${id}/end`, { most: -0.03 }, AXES.up)]
      : [seen.moved(onPart(thing, "butt"), `${id}/launch`, soon, { most: -0.001 }, AXES.ahead)]),
    ...(shot === "shown"
      ? [chargedShot({ shot: ballId, muzzle, radius: BALL.diameter / 2, speed: BALL.speed, leaves: launch }), seen.moved(onPart(ballId, "body"), `${id}/launch`, soon, { least: 12 }, AXES.ahead)]
      : []),
  ];
}

/** The hand of the firing side has the wrist of the stock from the begin on, and the other one closes for the fore-end. */
function hasRifle({ person, rifle: thing, side }: ISoldier): readonly IAutoMovieStagingGroup[] {
  const closes = (hand: AutoMovieBodySide, free: readonly string[]): IAutoMovieStagingGroup => {
    const [first, ...others] = digitBends(person, hand, "grippedWide").filter(({ coordinate: { of } }) => !free.some((digit) => of.includes(digit)));
    return AutoMovieMotionPosture.show({ id: `${person} ${hand} holds`, location: here(), from: STAGE_START, bends: [first!, ...others], arrives: 0.3, lasts: null });
  };
  return [
    inHand.holds(thing, barGrip.join(side, { person, on: shifted(onPart(thing, "grip"), undefined, turnedBy("x", -65 * outOf(side))), radius: 0.018, turn: side === "right" ? 0 : 180, hold: "firm" })),
    // The index is left to the trigger, and the thumb to the cock.
    closes(side, ["Index", "Thumb"]), closes(otherOf(side), []),
  ];
}

/** The other hand under the fore-end, the thumb toward the muzzle. */
function supports({ person, rifle: thing, side }: ISoldier): AutoMovieMotionFace.IPresent["helps"][number] {
  const hand: AutoMovieBodySide = otherOf(side);
  return { ...barGrip.join(hand, { person, on: onPart(thing, "foreEnd"), radius: 0.02, turn: hand === "left" ? 180 : 0 }), lead: 1 };
}

/** Bring the rifle where it is carried, the head and the eyes to the mark, and keep both for a time. */
function brought(soldier: ISoldier, carriage: ICarriage, id: string, from: IAutoMovieInstantReference, lasts: AutoMovieMotionWhen): IAutoMovieStagingGroup {
  return AutoMovieMotionFace.present({
    id, location: here(), from, shows: { type: "placed", end: onPart(soldier.rifle, "grip"), target: carried(soldier, carriage), hold: propAct.within(2) }, arrives: 0.8, helps: [supports(soldier)],
    aims: attentionParts(soldier.person, markOf(soldier)).map((look) => ({ ...look, arrives: 0.7 })), works: [], lasts, returns: [], stance: UNSTATED,
  });
}

/** Where the wrist of the stock is when the butt is before the shoulder, the barrel straight ahead in the world and raised. */
function carried({ side, x }: ISoldier, { up, ahead, rise }: ICarriage): IAutoMovieFrameOffset {
  const [level, risen] = [AutoMovieGeometryMath.cos((rise * Math.PI) / 180), AutoMovieGeometryMath.sin((rise * Math.PI) / 180)];
  const position: IAutoMovieVector3 = {
    x: x + SHOULDER.x * outOf(side), y: SHOULDER.y + up + WRIST.y * level + WRIST.z * risen, z: ahead - WRIST.y * risen + WRIST.z * level,
  };
  // The site looks back along the stock, and its `+Z` to the right.
  return shifted({ type: "world" }, position, bodyWish.turnTo(inclined(AXES.back, AXES.down, rise), AXES.right));
}

/** The barrel is raised by some degrees and points neither to the left nor to the right. */
function pointed({ rifle: thing }: ISoldier, when: string, rise: number): readonly IAutoMovieStagingStatement[] {
  const angle = (id: string, axisA: IAutoMovieVector3, degrees: number) =>
    promised(`${thing} ${id}`, here(), at(when), { type: "angle", a: { type: "world" }, axisA, b: onPart(thing, "mouth"), axisB: AXES.up }, { least: degrees - 5, most: degrees + 5 });
  return [angle("is raised", AXES.up, 90 - rise), angle("is straight", AXES.left, 90)];
}

/** The shoulder of the hand under the fore-end is ahead. */
function placed({ person, side, x }: ISoldier): companyCase.IPerson {
  return { id: person, at: { x, y: 0, z: 0 }, facing: BLADE * outOf(side) };
}

function markOf({ side, x }: ISoldier): IAutoMovieFrameOffset {
  return worldAt({ x: x + SHOULDER.x * outOf(side), y: SHOULDER.y + AIM.up, z: 25 });
}

function rifle({ rifle: id }: ISoldier, cock: number): IPlacedModel {
  return inHand.loose(AutoMovieArchetypeStagePercussionRifle.create({ location: here(), id, cap: true }), [{ of: "cock", value: cock }]);
}
function ball(id: string): IPlacedModel {
  return inHand.loose(AutoMovieArchetypeProjectile.create({ kind: "ball", location: here(), id, diameter: BALL.diameter, mass: BALL.mass }, 1));
}

/** Metres from the middle of the body to the butt and from the ground to the shoulder, and degrees by which the body is turned from the mark. */
const SHOULDER = { x: 0.15, y: 1.45 } as const;
const BLADE: number = 25;

/** The wrist of the stock, metres from the middle of the butt plate on the line of the barrel. */
const WRIST = { y: -0.03, z: 0.315 } as const;

const AIM: ICarriage = { up: 0.06, ahead: 0.04, rise: 0 };
const READY: ICarriage = { up: -0.2, ahead: 0.09, rise: 25 };

/** Degrees of the drawn cock, metres of the trigger, and seconds from its break to the shot. */
const COCKED: number = AutoMovieArchetypeStagePercussionRifle.LOCK.cock;
const TRIGGER: number = 0.006;
const LOCK: number = 0.02;

/** A round ball of lead of 11340 kg a cubic metre, as wide as the bore, and its metres a second. */
const BALL = { diameter: 0.0114, mass: (11340 * Math.PI * 0.0114 * 0.0114 * 0.0114) / 6, speed: 290 } as const;
