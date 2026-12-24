import { AutoMovieMotionAttention } from "../../../templates/interaction/social/AutoMovieMotionAttention";
import { AutoMovieArchetypeCookingPot, AutoMovieArchetypePullUpBar, AutoMovieArchetypeTable, AutoMovieArchetypeWall } from "@automovie/archetypes";
import type { AutoMovieHumanSide, IAutoMovieFrameOffset, IAutoMovieVector3 } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { keptFrom } from "../../../internal/statement/keptFrom";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { placePerson } from "../../../internal/test/staging/placePerson";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { worldAt } from "../../../internal/test/staging/worldAt";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import type { AutoMovieMotionClosing } from "../../../primitives/closing/AutoMovieMotionClosing";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionCarrying } from "../../../templates/interaction/carrying/AutoMovieMotionCarrying";
import { AutoMovieMotionGrappling } from "../../../templates/interaction/grappling/AutoMovieMotionGrappling";
import { AutoMovieMotionCollaboration } from "../../../templates/interaction/social/AutoMovieMotionCollaboration";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { AXES } from "./AXES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { beat } from "../../../internal/whole-body/beat";
import { comesTo } from "./comesTo";
import { companyCase } from "./companyCase";
import { footing } from "./footing";
import { gaitOf } from "./gaitOf";
import { goesHome } from "./goesHome";
import { graspOf } from "./graspOf";
import { gripOf } from "./gripOf";
import { laidOn } from "./laidOn";
import { onSides } from "./onSides";
import { pivotsTo } from "./pivotsTo";
import { promised } from "./promised";
import { propAct } from "./propAct";
import { setCase } from "./setCase";
import { softMatter } from "./softMatter";
import { softThing } from "./softThing";
import { standsUntil } from "./standsUntil";
import { tableAt } from "./tableAt";

/**
 * Several persons do one work: a pail goes down a line, a table through a door, somebody is drawn
 * back from an edge or up over it, somebody is kept behind another one, and two pull at a rope.
 *
 * All places, degrees and seconds are chosen.
 */
export function collaborationCases(): readonly IStagedCase[] {
  return [passedAlong(), throughDoor(), drawnBack(), hauledUp(), shielded(35), shielded(0), tugged()];
}

/** Metres of the top of both piles and of the radius of a pail's handle. */
const PILE: number = 0.75;
const HANDLE: number = 0.008;

/** Each takes the pail by its free handle from one neighbour and gives it to the other one, half a turn later. */
function passedAlong(): IStagedCase {
  const [first, last] = [-0.2, -1.25];
  const near = 0.4;
  const takes = (person: string, side: AutoMovieHumanSide, handle: string): { readonly grip: IAutoMovieMotionJoin; readonly closes: AutoMovieMotionClosing.IGrasp } => {
    const { a, b, hold } = barGrip.join(side, { on: onPart("pail", handle), radius: HANDLE, person, hold: "firm" });
    return { grip: { a: b, b: a, hold }, closes: graspOf({ person, side, on: "pail" }) };
  };
  const offered = (x: number, degrees: number) => comesTo(onPart("pail"), shifted(worldAt({ x, y: 1, z: 0.42 }), undefined, turnedBy("y", degrees)), 0.9);
  const lies = (x: number, degrees: number): IAutoMovieFrameOffset => shifted(worldAt({ x, y: PILE, z: near }), undefined, turnedBy("y", degrees));
  const pile = (id: string, x: number) => placeBox({ id, half: { x: 0.2, y: PILE / 2, z: 0.2 }, mass: null, at: { x, y: PILE / 2, z: near } });
  return companyCase("collaboration-bucket-brigade", {
    seconds: 7, persons: [{ id: "a" }, { id: "b", at: { x: -0.7, y: 0, z: 0 } }, { id: "c", at: { x: -1.4, y: 0, z: 0 } }], boxes: [pile("source", first), pile("stack", last)],
    things: () => [placeModel({ declaration: AutoMovieArchetypeCookingPot.create({ location: here(), id: "pail", kind: "stockpot", mass: 2.4 }, 1), at: { x: first, y: PILE, z: near } })],
    does: () => [
      AutoMovieMotionCollaboration.bucketBrigadePass({
        id: "goes", location: here(), from: at(STAGE_START.id, 0.3), bearings: [], balanced: [],
        items: [{
          lifts: {
            ...takes("a", "right", "leftHandle"), support: { a: lies(first, 0), b: facing(onPart("pail")), clear: 0.05 }, arrives: 0.8, loads: 0.15,
            carry: comesTo(onPart("pail"), worldAt({ x: first, y: 1, z: near }), 0.5), stays: 0, pose: UNSTATED,
          },
          passes: [
            { offers: offered(-0.35, 0), receives: UNSTATED, dwell: 0.3, takes: { ...takes("b", "left", "rightHandle"), opens: null }, returns: [goesHome({ side: "right" })] },
            { offers: offered(-1.05, 180), receives: UNSTATED, dwell: 0.3, takes: { ...takes("c", "left", "leftHandle"), opens: null }, returns: [goesHome({ person: "b", side: "left" })] },
          ],
          stacks: { place: { a: lies(last, 180), b: facing(onPart("pail")), clear: 0.05 }, arrives: 0.9, releases: 0.2, opens: null, returns: goesHome({ person: "c", side: "left" }), stays: null, pose: UNSTATED },
        }],
      }),
      promised("it has gone down the line", here(), at("goes/end"), { type: "distance", from: held(onPart("pail"), STAGE_START), to: onPart("pail"), along: AXES.right }, { least: 1 }),
    ],
  });
}

/** Two take a table at its ends, one goes back and one ahead, and it leans over its long axis between the jambs. */
function throughDoor(): IStagedCase {
  const [height, length, depth, top, stands] = [0.75, 0.8, 0.8, 0.03, 0.75];
  const [door, clear, wall, tilt] = [1.5, 0.95, 1, 15];
  const gait = { step: 0.34, seconds: 0.55, steps: 8 } as const;
  const far: number = (gait.steps - 0.5) * gait.step;
  const under = (person: string, side: AutoMovieHumanSide): AutoMovieMotionClosing.IGrip => {
    const end: number = person === "a" ? 1 : -1;
    // Whoever looks toward -X has the left hand on +Z.
    const across: number = end * (side === "left" ? 0.2 : -0.2);
    return { grip: gripOf({ person, side, on: onPart("table"), at: { x: (end * length) / 2, y: height - top, z: across }, out: AXES.down, fingers: { x: -end, y: 0, z: 0 }, before: { z: 0.06 } }), closes: null };
  };
  // The table before the follower with the axes of the world, leaned about the way.
  const kept = (degrees: number): IAutoMovieFrameOffset => {
    const angle: number = (degrees * Math.PI) / 180;
    const level = shifted(onPart("b"), { y: -0.8, z: stands }, turnedBy("y", -90));
    return shifted(shifted(level, { y: height * (1 - Math.cos(angle)), z: -height * Math.sin(angle) }), undefined, turnedBy("x", degrees));
  };
  const walks: number = gaitOf.lasts(gait);
  const beside = (id: string, side: 1 | -1) =>
    placeModel({ declaration: AutoMovieArchetypeWall.create({ location: here(), id, kind: "full", height: 2.1, length: wall, thickness: 0.1, mass: 150 }), at: { x: door, y: 0, z: (side * (clear + wall)) / 2 }, facing: 90, fixed: true });
  const lies = (x: number) => ({ a: worldAt({ x, y: 0, z: 0 }), b: facing(onPart("table")), clear: 0.05 });
  return companyCase("collaboration-furniture-move", {
    seconds: 0.3 + 1.2 + 0.2 + 1.2 + walks + 1.2 + 0.6, persons: [{ id: "a", at: { x: stands, y: 0, z: 0 }, facing: -90, moves: true }, { id: "b", at: { x: -stands, y: 0, z: 0 }, facing: 90, moves: true }],
    things: () => [beside("one wall", -1), beside("other wall", 1), placeModel({ declaration: AutoMovieArchetypeTable.create({ location: here(), id: "table", kind: "dining", height, length, depth, top, mass: 20 }, 1), at: { x: 0, y: 0, z: 0 } })],
    does: () => [
      ...["a", "b"].map((person) => standsUntil(person, at("goes/begin"))),
      AutoMovieMotionCarrying.lift({
        id: "lifts", location: here(), from: at(STAGE_START.id, 0.3), support: lies(0), grip: under("a", "left").grip, closes: null, others: [under("a", "right"), under("b", "left"), under("b", "right")],
        arrives: 1.2, loads: 0.2, holds: at("sets down/leaves"), carry: comesTo(onPart("table"), worldAt({ x: 0, y: 0.12, z: 0 }), 1.2), stays: 0, stance: UNSTATED,
      }),
      AutoMovieMotionPassage.steps({ id: "goes", location: here(), from: at("lifts/end"), ...gaitOf({ ...gait, person: "b" }) }),
      AutoMovieMotionPassage.steps({ id: "goes back", location: here(), from: at("lifts/end"), ...gaitOf({ ...gait, way: -1 }) }),
      // It is leaned while its middle passes the door.
      AutoMovieMotionReach.through({
        id: "leads", location: here(), from: at("goes/begin"),
        targets: [leads(kept(0), 0.3 * walks), leads(kept(tilt), 0.25 * walks), leads(kept(tilt), 0.25 * walks), leads(kept(0), 0.2 * walks)],
      }),
      AutoMovieMotionCarrying.setDown({
        id: "sets down", location: here(), from: at("goes/end"), grip: null, place: lies(far), arrives: 1.2, releases: 0.2, opens: null, returns: null, stays: null, others: [], stance: UNSTATED,
      }),
      promised("one long edge is higher between the jambs", here(), at("goes/begin", 0.7 * walks), { type: "distance", from: onPart("table", "face"), to: onPart("table", "back"), along: AXES.up }, { least: 0.1 }),
      promised("the table has gone through", here(), at("sets down/leaves"), { type: "distance", from: held(onPart("table"), STAGE_START), to: onPart("table"), along: AXES.left }, { least: far - 0.1 }),
    ],
  });
}

/** The table comes to a frame of the follower. */
function leads(target: IAutoMovieFrameOffset, arrives: number): AutoMovieMotionReach.IThrough.IPlace {
  return comesTo(onPart("table"), target, arrives);
}

/** A lunge, a grasp of the upper arm, a yank that brings the other one back by some steps, and a palm on the back. */
function drawnBack(): IStagedCase {
  const [ahead, comes, lunge, yank] = [0.9, 0.35, 0.4, 0.8];
  const back = { step: comes / 2, seconds: yank / 3, steps: 2, way: -1, person: "b" } as const;
  const toe = (part: string, z: number, from: string, to: string | null, sets: string | null) => footing(part, { z }, { from, to, sets });
  const foot = (side: AutoMovieHumanSide) => FOOT_PARTS.map((part) => `${side}${part}`);
  const hips = onPart("b");
  return companyCase("collaboration-pull-back", {
    seconds: 4, persons: [{ id: "a", moves: true }, { id: "b", at: { x: 0, y: 0, z: ahead }, moves: true }],
    does: () => [
      AutoMovieMotionPassage.course({
        id: "lunges", location: here(), from: STAGE_START,
        contacts: [
          ...foot("left").map((part) => toe(part, 0, "begin", null, null)),
          ...foot("right").flatMap((part) => [toe(part, 0, "begin", "off", null), toe(part, lunge, "out", "leaves", "off"), toe(part, 0, "home", null, "leaves")]),
        ],
        balanced: [{ bodies: ["a"], from: "home", to: null }],
        beats: [leans("off", 0.3, 0.02), leans("out", 0.7, 0.24, 0.12), leans("grasped", 0.2, 0.26, 0.12), leans("leaves", 0.2, 0.2), leans("home", 0.6, -0.04), leans("stands", 1.6, 0)],
      }),
      standsUntil("b", at("draws/closed")),
      AutoMovieMotionGrappling.grapple({
        id: "draws", location: here(), from: at("lunges/off"), arrives: 0.7, loads: 0.2, stance: UNSTATED, returns: [goesHome({ arrives: 0.6 }), goesHome({ side: "left", arrives: 0.6 })],
        holds: [{ grip: laidOn(["a", "rightPalm"], ["b", "rightUpperArmOuter"], { tilt: 60 }), closes: graspOf({ on: "b" }) }],
        outcome: { type: "moves", stays: 1, places: [{ end: hips, target: shifted(held(hips, STAGE_START), { y: -0.03, z: -comes }), arrives: yank, stance: UNSTATED }] },
      }),
      AutoMovieMotionPassage.steps({ ...gaitOf(back), id: "stumbles", location: here(), from: at("draws/closed") }),
      AutoMovieMotionGrappling.clinch({
        id: "catches", location: here(), from: at("draws/closed"), holds: [{ grip: laidOn(["a", "leftPalm"], ["b", "leftBack"], { tilt: 60 }), closes: null }], arrives: yank, loads: 0.1, lasts: at("draws/leaves"), stance: UNSTATED, returns: [],
      }),
      promised("the other one has come back", here(), at("draws/leaves"), { type: "distance", from: held(hips, STAGE_START), to: hips, along: AXES.back }, { least: comes - 0.1 }),
    ],
  });
}

/** The hips of `a` are some metres ahead and lower at a moment. */
function leans(id: string, when: number, z: number, lower: number = 0.02): ReturnType<typeof beat> {
  return beat(id, when, { root: setCase.hipsAt({ y: -lower, z }) });
}

/** Metres of the edge above the ground, and the names of what stands there. */
const EDGE: number = 2.07;
const BAR: string = "edge";
const LANDING: string = "landing";

/** Who hangs from the edge gets a hand at the wrist, is drawn up over it in two heaves, and stands on top. */
function hauledUp(): IStagedCase {
  const HANGING = [150, 10] as const;
  const bar = (side: AutoMovieHumanSide) => ({ on: onPart(BAR, "bar"), radius: 0.0155, x: side === "left" ? 0.3 : -0.3 });
  const hung = { arms: HANGING, hands: { left: {}, right: {} } } as const;
  const onTop = (part: string, x: number, z: number, from: string, sets: string) => ({
    a: shifted(worldAt({ x, y: EDGE, z }), undefined, turnedBy("y", 180)), b: onPart("a", part), hold: { turnX: { type: "open" }, turnY: { type: "bounded", least: -30, most: 30 } }, from, to: null, sets,
  } as const);
  return setCase("collaboration-haul-up", {
    fingers: FINGERS.cupped,
    positions: [
      { ...hung, name: "reaches", arrives: 0.8, hips: { y: 0.06, z: 0 }, hands: onSides({ fingers: FINGERS.eased }) }, { ...hung, name: "grips", arrives: 0.3, hips: { y: 0.06 } }, { ...hung, name: "hangs", arrives: 0.5, hips: { y: 0.05, z: -0.02 } },
      { ...hung, name: "offered", arrives: 0.6, hips: { y: 0.06, z: -0.03 } }, { ...hung, name: "heave1", arrives: 0.8, hips: { y: 0.45, z: -0.08 } }, { ...hung, name: "heave2", arrives: 0.8, hips: { y: 1, z: -0.05 }, chest: { z: 0.14 } },
      { ...hung, name: "kneeUp", arrives: 0.7, hips: { y: 1.45, z: 0.08 }, chest: { z: 0.32 } }, { ...hung, name: "footUp", arrives: 0.8, hips: { y: 1.65, z: 0.24 }, chest: { z: 0.4 }, hands: { left: {} } },
      { name: "stood", arrives: 0.8, hips: { y: EDGE, z: 0.35 }, arms: [0, 5], hands: { left: {} } }, { name: "stands", arrives: 0.8, hips: { y: EDGE, z: 0.35 }, arms: [0, 5] },
    ],
    contacts: [
      ...SIDES.flatMap((side) => [footing(`${side}Heel`, {}, { from: "begin", to: "still", sets: null }), footing(`${side}ToePads`, {}, { from: "begin", to: "grips", sets: null })]),
      barGrip.touch("left", bar("left"), { from: "reaches", to: "hangs", sets: "still" }), barGrip.touch("right", bar("right"), { from: "reaches", to: "kneeUp", sets: "still" }),
      onTop("rightKnee", -0.15, 0.2, "kneeUp", "heave2"), onTop("leftToePads", 0.05, 0.45, "footUp", "kneeUp"), onTop("leftHeel", 0.05, 0.25, "stood", "footUp"),
      onTop("rightToePads", -0.2, 0.45, "stood", "footUp"), onTop("rightHeel", -0.2, 0.25, "stood", "footUp"),
    ],
    balanced: [{ bodies: ["a"], from: "begin", to: "reaches" }, { bodies: ["a"], from: "stood", to: null }],
    beside: (person) => [
      placeModel({ declaration: AutoMovieArchetypePullUpBar.create({ location: here(), id: BAR, kind: "gym", height: EDGE, length: 1.15, diameter: 0.031, upright: 0.03, mass: 27.5 }), at: { x: 0, y: 0, z: 0 }, fixed: true }),
      placeModel({ declaration: AutoMovieArchetypeWall.create({ location: here(), id: LANDING, kind: "low", height: 0.2, length: 2, thickness: 1.2, mass: 1150 }), at: { x: 0, y: EDGE - 0.2, z: 0.66 }, fixed: true }),
      placePerson({ id: "b", person, at: { x: 0.4, y: EDGE, z: 0.45 }, facing: 180 }),
    ],
    also: [
      AutoMovieMotionContact.bear({
        id: "b stands", location: here(), from: STAGE_START, lasts: null, balanced: ["b"], pose: UNSTATED,
        ends: [bears("leftHeel"), bears("leftToePads"), bears("rightHeel"), bears("rightToePads")],
      }),
      // Each has the other one's wrist.
      AutoMovieMotionGrappling.clinch({
        id: "locks", location: here(), from: at("set/hangs"), arrives: at("set/offered"), loads: 0.2, lasts: at("set/stood"), returns: [goesHome({ person: "b", side: "left", arrives: 0.8 })],
        holds: [{ grip: laidOn(["b", "leftPalm"], ["a", "leftWrist"], { tilt: 60 }), closes: graspOf({ person: "b", side: "left", on: "a" }) }],
        stance: { ...UNSTATED, root: { frame: onPart("b"), in: held(onPart("b"), STAGE_START), place: { y: -0.45, z: -0.05 }, facing: 0, spread: { distance: 0.1, angle: 15 } } },
      }),
      promised("the climber is on top", here(), at("set/stands"), { type: "distance", from: onPart("ground", "top"), to: onPart("a", "leftToePads"), along: AXES.up }, { least: EDGE - 0.05 }),
    ],
  });
}

/** A part of a sole of `b` on the landing where it stood at the begin. */
function bears(part: string): { readonly a: IAutoMovieFrameOffset; readonly b: ReturnType<typeof onPart>; readonly hold: ReturnType<typeof keptFrom> } {
  return { a: worldAt({ x: 0, y: EDGE, z: 0 }), b: onPart("b", part), hold: keptFrom(STAGE_START) };
}

/**
 * Two take a rope from a board between them. `b` gains a little and then loses two steps, and both let go.
 *
 * The rope draws `b` along, since it keeps its length.
 */
function tugged(): IStagedCase {
  const [apart, high, reach] = [0.75, 1.05, 0.6];
  const [middle, hips, { radius }] = [onPart("rope", "middle"), onPart("a"), softMatter.CORDS.hawser];
  const gait = { step: 0.2, seconds: 0.5, steps: 2 } as const;
  const lost: number = (gait.steps - 0.5) * gait.step;
  const holds = (person: string, side: AutoMovieHumanSide): AutoMovieMotionClosing.IGrip => {
    // The `+X` of a place on the rope is turned to its own puller. Both thumbs lie toward the other one.
    const on = shifted(onPart("rope", `${person} ${side}`), undefined, turnedBy("y", person === "a" ? 90 : -90));
    const { a, b } = barGrip.join(side, { person, on, radius, turn: side === "left" ? 0 : 180, hold: "firm" });
    return { grip: { a: b, b: a, hold: propAct.ANYHOW }, closes: graspOf({ person, side, on: "rope" }) };
  };
  /** The hips of `a` are some metres on the side of `b`, and the rope goes along. */
  const drawn = (toward: number, arrives: number): AutoMovieMotionReach.IThrough.IPlace => comesTo(hips, shifted(held(hips, STAGE_START), { y: -0.03, z: toward }), arrives);
  return companyCase("collaboration-tug-of-war", {
    seconds: 4.4, persons: [{ id: "a", at: { x: 0, y: 0, z: -apart }, moves: true }, { id: "b", at: { x: 0, y: 0, z: apart }, facing: 180, moves: true }],
    boxes: [
      tableAt({ x: 0, y: high, z: 0 }, { x: 0.3, z: 0.1 }),
      softThing.cord({
        id: "rope", matter: "hawser", from: { x: 0, y: high + radius, z: -reach }, to: { x: 0, y: high + radius, z: reach },
        sites: { "a left": 0.05, "a right": 0.2, middle: 0.5, "b right": 0.8, "b left": 0.95 },
      }),
    ],
    does: () => [
      ...["a", "b"].map((person) => standsUntil(person, at("pulls/closed"))),
      AutoMovieMotionCollaboration.tugOfWar({
        id: "pulls", location: here(), from: at(STAGE_START.id, 0.3), arrives: 0.8, loads: 0.2, stance: UNSTATED,
        holds: [holds("a", "left"), holds("a", "right"), holds("b", "left"), holds("b", "right")],
        heaves: [drawn(0.05, 0.4), drawn(-lost, gaitOf.lasts(gait) - 0.4)], steps: [gaitOf({ ...gait, person: "a", way: -1 }), gaitOf({ ...gait, person: "b" })], returns: [],
      }),
      promised("one side has the rope", here(), at("pulls/leaves"), { type: "distance", from: held(middle, STAGE_START), to: middle, along: AXES.back }, { least: lost - 0.05 }),
    ],
  });
}

/** One turns round to the threat, the other one comes close behind, both hands go back to the hips there, and both watch. */
function shielded(crouch: number): IStagedCase {
  const threat: IAutoMovieVector3 = { x: 0, y: 1.4, z: -2 };
  const gait = { step: 0.2, seconds: 0.45, steps: 2, person: "b" } as const;
  const keeps = (side: AutoMovieHumanSide): AutoMovieMotionClosing.IGrip => ({ grip: laidOn(["a", `${side}Palm`], ["b", `${side}Hip`], { tilt: 70 }), closes: null });
  return companyCase(crouch > 0 ? "collaboration-shield" : "collaboration-shield-calm", {
    seconds: 5.2, persons: [{ id: "a", moves: true }, { id: "b", at: { x: 0, y: 0, z: 0.75 }, facing: 180, moves: true }],
    does: () => [
      ...pivotsTo({ person: "a", from: at("shields/begin"), degrees: 180, arrives: 1 }), standsUntil("b", at("shields/begin")),
      AutoMovieMotionCollaboration.blockAndShieldPartner({
        id: "shields", location: here(), from: at(STAGE_START.id, 0.3), steps: [gaitOf(gait)], arrives: 0.6, loads: 0.1, lasts: 2,
        holds: [keeps("left"), keeps("right"), { grip: laidOn(["b", "rightPalm"], ["a", "rightShoulderTop"], { tilt: 60 }), closes: null }],
        looks: ["a", "b"].flatMap((person) => AutoMovieMotionAttention.parts(person, worldAt(threat))),
        stance: crouch === 0 ? UNSTATED : { ...UNSTATED, named: [{ frame: onPart("a"), in: held(onPart("a"), STAGE_START), place: { y: -0.12 }, spread: { distance: 0.04, angle: 20 } }] },
        returns: [goesHome({ side: "left", arrives: 0.6 }), goesHome({ arrives: 0.6 }), goesHome({ person: "b", arrives: 0.6 })],
      }),
      promised("the protector is between", here(), at("shields/contact"), { type: "distance", from: onPart("b", "sternum"), to: onPart("a", "upperBack"), along: AXES.back }, { least: 0.02 }),
    ],
  });
}
