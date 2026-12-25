import type { AutoMovieBodySide, IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

import { OPEN } from "../../../internal/statement/OPEN";
import { ZERO } from "../../../internal/statement/ZERO";
import { bounded } from "../../../internal/statement/bounded";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { after } from "../../../internal/statement/after";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { outOf } from "../../../internal/whole-body/outOf";
import { v } from "../../../internal/statement/v";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { ballAct } from "./ballAct";
import { bodySeen as seen } from "./bodySeen";
import { bodyWish } from "./bodyWish";
import { companyCase } from "./companyCase";
import { dribbles } from "./dribbles";
import { footing } from "./footing";
import { hitAct } from "./hitAct";
import { jumpWay } from "./jumpWay";
import { limbs } from "./limbs";
import { metBy } from "./metBy";
import { propAct } from "./propAct";
import { setCase } from "./setCase";
import { strideWay } from "./strideWay";
import { HANGING } from "../../../internal/whole-body/HANGING";

/**
 * Volleyball, handball, football and basketball: a serve, a spike, a block, a dig, a set, a throw
 * at a goal, throw-ins, a bounce pass, a set shot and a dribble.
 *
 * The numbers are stated for the right hand and mirrored for the left one. Those of the body grow with whoever acts.
 */
export function teamBallCases(): readonly IStagedCase[] {
  return [
    ...SIDES.flatMap((side) => [bounced(side), served(side), spiked(side), thrownAtGoal(side)]), block(), authored(),
    ...(["dig", "volleyballReceive"] as const).map(dug), ...(["set", "volleyballSet"] as const).map(set),
    threwIn("throwIn", { speed: ballAct.aimedUp(8, 20) }, 20), threwIn("throwIn-ball", { target: worldAt(MATE), arrives: 0.9 }, 15), threwIn("throwIn-angle", { speed: ballAct.aimedUp(9, 30) }, 30),
    // A lob over a near opponent leaves at half a right angle.
    threwIn("throwIn-lob", { speed: ballAct.aimedUp(8.7, 45) }, 45), bouncePass(), setShot(),
  ];
}

function bounced(side: AutoMovieBodySide): IStagedCase {
  return companyCase(named("dribble", side), { seconds: dribbles.lasts(4), things: () => [ballAct.ball("basketball")], does: () => dribbles(side, 4) });
}

/** The other hand tosses the ball up, and the open palm drives it ahead from over the head. */
function served(side: AutoMovieBodySide): IStagedCase {
  const { place, other } = sidedOf(side);
  const meets: IAutoMovieVector3 = place(0.2, 2.05, 0.38);
  return companyCase(named("volleyballServe", side), {
    seconds: 3.2, things: () => [ballAct.ball("volleyball")],
    does: () => [
      ...ballAct.throws({
        id: "toss", kind: "volleyball", hands: [{ side: other, lies: v(0, -1, 0), shape: "cupped" }], release: place(0.02, 1.55, 0.45), back: place(-0.05, -0.45, -0.1), leaves: { target: bodyWish.spot("a", meets), arrives: 0.55 }, preparation: 0.6, delivery: 0.3,
      }),
      { ...after("drops", at("toss/release"), 0.55 - DRIVES), location: here() },
      ...overhead(side, { meets, toward: v(0, 0.15, 0.99), leaves: 14, through: place(0, 1.1, 0.5), waits: false, preparation: at("drops"), delivery: at("toss/arrival") }), GROUND,
    ],
  });
}

/** Up in the air the palm drives the ball down over the net. */
function spiked(side: AutoMovieBodySide): IStagedCase {
  const { place } = sidedOf(side);
  return companyCase(named("volleyballSpike", side), {
    seconds: 3.2, persons: [{ id: "a", moves: true }], things: () => [ballAct.ball("volleyball")],
    does: () => [
      jumpWay({ flight: 0.5 }),
      ...overhead(side, { meets: place(0.2, 2.3, 0.42), toward: v(0, -0.45, 0.89), leaves: 15, through: place(0.02, 1.55, 0.55), waits: true, preparation: at("goes/takeoff"), delivery: at("goes/air") }),
      seen.moved(onPart("a"), "goes/still", "hit/contact", { least: limbs.leg(0.216) }, AXES.up), seen.moved(`${side}Palm`, "hit/contact", "hit/finish", { most: limbs.arm(-0.345) }, AXES.up), GROUND,
    ],
  });
}

/** What a serve and a spike share: the elbow is high at the turn, and the chest comes round. */
function overhead(side: AutoMovieBodySide, { meets, toward, leaves, through, ...way }: Pick<hitAct.IHit, "meets" | "toward" | "leaves" | "through" | "waits" | "preparation" | "delivery">): readonly IAutoMovieStagingStatement[] {
  const { place, turned, other } = sidedOf(side);
  const palm = `${side}Palm`;
  return [
    ...hitAct.hits({
      ...way, end: onPart("a", palm), striker: { bodies: ["a"] }, struck: { body: "ball", frame: BALL, radius: ballAct.RADIUS.volleyball }, meets, toward, leaves, through, back: { ...place(0.28, 0, -0.18), y: meets.y - 0.35 },
      chest: [turned(-40), turned(5), turned(25)], returns: [ballAct.hangs("a", side, 0)],
    }),
    bodyWish.looks("the palm looks ahead", "a", palm, { at: at("hit/contact"), from: at("hit/turn") }, toward),
    seen.past(palm, "crown", AXES.up, "hit/contact", { least: limbs.metre(0.05) }), seen.past(palm, `${side}UpperArm`, AXES.ahead, "hit/contact", { least: 0 }), seen.past(`${other}UpperArm`, `${side}UpperArm`, AXES.ahead, "hit/turn", { least: limbs.leg(0.054) }),
  ];
}

/** A step of the other foot, and the ball goes to a corner of the goal. */
function thrownAtGoal(side: AutoMovieBodySide): IStagedCase {
  const { place, turned, other } = sidedOf(side);
  const goal: IAutoMovieVector3 = place(-0.8, 1.6, 7);
  return companyCase(named("handballThrow", side), {
    seconds: 3.4, persons: [{ id: "a", moves: true }], things: () => [ballAct.ball("handball")],
    does: () => [
      strideWay({ side: other, to: limbs.metres({ z: 0.5 }) }),
      ...ballAct.throws({
        kind: "handball", hands: [{ side, lies: place(-0.05, -0.3, -1) }], release: place(0.25, 1.8, 0.72), back: place(-0.12, -0.12, -0.74), leaves: { target: worldAt(goal), arrives: 0.5 }, preparation: at("goes/plants"), delivery: 0.22, chest: [turned(-45), turned(12)], returns: 0.35,
      }),
      seen.past(`${side}Hand`, `${side}UpperArm`, AXES.ahead, "throw/turn", { most: 0 }), seen.past(`${other}UpperArm`, `${side}UpperArm`, AXES.ahead, "throw/turn", { least: limbs.leg(0.054) }), GROUND,
    ],
  });
}

/** Both palms go up over the net in a jump and look ahead and a little down. */
function block(): IStagedCase {
  return companyCase("sport-ball-volleyballBlock", {
    seconds: 3.2, persons: [{ id: "a", moves: true }],
    does: () => [
      jumpWay({ flight: 0.5 }),
      ...SIDES.flatMap((side) => {
        const { place } = sidedOf(side);
        const palm = `${side}Palm`;
        return [
          propAct.shapes(`the ${side} fingers spread`, at("goes/still"), side, FINGERS.five, 0.5, null),
          bodyWish.goes(`the ${side} hand waits`, "a", palm, { at: at("goes/low"), from: at("goes/still") }, { ...place(0.25, 1.3, 0.35) }), bodyWish.goes(`the ${side} hand is over the net`, "a", palm, { at: at("goes/air"), from: at("goes/low") }, place(0.16, 2.27, 0.3)),
          bodyWish.looks(`the ${side} palm looks ahead`, "a", palm, { at: at("goes/air"), from: at("goes/low") }, v(0, -0.3, 0.95)), propAct.passes(`the ${side} hand hangs`, at("goes/land"), [ballAct.hangs("a", side, 0, 0.7)]),
          seen.past(palm, "crown", AXES.up, "goes/air", { least: limbs.metre(0.15) }), seen.past(palm, `${side}UpperArm`, AXES.ahead, "goes/air", { least: 0 }),
        ];
      }),
    ],
  });
}

/** The author states the seconds of each beat and arms with fists that go up steeply. */
function authored(): IStagedCase {
  const [low, high] = [{ hips: limbs.legs({ y: -0.086, z: -0.054 }), chest: { z: 0 }, arms: [45, 105] }, { hips: {}, arms: [155, 5] }] as const;
  return setCase("sport-ball-authored", {
    fingers: FINGERS.fist, balanced: [{ bodies: ["a"], from: "begin", to: null }],
    positions: [
      { ...low, name: "ready", arrives: 0.4 }, { ...low, name: "strokeStart", arrives: 0.05 }, { ...high, name: "stroke", arrives: 0.15 }, { ...high, name: "strokeEnd", arrives: 0.2 }, { ...high, name: "relax", arrives: 0.1 },
      { name: "home", arrives: 0.6, hips: {}, arms: HANGING },
    ],
    contacts: SIDES.flatMap((side) => FOOT_PARTS.map((part) => footing(`${side}${part}`, {}, { from: "begin", to: null, sets: null }))),
    also: SIDES.flatMap((side) => [seen.past(`${side}Hand`, "crown", AXES.up, "set/stroke", { least: 0 }), seen.past(`${side}Hand`, `${side}UpperArm`, AXES.ahead, "set/stroke", { least: 0 })]),
  });
}

/** The ball falls on both forearms, which lie side by side, and the legs send it up again. */
function dug(name: string): IStagedCase {
  const meets: bodyWish.IPlace = { ...v(0, 1, 0.6), by: "scene" };
  const contact = at("hit/contact");
  return companyCase(`sport-ball-${name}`, {
    seconds: 3, things: () => [ballAct.coming("volleyball", meets, v(0, -4, -3), COMES)],
    does: () => [
      ...hitAct.hits({
        end: middleOf(["leftPalm", "rightPalm", "leftElbow", "rightElbow"]), striker: { bodies: ["a"] }, struck: { body: "ball", frame: BALL, radius: ballAct.RADIUS.volleyball + 0.035 }, meets, normal: RISES, toward: RISES, waits: false,
        back: v(0, 0.76, 0.42), through: v(0, 1, 0.52), leaves: 5.5, preparation: 0.55, delivery: COMES - 0.85, finish: 0.3, returns: SIDES.map((side) => ballAct.hangs("a", side, 0)),
      }),
      AutoMovieMotionContact.hold({ id: "the palms meet", location: here(), from: at(STAGE_START.id, 0.3), arrives: 0.5, a: onPart("a", "rightPalm"), b: facing(onPart("a", "leftPalm")), hold: MEET, lasts: at("hit/finish"), stance: UNSTATED }), ...sinks(-0.17, -0.16),
      ...SIDES.flatMap((side) => [
        bodyWish.bends(`the ${side} arm is long`, "a", `${side}LowerArm`, { at: contact, from: at("hit/turn") }, 5),
        // The forearms fall ahead by 10 to 60 degrees.
        seen.leans(`${side}LowerArm`, `${side}Hand`, v(0, -1, 0), "hit/contact", { least: 30, most: 80 }), seen.moved(`${side}Hand`, "hit/turn", "hit/contact", { least: limbs.arm(0.087) }, AXES.up),
      ]),
      seen.apart("leftPalm", "rightPalm", "hit/contact", { most: limbs.arm(0.103) }), GROUND,
    ],
  });
}

/** The ball sinks between the hands over the forehead, and arms and legs send it high. */
function set(name: string): IStagedCase {
  const meets: bodyWish.IPlace = { ...v(0, 1.88, 0.25), by: "scene" };
  const [far, r] = [0.65, ballAct.RADIUS.volleyball];
  return companyCase(`sport-ball-${name}`, {
    seconds: 3, things: () => [ballAct.coming("volleyball", meets, v(0, -3, -1.5), COMES)],
    does: () => [
      ...hitAct.hits({
        end: middleOf(["leftPalm", "rightPalm"]), striker: { bodies: ["a"] }, struck: { body: "ball", frame: BALL, radius: r * Math.sqrt(1 - far * far) }, meets, normal: v(0, 0.8, 0.6), toward: v(0, 0.95, 0.31), waits: false,
        back: v(0, 1.7, 0.16), through: v(0, 1.98, 0.32), leaves: 5.5, preparation: 0.6, delivery: COMES - 0.9, finish: 0.25, returns: SIDES.map((side) => ballAct.hangs("a", side, 0)),
      }),
      ...sinks(-0.1, -0.05), seen.apart("leftPalm", "rightPalm", "hit/contact", { least: limbs.arm(0.173), most: limbs.arm(0.379) }),
      ...SIDES.flatMap((side) => {
        const { out, place } = sidedOf(side);
        const palm = `${side}Palm`;
        return [
          propAct.shapes(`the ${side} fingers round`, at(STAGE_START.id, 0.3), side, FINGERS.cupped, 0.4, null), bodyWish.looks(`the ${side} palm looks at the ball`, "a", palm, { at: at("hit/contact"), from: at("hit/turn") }, place(-far, 0.6, 0.46)),
          bodyWish.goes(`the ${side} hand lies at its side`, "a", palm, { at: at("hit/contact"), from: at("hit/turn") }, { x: out * far * r }),
          seen.past(palm, "crown", AXES.up, "hit/contact", { least: 0 }), seen.past(`${side}MiddleTip`, `${side}Hand`, AXES.up, "hit/contact", { least: 0 }), seen.past(palm, `${side}UpperArm`, AXES.ahead, "hit/contact", { least: 0 }),
        ];
      }),
      GROUND,
    ],
  });
}

/** Both hands bring the ball from behind the head over it, and both feet stay. */
function threwIn(name: string, leaves: ballAct.IThrow["leaves"], degrees: number): IStagedCase {
  return companyCase(`sport-ball-${name}`, {
    seconds: 3, things: () => [ballAct.ball("football")],
    does: () => [
      ...ballAct.throws({ kind: "football", hands: [{ side: "left", lies: v(0.85, -0.1, -0.7) }, { side: "right", lies: v(-0.85, -0.1, -0.7) }], release: v(0, 2, 0.28), back: v(0, -0.26, -0.46), leaves, preparation: 0.7, delivery: 0.26, finish: 0.3 }),
      bodyWish.goes("the trunk goes back", "a", "chest", { at: at("throw/turn"), from: at(STAGE_START.id, 0.3) }, { z: -0.1 }), bodyWish.goes("the trunk comes", "a", "chest", { at: at("throw/release"), from: at("throw/turn") }, { z: 0.1 }),
      seen.moved("head", "throw/turn", "throw/release", { least: limbs.leg(0.108) }, AXES.ahead), ...ballAct.rises("throw", degrees),
      ...SIDES.flatMap((side) => [seen.past(`${side}Hand`, "head", AXES.ahead, "throw/turn", { most: 0 }), seen.past(`${side}Hand`, "crown", AXES.up, "throw/release", { least: 0 })]), GROUND,
    ],
  });
}

/** Both hands push the ball from the belly to the ground, whence it springs up to a partner. */
function bouncePass(): IStagedCase {
  return companyCase("sport-ball-bouncePass", {
    seconds: 2.4, things: () => [ballAct.ball("basketball")],
    does: () => [
      ...ballAct.throws({
        kind: "basketball", hands: ballAct.PUSHES, release: v(0, 1.05, 0.5), back: v(0, 0.1, -0.26), leaves: { target: worldAt(v(0, ballAct.RADIUS.basketball, 2.5)), arrives: 0.45 }, preparation: 0.55, delivery: 0.2, finish: 0.3,
      }),
      { ...after("up again", at("throw/arrival"), 0.2), location: here() }, seen.moved(BALL, "throw/turn", "throw/release", { least: limbs.metre(0.1) }, AXES.ahead), seen.moved(BALL, "throw/arrival", "up again", { least: limbs.metre(0.1) }, AXES.up), GROUND,
    ],
  });
}

/** The knees bend and stretch, and one hand sends the ball over the rim while the other one guides it. */
function setShot(): IStagedCase {
  return companyCase("sport-ball-setShot", {
    seconds: 3.4, things: () => [ballAct.ball("basketball")],
    does: () => [
      ...ballAct.throws({
        kind: "basketball", hands: [{ side: "right", lies: v(-0.1, -0.6, -0.8) }], guides: [{ side: "left", lies: v(1, 0, -0.1), lets: 0.22 }], release: v(-0.08, 2.05, 0.34), back: v(0.02, -0.6, -0.02), leaves: { target: worldAt(v(0, 3.05, 4)), arrives: 1 },
        preparation: 0.7, delivery: 0.3,
      }),
      bodyWish.goes("the hips sink", "a", undefined, { at: at("throw/turn"), from: at(STAGE_START.id, 0.3) }, { y: 0.8, z: -0.09 }), bodyWish.goes("the hips rise", "a", undefined, { at: at("throw/release"), from: at("throw/turn") }, { y: limbs.HIPS, z: 0.01 }),
      seen.moved("hips", STAGE_START.id, "throw/turn", { most: limbs.leg(-0.087) }, AXES.up), seen.past("rightHand", "crown", AXES.up, "throw/release", { least: 0 }), GROUND,
    ],
  });
}

/** The hips go down and back before a ball from above, and come up with it. */
function sinks(y: number, z: number): readonly IAutoMovieStagingStatement[] {
  return [
    bodyWish.goes("the hips sink", "a", undefined, { at: at("hit/turn"), from: at(STAGE_START.id, 0.3) }, { y: limbs.HIPS + y, z }), bodyWish.goes("the hips rise", "a", undefined, { at: at("hit/contact"), from: at("hit/turn") }, { y: limbs.HIPS + y / 2, z: z / 2 }),
    bodyWish.goes("the hips are up", "a", undefined, { at: at("hit/end"), from: at("hit/contact") }, { y: limbs.HIPS, z: 0 }), seen.moved("hips", STAGE_START.id, "hit/turn", { most: limbs.metre(y + 0.04) }, AXES.up),
  ];
}

/** The middle of some parts. */
function middleOf(parts: readonly string[]): IAutoMovieFrameReference {
  return { type: "between", members: parts.map((part) => ({ frame: onPart("a", part), weight: 1 })) };
}

/** Numbers for one hand: `place` counts to its own side, and `turned` to the left for the right hand. */
function sidedOf(side: AutoMovieBodySide) {
  const out: number = outOf(side);
  return { out, other: otherOf(side), place: (x: number, y: number, z: number): IAutoMovieVector3 => v(x * out, y, z), turned: (degrees: number): number => -out * degrees };
}

function named(kind: string, side: AutoMovieBodySide): string {
  return `sport-ball-${kind}${side === "left" ? "-left" : ""}`;
}

const BALL = onPart("ball", "grip");
const GROUND = metBy(["ball"], ["ground"], { type: "solid" });

/** Where a throw-in goes. */
const MATE: IAutoMovieVector3 = v(0, 1.3, 8);

/** Up and ahead, where a dug ball goes. */
const RISES: IAutoMovieVector3 = v(0, 0.8, 0.6);

/** Seconds from the turn of the arm to a served ball, and until a ball from above is there. */
const DRIVES: number = 0.24;
const COMES: number = 1.1;

const SOME = bounded(25);
const MEET: IAutoMovieDirections = { x: ZERO, y: ZERO, z: ZERO, turnX: SOME, turnY: OPEN, turnZ: SOME };
