import { AutoMovieMotionAttention } from "../../../templates/interaction/social/AutoMovieMotionAttention";
import { AutoMovieArchetypeHandgun, AutoMovieArchetypeLongGun, AutoMovieArchetypeMagazine, AutoMovieArchetypeStageBallProp, AutoMovieArchetypeStageCartridgeProp, AutoMovieArchetypeStageHolster } from "@automovie/archetypes";
import type { AutoMovieBodySide, IAutoMovieFrameOffset, IAutoMovieInstantReference, IAutoMovieStagingCouplingMember, IAutoMovieStagingGroup, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

import { outOf } from "../../../internal/whole-body/outOf";
import { OPEN } from "../../../internal/statement/OPEN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { after } from "../../../internal/statement/after";
import { at } from "../../../internal/statement/at";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { onPart } from "../../../internal/statement/onPart";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { workBench } from "./workBench";
import { worldAt } from "../../../internal/test/staging/worldAt";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionShooting } from "../../../templates/archery/AutoMovieMotionShooting";
import { AutoMovieMotionFace } from "../../../templates/everyday/tasks/AutoMovieMotionFace";
import { AutoMovieMotionHandling } from "../../../templates/interaction/handling/AutoMovieMotionHandling";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { AXES } from "./AXES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { GROUND } from "./GROUND";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { bodySeen as seen } from "./bodySeen";
import { bodyWish } from "./bodyWish";
import { chargedShot } from "./chargedShot";
import { companyCase } from "./companyCase";
import { flies } from "./flies";
import { goesHome } from "./goesHome";
import { graspOf } from "./graspOf";
import { gripOf } from "./gripOf";
import { inHand } from "./inHand";
import { jointKept } from "./jointKept";
import { limbs } from "./limbs";
import { promised } from "./promised";
import { propAct } from "./propAct";
import { triggerPulled } from "./triggerPulled";

/**
 * A pistol is drawn out of a holster, brought up in both hands, fired and holstered again, and
 * somebody gives up with the hands on the head or in the air.
 *
 * All places, degrees and seconds are chosen, and so are the way of the slide and the speed of
 * the bullet.
 *
 * From the pull of the trigger on, the slide goes back and home. It draws the spent case out of
 * the barrel, which flies out to the right, and takes the next cartridge from the magazine into
 * it. A rifle that nobody holds does the same by its bolt. Where a cartridge is follows from the
 * slide or the bolt, and only a case that has left them flies by itself. A hand takes one out of
 * a magazine that stands on a bench, and the next one comes up behind it.
 */
export function firearmCases(): readonly IStagedCase[] {
  return [
    drawn(), holstered(), presented("aim", AIM), presented("highReady", HIGH), presented("lowReady", LOW), fired("firearm-fire", false), fired("firearm-fire-round", true), boltWorked(), unloaded(),
    givesUp("firearm-surrender", { x: 0.09, y: 1.76, z: -0.02 }, { x: -0.6, y: -0.8, z: 0 }, { x: -0.8, y: 0.6, z: 0 }, [seen.apart("leftPalm", "crown", "gives up/brought", { most: limbs.arm(0.275) }), seen.apart("rightPalm", "crown", "gives up/brought", { most: limbs.arm(0.275) })]),
    givesUp("firearm-surrender-hands-up", { x: 0.36, y: 1.75, z: 0.18 }, AXES.ahead, AXES.up, [seen.past("leftPalm", "mouth", AXES.up, "gives up/brought", { least: limbs.arm(0.069) }), seen.past("rightPalm", "mouth", AXES.up, "gives up/brought", { least: limbs.arm(0.069) })]),
  ];
}

/** The hand takes the grip, draws the pistol straight up out of the holster and turns it to the front. */
function drawn(): IStagedCase {
  return companyCase("firearm-draw", {
    seconds: 2.6, things: () => [pistol(), holster()],
    does: () => [
      ...wears(), inHand.holds("gun", { a: TAIL, b: seat() }, at("takes/end")), jointKept("gun", "slide", 0), jointKept("gun", "trigger", 0),
      AutoMovieMotionHandling.takeFromCarrier({
        id: "takes", location: here(), from: BEGIN, grip: propAct.worked(held("right")), arrives: 0.45, loads: 0.12, holds: null,
        closes: graspOf({ on: "gun", digits: ["Thumb", "Middle", "Ring", "Little"], open: "cupped" }), stance: UNSTATED,
      }),
      // The index lies along the frame, off the trigger.
      propAct.shapes("right index", BEGIN, "right", { Index: FINGERS.one.Index }, 0.3, null),
      AutoMovieMotionHandling.drawFromCarrier({
        id: "draws", location: here(), from: at("takes/end"), guide: { a: TAIL, b: seat(), hold: { y: OPEN } },
        free: propAct.comes(MUZZLE, shifted(MOUTH, { y: 0.03 }), 0.3), carry: propAct.comes(SIGHT, sighted({ x: -0.06, y: 1.2, z: 0.36 }, 0), 0.45, propAct.within(8)),
      }),
      seen.past(MUZZLE, MOUTH, AXES.up, "draws/drawn", { least: 0.02 }), ...along("draws/end", 0),
    ],
  });
}

/** The pistol comes over the mouth of the holster, goes straight down into it, and the hand lets go. */
function holstered(): IStagedCase {
  return companyCase("firearm-holster", {
    seconds: 3, things: () => [pistol(), holster()],
    does: () => [
      ...wears(), ...inRightHand(at("puts/leaves")), jointKept("gun", "slide", 0), jointKept("gun", "trigger", 0),
      AutoMovieMotionHandling.putDownAperture({
        id: "puts", location: here(), from: BEGIN, grip: null, through: [propAct.comes(TAIL, shifted(seat(), { y: 0.2 }), 0.8, propAct.within(10))],
        place: { a: seat(), b: TAIL_IN, clear: DEEP + 0.02 }, arrives: 0.45, releases: 0.2, opens: null, returns: goesHome(), stays: null, stance: UNSTATED,
      }),
      seen.past(MOUTH, MUZZLE, AXES.up, "puts/end", { least: DEEP - 0.01 }), seen.apart("rightPalm", GRIP, "puts/end", { least: limbs.metre(0.15) }),
    ],
  });
}

/** Where the rear sight is, metres from the ground and ahead of the shoulders, and degrees by which the muzzle is raised. */
interface ICarriage {
  readonly at: IAutoMovieVector3;
  readonly rise: number;
}

/** Both hands bring the pistol up, keep it there while the eyes are on the mark, and it stays so. */
function presented(name: string, carriage: ICarriage): IStagedCase {
  return companyCase(`firearm-present-${name}`, {
    seconds: 2.2, things: () => [pistol()],
    does: () => [
      ...inRightHand(null), jointKept("gun", "slide", 0), jointKept("gun", "trigger", 0), propAct.shapes("right index", STAGE_START, "right", { Index: FINGERS.one.Index }, 0.2, null),
      brought(carriage, 0.9), ...along("raises/shown", carriage.rise), seen.apart("leftPalm", GRIP, "raises/shown", { most: 0.1 }),
    ],
  });
}

/** The shot breaks. The muzzle is thrown up, the slide cycles, and the sights come back. */
function fired(name: string, shown: boolean): IStagedCase {
  const launch: IAutoMovieInstantReference = at("fires/launch");
  return companyCase(name, {
    seconds: 2.4, things: () => [pistol(), cartridge("spent"), cartridge("next"), ...(shown ? [round()] : [])],
    does: () => [
      ...inRightHand(null), jointKept("gun", "slide", 0, { until: launch }), jointKept("gun", "trigger", 0, { until: at("fires/way/pulls/contact") }), brought(AIM, launch),
      AutoMovieMotionShooting.shoot({
        id: "fires", location: here(), from: at("raises/shown"), keeps: [], trigger: triggerPulled({ thing: "gun", travel: TRIGGER }), breaks: 0.3, lock: LOCK, drives: [],
        shots: shown ? [{ grip: null, thing: onPart("round", "body"), leaves: null }] : [],
        // The pistol goes back, and its muzzle goes up.
        kicks: [{ on: [{ type: "frame", frame: SIGHT, in: { type: "world" }, move: { x: 0, y: 0.01, z: -0.02 }, turn: { x: -8, y: 0, z: 0 } }], rises: 0.05, holds: null, returns: 0.25 }],
        springs: [], recovers: [propAct.comes(SIGHT, sighted(AIM.at, AIM.rise), 0.32, propAct.within(2))], stance: UNSTATED,
      }),
      ...(shown ? [chargedShot({ shot: "round", muzzle: MUZZLE, radius: BULLET.diameter / 2, speed: BULLET.speed, leaves: launch })] : []),
      AutoMovieMotionPosture.play({
        id: "slide cycles", location: here(), from: launch, body: "gun", pace: { type: "keyed" },
        keys: [{ when: 0, values: [{ of: "slide", value: 0 }] }, { when: 0.03, values: [{ of: "slide", value: AutoMovieArchetypeHandgun.BUILD.slide.rack }] }, { when: 0.02, values: [{ of: "slide", value: 0 }] }],
      }),
      ...cycles(),
      propAct.keeps("stays", at("fires/end"), propAct.comes(SIGHT, sighted(AIM.at, AIM.rise), 0.1, propAct.within(2))), { ...after("soon", launch, 0.05), location: here() },
      ...along("fires/break", 0), seen.moved(onPart("gun", "frontSight"), "fires/launch", "soon", { least: 0.002 }, AXES.up), seen.apart(SIGHT, sighted(AIM.at, AIM.rise), "fires/end", { most: 0.02 }),
      ...(shown ? [seen.moved(onPart("round", "body"), "fires/launch", "soon", { least: 15 }, AXES.ahead)] : []),
    ],
  });
}

/** The slide draws the case back, which is thrown out there, and leaves the next cartridge in the barrel when it is home. */
function cycles(): readonly IAutoMovieStagingStatement[] {
  const { slide, bore } = AutoMovieArchetypeHandgun.BUILD;
  const [opens, shuts] = [at("slide cycles/key1"), at("slide cycles/key2")];
  const by: IAutoMovieStagingCouplingMember = { type: "coordinate", coordinate: { body: "gun", of: "slide" } };
  // The topmost cartridge touches the underside of the slide.
  const under: number = slide.height - bore + CASE.diameter / 2;
  // The breech is as far ahead of the rear sight and as far below it as the build says.
  const [x, y, z] = [AIM.at.x, AIM.at.y - bore, AIM.at.z + slide.face - slide.sight];
  return [
    drawnOut("gun", CASE.length, by, slide.rack, at("fires/launch"), opens),
    flies({ id: "case flies", thing: onPart("spent"), in: { type: "world" }, from: opens, places: [[x - 0.25, y + 0.12, z - 0.08, 0.15], [x - 0.8, y - 0.35, z - 0.25, 0.5], [x - 1.2, CASE.diameter / 2, z - 0.35, 0.75]] }),
    // It lies along the barrel in the top of the magazine, its head at the open slide. Its nose
    // goes up the ramp, and it is in line with the barrel before its nose enters.
    AutoMovieMotionHandling.feed({
      id: "next is fed", location: here(), from: STAGE_START, thing: onPart("next"), rest: shifted(CHAMBER, { y: slide.rack, z: -under }), into: CHAMBER, by,
      way: [{ at: 0, place: { y: 0 } }, { at: CASE.length, place: { z: 0, turnX: 0 } }, { at: 0.03, place: { z: -0.01, turnX: -25 } }, { at: slide.rack, place: { y: slide.rack, z: -under, turnX: 0 } }],
      takes: opens, arrives: shuts, lasts: null,
    }),
    seen.apart(onPart("spent"), onPart("gun", "ejection"), "soon", { least: 0.03 }), seen.apart(onPart("next"), CHAMBER, "fires/end", { most: 0.002 }),
  ];
}

/** The bolt draws a spent case back out of the barrel of a gun, up to where it is thrown out. */
function drawnOut(gun: string, length: number, by: IAutoMovieStagingCouplingMember, stroke: number, takes: AutoMovieMotionWhen, arrives: AutoMovieMotionWhen): IAutoMovieStagingGroup {
  const chamber: IAutoMovieFrameOffset = chamberOf(gun, length);
  return AutoMovieMotionHandling.feed({
    id: "case is drawn", location: here(), from: STAGE_START, thing: onPart("spent"), rest: chamber, into: shifted(chamber, { y: stroke }), by,
    way: [{ at: 0, place: { y: -stroke } }, { at: stroke, place: { y: 0 } }], takes, arrives, lasts: 0,
  });
}

/** Where a cartridge of a length lies in the barrel of a gun, its head to the back and flush with the barrel's end. */
function chamberOf(gun: string, length: number): IAutoMovieFrameOffset {
  return shifted(onPart(gun, "chamber"), { y: -length });
}

/**
 * The bolt of a rifle on a stand is lifted, drawn back and pushed home. It draws the spent case
 * out and takes the upper cartridge along, and the lower one rises into its place.
 */
function boltWorked(): IStagedCase {
  const { length, diameter, stroke, upper, lower } = RIFLE;
  return {
    name: "firearm-bolt-feeds",
    stage: () => {
      const rifle: IPlacedModel = placeModel({
        declaration: AutoMovieArchetypeLongGun.create({ location: here(), id: "rifle", kind: "rifle", model: "kar98k", lengthOfPull: 0.33, sightHeight: 0.02, lock: { bolt: { stroke } } }, 1),
        at: { x: 0, y: RIFLE.height, z: 0 }, fixed: true,
      });
      const rounds: readonly IPlacedModel[] = [cartridge("spent", { ...RIFLE.round, length: RIFLE.spent }), cartridge("first", RIFLE.round), cartridge("second", RIFLE.round)];
      const by: IAutoMovieStagingCouplingMember = { type: "coordinate", coordinate: { body: "rifle", of: "boltSlide" } };
      const [chamber, first, last] = [chamberOf("rifle", length), at("bolt works/key4"), at("bolt works/key5")];
      const well = (depth: number): IAutoMovieFrameOffset => shifted(chamber, { y: stroke, z: -depth });
      const key = (when: number, bolt: number, slide: number) => ({ when, values: [{ of: "bolt", value: bolt }, { of: "boltSlide", value: slide }] as const });
      return {
        seconds: 2.2, bodies: [GROUND, rifle.body, ...rounds.map(({ body }) => body)], declarations: [rifle.declaration, ...rounds.map(({ declaration }) => declaration)],
        statements: [
          AutoMovieMotionPosture.play({
            id: "bolt works", location: here(), from: STAGE_START, body: "rifle", pace: { type: "keyed" },
            keys: [key(0, 0, 0), key(0.3, 0, 0), key(0.25, 70, 0), key(0.3, 70, stroke), key(0.1, 70, stroke), key(0.4, 70, 0), key(0.25, 0, 0)],
          }),
          jointKept("rifle", "bolt", 0, { from: at("bolt works/end") }), jointKept("rifle", "boltSlide", 0, { from: at("bolt works/end") }), jointKept("rifle", "trigger", 0),
          drawnOut("rifle", RIFLE.spent, by, stroke, at("bolt works/key2"), at("bolt works/key3")),
          flies({ id: "case flies", thing: onPart("spent"), in: onPart("rifle", "chamber"), from: at("bolt works/key3"), places: [[-0.1, stroke, 0.1, 0.12], [-0.35, stroke + 0.05, -0.15, 0.35], [-0.6, stroke + 0.1, diameter / 2 - RIFLE.height, 0.6]] }),
          AutoMovieMotionHandling.feed({
            id: "first is fed", location: here(), from: STAGE_START, thing: onPart("first"), rest: well(upper), into: chamber, by,
            way: [{ at: 0, place: { y: 0 } }, { at: length, place: { z: 0, turnX: 0 } }, { at: 0.08, place: { z: -0.002, turnX: -10 } }, { at: stroke, place: { y: stroke, z: -upper, turnX: 0 } }],
            takes: first, arrives: last, lasts: null,
          }),
          // The spring of the magazine presses it up behind the one that leaves.
          AutoMovieMotionHandling.feed({
            id: "second rises", location: here(), from: STAGE_START, thing: onPart("second"), rest: well(lower), into: well(upper), by,
            way: [{ at: 0.03, place: { z: 0 } }, { at: length, place: { z: upper - lower } }], takes: first, arrives: last, lasts: null,
          }),
          seen.moved(onPart("spent"), "bolt works/key2", "bolt works/key3", { least: stroke - 0.005 }, AXES.back),
          seen.apart(onPart("spent"), onPart("rifle", "chamber"), "bolt works/end", { least: 0.3 }),
          seen.moved(onPart("first"), "bolt works/key1", "bolt works/key4", { most: 0.002 }), seen.apart(onPart("first"), chamber, "bolt works/end", { most: 0.002 }),
          seen.moved(onPart("second"), "bolt works/key4", "bolt works/end", { least: lower - upper - 0.002 }, AXES.up),
        ],
      };
    },
  };
}

/**
 * The right hand draws the upper round straight ahead out of a magazine that the left one steadies.
 * The follower then presses the lower one up under the lips.
 */
function unloaded(): IStagedCase {
  const { round, ...sizes } = MAGAZINE;
  const { length, width, wall, followerDrop } = sizes;
  /** Metres by which so many rounds press the follower down until the topmost one touches the lips. */
  const pressed = (count: number): number => count * round.diameter - followerDrop;
  /** Where a round lies on so many others: its head at the back and its front end, the origin, ahead. */
  const lies = (on: number): IAutoMovieFrameOffset => shifted(onPart("magazine", "column"), { y: (on + 0.5) * round.diameter, z: round.length }, turnedBy("x", -90));
  const follower = (when: AutoMovieMotionWhen, count: number) => ({ when, values: [{ of: "follower", value: pressed(count) }] as const });
  return companyCase("firearm-magazine-unload", {
    seconds: 2.8, tables: [workBench()],
    things: () => [
      placeModel({ declaration: AutoMovieArchetypeMagazine.create({ location: here(), id: "magazine", kind: "pistol", model: "specimen", ...sizes }, 1), at: workBench.place(0, 0.42), fixed: true }),
      cartridge("upper", round), cartridge("lower", round),
    ],
    does: () => [
      ...propAct.steadies("steadies", "left", BEGIN, propAct.worked(gripOf({ side: "left", on: onPart("magazine"), at: { x: width / 2, y: length / 2, z: 0 }, out: AXES.left, fingers: AXES.ahead, before: {}, hold: propAct.nearly(25) })), 0.6, null),
      inHand.holds("upper", { a: onPart("upper"), b: lies(1) }, at("takes/end")), inHand.holds("lower", { a: onPart("lower"), b: lies(0) }),
      AutoMovieMotionHandling.takeFromCarrier({
        id: "takes", location: here(), from: BEGIN, arrives: 0.7, loads: 0.12, holds: null, stance: UNSTATED,
        // From above, on the part that lies free before the lips. Its own axis runs back along the round.
        grip: gripOf({ on: onPart("upper"), at: { x: 0, y: 0.01, z: 0.004 }, out: AXES.ahead, fingers: AXES.down, hold: propAct.within(25) }),
        closes: graspOf({ on: "upper", digits: ["Thumb", "Index"], open: "pinched" }),
      }),
      AutoMovieMotionHandling.drawFromCarrier({
        id: "draws", location: here(), from: at("takes/end"), guide: { a: onPart("upper"), b: lies(1), hold: { y: OPEN } },
        free: propAct.comes(onPart("upper"), shifted(lies(1), { y: -round.length }), 0.35), carry: propAct.comes(onPart("upper"), shifted(lies(1), { x: -0.08, y: -0.1, z: 0.08 }), 0.5, propAct.within(40)),
      }),
      AutoMovieMotionPosture.play({ id: "follower rises", location: here(), from: STAGE_START, body: "magazine", pace: { type: "keyed" }, keys: [follower(0, 2), follower(at("draws/drawn"), 2), follower(0.08, 1)] }),
      jointKept("magazine", "follower", pressed(1), { from: at("follower rises/end") }),
      seen.apart(onPart("upper"), onPart("magazine", "column"), "draws/end", { least: 0.1 }),
      seen.moved(onPart("lower"), "draws/drawn", "follower rises/end", { least: round.diameter - 0.001 }, AXES.up),
      // Its upper side is then as far below the top of the magazine as the lips are thick.
      seen.past(onPart("magazine", "feed"), onPart("lower"), AXES.up, "draws/end", { least: wall + round.diameter / 2 - 0.001, most: wall + round.diameter / 2 + 0.001 }),
    ],
  });
}

/** Both open hands go up, stay there and come down again. Places and directions are those of the left hand, and the right one mirrors them. */
function givesUp(name: string, place: IAutoMovieVector3, palm: IAutoMovieVector3, fingers: IAutoMovieVector3, shows: readonly IAutoMovieStagingStatement[]): IStagedCase {
  const raised = (side: AutoMovieBodySide) => {
    const own = ({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 => ({ x: x * outOf(side), y, z });
    return propAct.comes(onPart("a", `${side}Palm`), bodyWish.aimed("a", own(place), own(palm), own(fingers)), 0.6, propAct.within(25));
  };
  return companyCase(name, {
    seconds: 3,
    does: () => [
      propAct.brings("gives up", BEGIN, [raised("left"), raised("right")], 1.2), propAct.home(at("gives up/end"), "left"), propAct.home(at("gives up/end")),
      ...SIDES.map((side) => propAct.shapes(`${side} opens`, BEGIN, side, FINGERS.flat, 0.4, at("gives up/end"))), ...shows,
    ],
  });
}

/** Bring the pistol up with both hands, the eyes on the mark, and keep it for a time. */
function brought({ at: place, rise }: ICarriage, lasts: AutoMovieMotionWhen): IAutoMovieStagingGroup {
  return AutoMovieMotionFace.present({
    id: "raises", location: here(), from: BEGIN, shows: { type: "placed", end: SIGHT, target: sighted(place, rise), hold: propAct.within(2) }, arrives: 0.6,
    helps: [{ ...held("left"), lead: 1 }], aims: AutoMovieMotionAttention.parts("a", MARK).map((look) => ({ ...look, arrives: 0.5 })), works: [], lasts, returns: [], stance: UNSTATED,
  });
}

/** The hand round the grip: the right one from behind and its own side, the left one over the fingers of the right one. */
function held(side: AutoMovieBodySide): IAutoMovieMotionJoin {
  return side === "right"
    ? barGrip.join(side, { on: shifted(GRIP, undefined, turnedBy("x", 65)), radius: 0.019, hold: "firm" })
    : barGrip.join(side, { on: shifted(GRIP, undefined, turnedBy("x", -100)), radius: 0.036, x: -0.012, turn: 180 });
}

/** The right hand has the grip from the begin on, its index free. */
function inRightHand(lasts: IAutoMovieInstantReference | null): readonly IAutoMovieStagingGroup[] {
  return [inHand.holds("gun", held("right"), lasts), propAct.shapes("right holds", STAGE_START, "right", triggerPulled.HAND, 0.2, lasts)];
}

/** The rear sight at a place before the person, the muzzle ahead and raised by some degrees. */
function sighted(place: IAutoMovieVector3, rise: number): IAutoMovieFrameOffset {
  const [up, ahead] = [Math.cos((rise * Math.PI) / 180), Math.sin((rise * Math.PI) / 180)];
  return bodyWish.aimed("a", place, { x: 0, y: up, z: -ahead }, { x: 0, y: ahead, z: up });
}

/** The barrel is raised by some degrees and points neither to the left nor to the right. */
function along(when: string, rise: number): readonly IAutoMovieStagingStatement[] {
  const angle = (id: string, axisA: IAutoMovieVector3, degrees: number) =>
    promised(id, here(), at(when), { type: "angle", a: { type: "world" }, axisA, b: MUZZLE, axisB: AXES.up }, { least: degrees - 6, most: degrees + 6 });
  return [angle("the barrel is raised", AXES.up, 90 - rise), angle("the barrel is straight", AXES.left, 90)];
}

/** The holster hangs beside the right hip, its loop toward the person. */
function wears(): readonly IAutoMovieStagingGroup[] {
  return [inHand.holds("holster", { a: onPart("holster"), b: shifted(onPart("a"), { x: -0.2, y: 0.02, z: 0 }, turnedBy("y", 180)) })];
}

/** Where the tail of the pistol is in the holster: the muzzle down in the middle of the pouch, the grip to the back. */
function seat(): IAutoMovieFrameOffset {
  // The holster is worn half turned about, so its own `+Z` looks back.
  return shifted(MOUTH, { y: REACH - DEEP, z: -AutoMovieArchetypeHandgun.BUILD.bore }, turnedBy("y", 180));
}

function pistol(): IPlacedModel {
  return inHand.loose(AutoMovieArchetypeHandgun.create({ location: here(), id: "gun", frame: "fullSize", model: "g17", gripDepth: 0.05, triggerTravel: TRIGGER }, 1), [{ of: "slide", value: 0 }]);
}
function holster(): IPlacedModel {
  return inHand.loose(AutoMovieArchetypeStageHolster.create({
    location: here(), id: "holster", depth: 0.14, width: 0.07, thickness: 0.04, wall: 0.003, exposed: 0.05, loopThickness: 0.01, loopHeight: 0.06, loopWidth: 0.06, mass: 0.22,
  }, 1));
}
function round(): IPlacedModel {
  return inHand.loose(AutoMovieArchetypeStageBallProp.create({ location: here(), id: "round", diameter: BULLET.diameter, mass: BULLET.mass }, 1));
}

function cartridge(id: string, sizes: typeof CASE | IRound = CASE): IPlacedModel {
  return inHand.loose(AutoMovieArchetypeStageCartridgeProp.create({ location: here(), id, sizes: "specimen", ...sizes }, 1));
}

/** Metres and kilograms of a cartridge. */
interface IRound {
  readonly length: number;
  readonly diameter: number;
  readonly mass: number;
}

const BEGIN = at(STAGE_START.id, 0.3);

const GRIP = onPart("gun", "grip");
const SIGHT = onPart("gun", "sight");
const MUZZLE = onPart("gun", "muzzle");
const MOUTH = onPart("holster", "mount");

/** A case of 9 mm Luger, 19.15 mm long and 9.93 mm across, with a chosen mass. */
const CASE = { length: 0.01915, diameter: 0.00993, mass: 0.0045 } as const;

/** Where a cartridge lies in the barrel of the pistol. */
const CHAMBER = chamberOf("gun", CASE.length);

/**
 * Chosen sizes of a rifle's cartridges, metres and kilograms: a round and the case that is left
 * of one, the way of the bolt, how high the rifle is, and how far below the barrel's line the
 * upper and the lower round lie in the magazine.
 */
const RIFLE = {
  length: 0.07, diameter: 0.01, spent: 0.057, stroke: 0.09, height: 1.2, upper: 0.014, lower: 0.024,
  round: { length: 0.07, diameter: 0.01, mass: 0.024 },
} as const;

/**
 * Chosen sizes of a magazine with its rounds one above the other, metres and kilograms. The box is
 * lower before the lips by more than a round is thick.
 */
const MAGAZINE = {
  length: 0.12, width: 0.0155, depth: 0.036, mass: 0.06, wall: 0.0015, lip: 0.0025, lipLength: 0.012, front: 0.011, followerDrop: 0.003,
  round: { length: 0.0296, diameter: 0.00993, mass: 0.012 },
} as const;

/** The rear sight as the tail of the pistol: `+Y` runs back along it and `+Z` up from it. */
const TAIL = shifted(SIGHT, undefined, turnedBy("x", -90));
/** The same as an act of handling takes it, which turns what lies on a place to face it. */
const TAIL_IN = shifted(TAIL, undefined, turnedBy("z", 180));

/** Metres from the rear sight to the muzzle, whose pistol is 202 mm long, and metres of the muzzle below the mouth of the holster. */
const REACH: number = 0.202 - AutoMovieArchetypeHandgun.BUILD.slide.sight;
const DEEP: number = 0.13;
const TRIGGER: number = 0.012;

/** The line of the sights before the right eye, the pistol before the chest with the muzzle up, and below it with the muzzle down. */
const AIM: ICarriage = { at: { x: -0.03, y: 1.63, z: 0.5 }, rise: 0 };
const HIGH: ICarriage = { at: { x: -0.06, y: 1.3, z: 0.32 }, rise: 45 };
const LOW: ICarriage = { at: { x: -0.05, y: 1.02, z: 0.32 }, rise: -45 };

const MARK = worldAt({ x: AIM.at.x, y: AIM.at.y, z: 25 });

/** Seconds from the break of the trigger to the shot. */
const LOCK: number = 0.01;

/** Diameter in metres, 0.3555 in, the greatest that SAAMI allows a bullet of 9 mm Luger, kilograms of 124 grains, and a chosen speed in metres a second. */
const BULLET = { diameter: 0.3555 * 0.0254, mass: 124 * 0.00006479891, speed: 365.2 } as const;
