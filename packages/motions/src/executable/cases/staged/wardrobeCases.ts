import {
  AutoMovieArchetypeBag,
  AutoMovieArchetypeDressing,
  AutoMovieArchetypeGarmentFabric,
  AutoMovieArchetypeHandwear,
  AutoMovieArchetypeStageFootwear,
} from "@automovie/archetypes";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieBodySide, IAutoMovieDirections, IAutoMovieFrameOffset, IAutoMovieInstantReference, IAutoMovieStagingGroup, IAutoMovieVector3 } from "@automovie/interface";

import { OPEN } from "../../../internal/statement/OPEN";
import { at } from "../../../internal/statement/at";
import { during } from "../../../internal/statement/during";
import { facing } from "../../../internal/statement/facing";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { shifted } from "../../../internal/statement/shifted";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { AutoMovieMotionHandling } from "../../../templates/interaction/handling/AutoMovieMotionHandling";
import { onPart } from "../../../internal/statement/onPart";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { outOf } from "../../../internal/whole-body/outOf";
import { AXES } from "./AXES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { BEGIN } from "./BEGIN";
import { GROUND_TOP } from "./GROUND_TOP";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { bodySeen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { footRaised } from "./footRaised";
import { footing } from "./footing";
import { goesOn } from "./goesOn";
import { gripOf } from "./gripOf";
import { handAt } from "./handAt";
import { handCase } from "./handCase";
import { inHand } from "./inHand";
import { limbs } from "./limbs";
import { onSides } from "./onSides";
import { outAt } from "./outAt";
import { partModel } from "./partModel";
import { propAct } from "./propAct";
import { seatWay } from "./seatWay";
import { seated } from "./seated";
import { setCase } from "./setCase";
import { softThing } from "./softThing";
import { tilted } from "../../../internal/whole-body/tilted";
import { bounded } from "../../../internal/statement/bounded";
import { workBench } from "./workBench";
import { HANGING } from "../../../internal/whole-body/HANGING";

/**
 * A sock, a shoe, a glove, a belt, a pack and a bag that somebody puts on and takes off.
 *
 * All sizes, degrees and seconds are chosen. A sock is a knitted tube and a belt is a woven band, which begin on the body where
 * they are taken off.
 */
export function wardrobeCases(): readonly IStagedCase[] {
  return [
    sock("on"), sock("off"), shoe("on"), shoe("off"), gloveOn(), gloveOff(), belt("on"), belt("off"), packOn(), packOff(), ...(["shoulder", "crossbody"] as const).flatMap((style) => [bagOn(style), bagOff(style)]),
  ];
}

/** The left foot of a sitter is off the ground between two positions. */
function footOff(from: string, to: string | null): setCase.ISet["contacts"] {
  return [
    seatWay.bears({ from: "begin", to: null, sets: null }), ...FOOT_PARTS.flatMap((part) => [
      footing(`right${part}`, {}, { from: "begin", to: null, sets: null }), footing(`left${part}`, {}, { from: "begin", to: from, sets: null }), ...(to === null ? [] : [footing(`left${part}`, {}, { from: to, to: null, sets: null })]),
    ]),
  ];
}

/** A sock in the shape of the left foot, in the axes of that foot. It lies in the lap, or is worn. */
function stocking(way: "on" | "off") {
  return softThing.tube({
    id: "sock", matter: "knit", in: way === "off" ? onPart("a", "leftFoot") : shifted(onPart("a"), limbs.legs({ y: 0.2, z: 0.2 })),
    rings: [{ at: { x: 0, y: 0.1, z: -0.02 }, breadth: 0.085, depth: 0.095, leans: 90 }, { at: ORIGIN, breadth: 0.08, depth: 0.13, leans: 55 }, { at: { x: 0, y: -0.045, z: 0.1 }, breadth: 0.1, depth: 0.065, leans: 5 }, { at: { x: 0, y: -0.055, z: 0.19 }, breadth: 0.02, depth: 0.01, leans: 0 }],
  });
}

/** The left ankle lies over the right knee, and both hands go from the toes over the heel to the shin, or back. */
function sock(way: "on" | "off"): IStagedCase {
  const rests = { hips: {}, chest: limbs.legs({ z: 0.13 }), arms: HANGING } as const;
  const ankle = ["leftFoot", shifted(onPart("a", "rightKnee"), limbs.legs({ y: 0.05, z: 0.05 }))] as const;
  const free = { left: { fingers: FINGERS.pinched }, right: { fingers: FINGERS.pinched } } as const;
  // Legs in the axes of the foot, whose sole then looks to the right. The left hand is at the instep.
  const hands = (place: (side: 1 | -1) => IAutoMovieVector3) => SIDES.map((side) => [`${side}IndexPad`, shifted(onPart("a", "leftFoot"), limbs.legs(place(outOf(side))))] as const);
  const [toes, heel, shin] = [
    { name: "atToes", meets: hands((side) => ({ x: 0, y: -0.07 + 0.04 * side, z: 0.19 })) }, { name: "atHeel", meets: hands((side) => ({ x: -0.05 * side, y: -0.05, z: -0.02 })) }, { name: "atShin", meets: hands((side) => ({ x: -0.05 * side, y: 0.13, z: 0 })) },
  ];
  const [first, ...others] = way === "on" ? [toes, heel, shin] : [shin, heel, toes];
  // The sole looks to the right, so the left hand has the side of the hem at the instep.
  const hem = (from: IAutoMovieInstantReference, until: IAutoMovieInstantReference | null) => SIDES.map((side) =>
    propAct.joins(`${side} hand has the hem`, from, { a: onPart("sock", otherOf(side)), b: onPart("a", `${side}IndexPad`), hold: propAct.ANYHOW, closes: 0.3 }, until));
  const led = way === "on" ? hem(STAGE_START, at("set/atShin")) : hem(at("set/atShin"), null);
  return goesOn(`wardrobe-sock-${way}`, seated(setCase(`wardrobe-sock-${way}`, {
    positions: [
      { ...rests, name: "loads", arrives: 0.15 }, { ...rests, feet: [footRaised("left", limbs.legs({ y: 0.44, z: 0.11 }))], name: "footOff", arrives: 0.45 }, { ...rests, meets: [ankle], name: "crossed", arrives: 0.3 },
      { ...rests, ...first!, hands: free, meets: [ankle, ...first!.meets], arrives: 0.9 }, { ...rests, hands: free, meets: [ankle, ...first!.meets], name: "opened", arrives: 0.4 },
      ...others.map((one) => ({ ...rests, hands: free, name: one.name, meets: [ankle, ...one.meets], arrives: 0.6 })),
      { ...rests, meets: [ankle], hands: onSides.EASED, name: "handsBack", arrives: 0.6 }, { ...rests, feet: [footRaised("left", limbs.legs({ y: 0.38, z: 0.11 }))], name: "comes down", arrives: 0.3 }, { ...rests, chest: {}, name: "footDown", arrives: 0.4 },
    ],
    contacts: footOff("loads", "footDown"), balanced: [],
    also: [bodySeen.moved("leftSole", "set/begin", "set/atHeel", { least: limbs.leg(0.22) }, AXES.up), ...SIDES.map((side) => bodySeen.apart("leftHeel", `${side}IndexPad`, "set/atHeel", { most: limbs.arm(0.206) }))],
  })), { seconds: 0, boxes: [stocking(way)], does: () => led });
}

/** The right hand leads the shoe by its loop over the raised left foot, or off it and to the ground. */
function shoe(way: "on" | "off"): IStagedCase {
  const heel = onPart("a", "leftHeel");
  const worn = { hips: {}, chest: limbs.legs({ z: 0.33 }), arms: HANGING, hands: onSides.FREE } as const;
  const [raised, low] = [footRaised("left", limbs.legs({ y: 0.22, z: 0.13 })), footRaised("left", limbs.legs({ y: way === "on" ? 0.013 : 0.054, z: 0 }))];
  const works: number = way === "on" ? 1.9 : 1.6;
  const grip = barGrip.join("right", { on: onPart("shoe", "grip"), radius: 0.013 });
  // Ahead of the foot, with the toe lower than the heel.
  const before = facing(shifted(heel, { y: 0.04, z: 0.24 }));
  const declared = partModel("shoe", AutoMovieArchetypeStageFootwear.part({ kind: "shoe", length: 0.29, width: 0.11, height: 0.07, kg: 0.35 }));
  const acts = (): ReturnType<IStagedCase["stage"]>["statements"] => way === "on" ? [
    inHand.holds("shoe", grip, at("puts/leaves")), propAct.shapes("grips", STAGE_START, "right", FINGERS.grippedThick, 0.2, at("puts/leaves")),
    propAct.puts({ id: "puts", from: at("set/raised"), thing: "shoe", on: heel, base: "wear", hold: propAct.within(8), arrives: 0.7, clear: 0, releases: 0.4, returns: { arrives: 0.6 }, through: [propAct.comes(onPart("shoe", "wear"), before, 0.7, propAct.within(30))] }),
    bodySeen.apart(onPart("shoe", "wear"), "leftHeel", ["puts/contact", "puts/end"], { most: 0.03 }),
  ] : [
    propAct.joins("shoe worn", STAGE_START, { a: onPart("shoe", "wear"), b: facing(heel) }, at("takes/lifts")),
    propAct.takes({ id: "takes", from: at("set/loads"), thing: "shoe", grip: propAct.worked(grip), lies: null, arrives: 0.7, closes: { ...propAct.WHOLE_HAND, radius: 0.013 }, holds: at("puts/leaves"), carry: propAct.comes(onPart("shoe", "wear"), before, 0.7, propAct.within(30)) }),
    propAct.puts({ id: "puts", from: at("takes/end"), thing: "shoe", on: shifted(GROUND_TOP, { x: -0.32, z: 0.4 }), hold: propAct.nearly(3), arrives: 0.9, clear: 0.08, returns: { arrives: 0.6 } }),
    bodySeen.apart(onPart("shoe", "wear"), "leftHeel", "takes/end", { least: limbs.metre(0.1) }),
  ];
  return seated(setCase(`dressing-shoe-${way}`, {
    beside: () => [inHand.loose(declared)],
    positions: [
      { ...worn, name: "loads", arrives: 0.2 }, { ...worn, feet: [raised], name: "raised", arrives: 0.6 }, { ...worn, feet: [raised], name: "worked", arrives: works },
      { ...worn, feet: [low], name: "lowered", arrives: 0.7 }, { ...worn, chest: limbs.legs({ z: way === "on" ? 0 : 0.33 }), feet: [low], name: "kept", arrives: 0.6 }, { ...worn, chest: {}, feet: [low], name: "upright", arrives: 0.7 },
    ],
    contacts: footOff("loads", null), balanced: [], also: acts(),
  }));
}

/** The left hand flat before the chest with its back up, until a moment. */
function shows(until: string): readonly IAutoMovieStagingGroup[] {
  const shown = handAt("left", { ...limbs.reach(0.09, -0.21, 0.63), fingers: { x: -0.5, y: 0.2, z: 0.8 }, palm: AXES.down });
  return [propAct.brings("shows", BEGIN, [propAct.comes(onPart("a", "leftPalm"), shown, 0.8, propAct.within(10))], at(until)), propAct.shapes("straightens", BEGIN, "left", FINGERS.flat, 0.8, at(until)), propAct.home(at("shows/end"), "left", 0.6)];
}

/** Seconds over which the open hand takes the load before the pinch releases. */
const DRAWS_ON: number = 0.3;
const WRIST = onPart("a", "leftWrist");
const MOUTH = onPart("glove", "glove/mouth");

/** Beyond the fingertips, the opening faces back towards the hand. */
function pastFingers(z: number): IAutoMovieFrameOffset {
  return outAt({ z }, AXES.back, AXES.up, onPart("a", "leftPalm"));
}

/** One interlock glove throughout. The two grips lie on the hem and on the sewn tip. */
function glove(way: "on" | "off"): IPlacedModel {
  const fabric = AutoMovieArchetypeGarmentFabric.declare({ preset: "interlock" });
  // The full-hand cut of the Handwear fit case, in metres, mirrored onto the left hand.
  const finger = { width: 0.021, length: 0.07, gusset: 0.01 };
  const cut = AutoMovieArchetypeHandwear.draft(here(), {
    side: "left", kind: "full", palm: 0.1, thumbBase: 0.035,
    thumb: { width: 0.03, length: 0.055, gusset: 0.013 },
    fingers: [finger, { ...finger, length: 0.08 }, finger, { ...finger, length: 0.055 }],
    allowance: 0.001, spacing: 0.007, density: fabric.density, fabric,
  });
  const declaration = AutoMovieArchetypeDressing.draft(here(), {
    id: "glove", wearer: { type: "reference", target: "human", id: "a" },
    layers: [AutoMovieArchetypeDressing.layer({
      id: "glove", at: ORIGIN, color: "#5b6b7a", fabric, clearance: 0.0005, stretch: 0.5,
      garment: {
        ...cut,
        sites: [
          ...(cut.sites ?? []),
          { type: "ledge", id: "cuffPull", at: { type: "run", piece: "palm", run: "wrist", from: 0.4, to: 0.6 } },
          { type: "ledge", id: "middleTipPull", at: { type: "run", piece: "finger1.palm", run: "top" } },
        ],
      },
    })],
  });
  return {
    declaration, height: 0,
    body: {
      id: "glove", rig: { type: "reference", target: "dressing", id: declaration.id },
      simulates: ["glove"],
      fittings: [{
        part: "glove", carrier: "a", layer: "glove",
        ...(way === "on"
          ? { during: during(at("puts/end"), null), closes: DRAWS_ON }
          : { during: during(STAGE_START, at("takes/lifts")) }),
      }],
    },
  };
}

/** Held by the hem of its cuff it is drawn over the fingers, and then the index presses the webs between them. */
function gloveOn(): IStagedCase {
  const web = (z: number) => shifted(onPart("a", "leftHandBack"), { x: 0.045, y: 0.002, z });
  const release = at("puts/end", DRAWS_ON);
  return companyCase("wardrobe-glove-on", {
    seconds: 5.6, things: () => [glove("on")],
    does: () => [
      ...shows("webs/end"), inHand.pinched("glove", { site: "glove/cuffPull", fingers: AXES.back }, release),
      propAct.shapes("pinches", STAGE_START, "right", FINGERS.pinched, 0.2, release),
      propAct.passes("puts", BEGIN, [
        propAct.comes(MOUTH, pastFingers(0.26), 1, propAct.within(20)),
        propAct.comes(MOUTH, WRIST, 0.9),
      ]),
      propAct.shapes("points", release, "right", FINGERS.one, 0.2, at("webs/end")), propAct.presses("webs", release, "rightIndexPad", [[web(0.022), 0.5, 0.1], [web(0), 0.2, 0.1], [web(-0.022), 0.2, 0.1]], { clear: 0.012 }), propAct.home(at("webs/end"), "right", 0.6),
      bodySeen.apart(MOUTH, "leftWrist", [release, "webs/end"], { most: 0.05 }),
    ],
  });
}

/** Drawn off by the tip of its middle finger and laid on the bench. */
function gloveOff(): IStagedCase {
  return companyCase("wardrobe-glove-off", {
    seconds: 4.4, things: () => [glove("off")], tables: [workBench()],
    does: () => [
      ...shows("takes/end"),
      AutoMovieMotionHandling.pickUp({
        id: "takes", location: here(), from: at("shows/brought"), grip: gripOf({ on: onPart("glove", "glove/middleTipPull") }),
        support: null, arrives: 0.4, loads: 0.15, holds: at("puts/leaves"), closes: null, stance: UNSTATED, stays: 0,
        carry: propAct.comes(MOUTH, pastFingers(0.24), 0.7, propAct.within(20)),
      }),
      propAct.shapes("pinches", at("takes/contact"), "right", FINGERS.pinched, 0.15, at("puts/leaves")),
      propAct.puts({ id: "puts", from: at("takes/end"), thing: "glove", base: "glove/mouth", on: workBench.spot(-0.2, 0.45), hold: propAct.within(15), arrives: 0.8, clear: 0, returns: { arrives: 0.6 }, through: [propAct.comes(MOUTH, outAt({ x: -0.2, y: workBench.TOP + 0.12, z: 0.43 }, AXES.ahead, AXES.down), 0.4, propAct.within(25))] }),
      bodySeen.apart(MOUTH, "leftWrist", "takes/end", { least: limbs.metre(0.18) }),
    ],
  });
}

/** Metres of the belt, and those round the waist from side to side and from front to back. */
const BELT = { width: 0.035, length: 1, breadth: 0.33, depth: 0.24 } as const;

/** The belt hangs from its buckle before the waist, or lies round it. Its end goes to the right first. */
function band(way: "on" | "off") {
  const waist = onPart("a", "abdomen");
  const size = { id: "belt", width: BELT.width, length: BELT.length, matter: "leather", sites: { buckle: [4, 0], tip: [4, 8] } } as const;
  if (way === "on") return softThing.cloth({ ...size, in: outAt({ x: 0, y: 0.02, z: 0 }, AXES.up, { x: 0.62, y: 0, z: -0.78 }, waist), at: { x: 0, y: 0, z: BELT.length / 2 } });
  const [a, b] = [BELT.breadth / 2, BELT.depth / 2];
  // The first approximation of Ramanujan for the way round an oval.
  const round: number = Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));
  return softThing.cloth({
    ...size, in: waist, at: ORIGIN,
    // The first axis of the front of the waist runs to the right, the second one ahead and the last one up. The end lies over the begin.
    begins: (across, along) => {
      const [angle, wider] = [(2 * Math.PI * along) / round, 1 + (0.06 * along) / BELT.length];
      return { x: a * wider * AutoMovieGeometryMath.sin(angle), y: 0.015 - b + b * wider * AutoMovieGeometryMath.cos(angle), z: across - BELT.width / 2 };
    },
  });
}

/** The right hand brings the end of the belt from the hip behind the back, the left one brings it round to the buckle, and both close it. */
function belt(way: "on" | "off"): IStagedCase {
  // The front of the trunk looks ahead with its first axis to the right, and the back has it to the left.
  const on = (side: AutoMovieBodySide, site: string, x: number) => [`${side}IndexPad`, facing(shifted(onPart("a", site), { x, y: 0.02 })), tilted(70)] as const;
  const front = (left: number, right: number) => [on("left", "abdomen", left), on("right", "abdomen", right)];
  const row = [
    [on("left", "abdomen", -0.06), on("right", "rightHip", 0)], [on("left", "lowerBack", 0.04), on("right", "lowerBack", -0.04)], front(-0.1, 0.05), front(-0.04, 0.12), front(-0.02, 0.03), front(-0.03, 0.14),
  ];
  const seconds: readonly number[] = way === "on" ? [0.6, 0.6, 0.8, 0.5, 0.5, 0.5] : [0.6, 0.5, 0.5, 0.5, 0.8, 0.6];
  const [first, ...others] = (way === "on" ? row : [...row].reverse()).map((meets, index): handCase.IStroke => ({ arrives: seconds[index]!, lasts: 0.1, hands: onSides({ fingers: FINGERS.pinched }), meets }));
  const [behind, before] = way === "on" ? ["gesture/stroke1", "gesture/stroke2"] : ["gesture/stroke4", "gesture/stroke3"];
  const [tip, buckled] = [onPart("belt", "tip"), shifted(onPart("a", "abdomen"), { y: 0.02 })];
  const [changes, last] = [at(behind!, 0.05), at("gesture/stroke5")];
  const has = (side: AutoMovieBodySide, from: IAutoMovieInstantReference, until: IAutoMovieInstantReference | null, closes: number = 0.05) =>
    propAct.joins(`${side} hand has the end`, from, { a: tip, b: onPart("a", `${side}IndexPad`), hold: propAct.ANYHOW, closes }, until);
  const closed = (from: IAutoMovieInstantReference, until: IAutoMovieInstantReference | null) =>
    propAct.joins("belt is closed", from, { a: tip, b: shifted(buckled, { x: 0.1, y: 0.01 }), hold: propAct.ANYHOW, closes: 0.1 }, until);
  const buckle = (until: IAutoMovieInstantReference | null) => propAct.joins("buckle stays", STAGE_START, { a: onPart("belt", "buckle"), b: buckled, hold: propAct.ANYHOW }, until);
  const led = way === "on"
    ? [buckle(null), has("right", STAGE_START, changes, 0.4), has("left", changes, last), closed(last, null)]
    : [buckle(last), closed(STAGE_START, at("gesture/stroke0")), has("left", at("gesture/stroke0"), changes, 0.1), has("right", changes, null)];
  return goesOn(`wardrobe-belt-${way}`, handCase(`wardrobe-belt-${way}`, {
    strokes: [first!, ...others], back: 0.6,
    also: SIDES.flatMap((side) => [bodySeen.past(`${side}Palm`, "sternum", AXES.back, behind!, { least: limbs.arm(0.17) }), bodySeen.past(`${side}Palm`, "abdomen", AXES.ahead, before!, { least: 0 })]),
  }), { seconds: 0, boxes: [band(way)], does: () => led });
}

/** Its straps stand 12 centimetres off the panel. */
function pack() {
  return partModel("pack", AutoMovieArchetypeBag.part({ kind: "backpack", wear: { strapClearance: 0.12 }, width: 0.3, height: 0.42, depth: 0.14, handleDiameter: 0.025, kg: 3.8 }));
}

/** A place that the back panel faces, so many arms from the joint of the chest, with the top of the pack up. */
function panelAt(x: number, z: number): IAutoMovieFrameOffset {
  return outAt(limbs.arms({ x, y: 0, z }), AXES.back, AXES.down, onPart("a", "chest"));
}

const ON_BACK: IAutoMovieFrameOffset = panelAt(0, -0.23);
const HANDLE = { on: onPart("pack", "grip"), radius: 0.0125 } as const;

const TILT = bounded(45);
const THREADED: IAutoMovieDirections = { turnX: TILT, turnY: TILT, turnZ: OPEN };

/** The hand goes through a strap from the middle of the pack outward, or back in. */
function arm(id: string, from: IAutoMovieInstantReference, side: AutoMovieBodySide, way: "in" | "out"): readonly IAutoMovieStagingGroup[] {
  const opening = (metres: number) => shifted(onPart("pack", `${side}StrapMouth`), { z: metres });
  const [inside, outside] = [opening(-0.06), opening(0.14)];
  return [propAct.leads(id, from, onPart("a", `${side}Palm`), way === "in" ? [[inside, 0.5], [outside, 0.6]] : [[outside, 0.6], [inside, 0.6]], THREADED)];
}

/** Swung behind the back by its handle in the left hand. The right arm goes through first, and then both hands take the straps. */
function packOn(): IStagedCase {
  return companyCase("wardrobe-backpack-on", {
    seconds: 7.8, things: () => [inHand.loose(pack())],
    does: () => [
      inHand.holds("pack", barGrip.join("left", HANDLE), at("puts/leaves")), propAct.shapes("grips", STAGE_START, "left", barGrip.closed(HANDLE.radius), 0.2, at("puts/leaves")),
      propAct.puts({
        id: "puts", from: BEGIN, thing: "pack", on: ON_BACK, base: "wear", arrives: 0.6, clear: 0.1, releases: 1.4, returns: null,
        through: [propAct.comes(onPart("pack", "wear"), facing(panelAt(-0.17, -0.61)), 1, propAct.within(25))],
      }),
      ...arm("right arm", at("puts/contact"), "right", "in"), propAct.home(at("right arm/arrival1"), "right", 0.4), ...arm("left arm", at("puts/leaves"), "left", "in"), propAct.home(at("left arm/arrival1"), "left", 0.4),
      ...SIDES.flatMap((side) => propAct.steadies(`${side} strap`, side, at("left arm/arrival1", 0.5), barGrip.join(side, { on: onPart("pack", `${side}StrapGrip`), radius: 0.01 }), 0.5, at("left arm/arrival1", 1.8))),
      bodySeen.past(onPart("pack", "wear"), "sternum", AXES.back, ["puts/contact", "left arm/arrival1"], { least: limbs.metre(0.05) }),
    ],
  });
}

/** The left arm leaves its strap and takes the handle, then the right one leaves, and the pack comes round to the bench. */
function packOff(): IStagedCase {
  return companyCase("wardrobe-backpack-off", {
    seconds: 6.6, things: () => [inHand.loose(pack())], tables: [workBench()],
    does: () => [
      propAct.joins("pack worn", STAGE_START, { a: onPart("pack", "wear"), b: facing(ON_BACK) }, at("takes/lifts")), ...arm("left arm", BEGIN, "left", "out"),
      propAct.takes({
        id: "takes", from: at("left arm/arrival1"), thing: "pack", grip: propAct.worked(barGrip.join("left", HANDLE)), lies: null, arrives: 0.7, loads: 1.25, closes: { side: "left", radius: HANDLE.radius, ...propAct.WHOLE_HAND }, holds: at("puts/leaves"),
        carry: propAct.comes(onPart("pack", "wear"), facing(panelAt(0.43, 0.17)), 0.9, propAct.within(40)),
      }),
      ...arm("right arm", at("takes/contact"), "right", "out"), propAct.home(at("right arm/arrival1"), "right", 0.6),
      propAct.puts({ id: "puts", from: at("takes/end"), thing: "pack", on: workBench.spot(0.1, 0.5), hold: propAct.nearly(3), arrives: 0.8, clear: 0.05, returns: { side: "left", arrives: 0.6 } }),
      bodySeen.past(onPart("pack", "grip"), "sternum", AXES.ahead, "puts/contact", { least: limbs.metre(0.2) }),
    ],
  });
}

/** Two loops stand over its open top, and the upper one goes over a shoulder. */
function tote() {
  return partModel("bag", AutoMovieArchetypeBag.part({ kind: "tote", width: 0.34, height: 0.32, depth: 0.16, handleDrop: 0.18, strapDrop: 0.58, handleDiameter: 0.025, kg: 1.6 }));
}

const STRAP = { on: onPart("bag", "strapGrip"), radius: 0.0125 } as const;
type Slung = "shoulder" | "crossbody";

/** The top of the strap on the left shoulder and metres above it, along the side of the body or across it. The strap faces the place, so the place looks down. */
function onShoulder(style: Slung, above: number = 0): IAutoMovieFrameOffset {
  return outAt({ x: 0, y: 0.013 + above, z: 0 }, AXES.down, style === "shoulder" ? AXES.left : { x: -0.6, y: 0, z: 0.8 }, onPart("a", "leftShoulderTop"));
}

/** Where the strap passes on its way, before the shoulder or over the head. */
function over(style: Slung): propAct.IStop[0] {
  const place = limbs.arms(style === "shoulder" ? { x: 0.17, y: 0.43, z: 0.52 } : { x: 0, y: 1.04, z: 0.09 });
  return facing(outAt(place, AXES.down, style === "shoulder" ? AXES.left : { x: -0.6, y: 0, z: 0.8 }, onPart("a", "chest")));
}

/** The right hand takes the strap, which is then led over its place. */
function lifts(style: Slung, lies: IAutoMovieFrameOffset | null): IAutoMovieStagingGroup {
  return propAct.takes({
    id: "takes", from: BEGIN, thing: "bag", grip: propAct.worked(barGrip.join("right", STRAP)), lies, arrives: 0.6, closes: { ...propAct.WHOLE_HAND, radius: STRAP.radius }, holds: at("puts/leaves"),
    carry: propAct.comes(onPart("bag", "strapGrip"), over(style), 1, propAct.within(25)),
  });
}

function bagOn(style: Slung): IStagedCase {
  return companyCase(`wardrobe-bag-${style}-on`, {
    seconds: 4, things: () => [inHand.lying(tote(), { at: workBench.place(-0.05, 0.5) })], tables: [workBench()],
    does: () => [
      lifts(style, workBench.spot(-0.05, 0.5)),
      propAct.puts({ id: "puts", from: at("takes/end"), thing: "bag", on: onShoulder(style), base: "strapGrip", arrives: 0.2, clear: 0, returns: { arrives: 0.6 }, through: [propAct.comes(onPart("bag", "strapGrip"), facing(onShoulder(style, 0.06)), 0.5, propAct.within(20))] }),
      bodySeen.apart(onPart("bag", "strapGrip"), "leftShoulderTop", ["puts/contact", "puts/end"], { most: 0.03 }), ...(style === "shoulder" ? [] : [bodySeen.past(onPart("bag", "strapGrip"), "crown", AXES.up, "takes/end", { least: 0 })]),
    ],
  });
}

function bagOff(style: Slung): IStagedCase {
  return companyCase(`wardrobe-bag-${style}-off`, {
    seconds: 4, things: () => [inHand.loose(tote())], tables: [workBench()],
    does: () => [
      propAct.joins("bag worn", STAGE_START, { a: onPart("bag", "strapGrip"), b: facing(onShoulder(style)) }, at("takes/lifts")), lifts(style, null),
      propAct.puts({ id: "puts", from: at("takes/end"), thing: "bag", on: workBench.spot(-0.05, 0.5), hold: propAct.nearly(3), arrives: 1, clear: 0.06, returns: { arrives: 0.6 } }),
      bodySeen.past(onPart("bag", "strapGrip"), "sternum", AXES.ahead, "puts/end", { least: limbs.metre(0.2) }),
    ],
  });
}
