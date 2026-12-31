import type { AutoMovieBodySide, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { held } from "../../../internal/statement/held";
import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { beat } from "../../../internal/whole-body/beat";
import { tilted } from "../../../internal/whole-body/tilted";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import { AutoMovieMotionForce } from "../../../primitives/outside/AutoMovieMotionForce";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionReaction } from "../../../templates/expression/reaction/AutoMovieMotionReaction";
import { AutoMovieMotionFloor } from "../../../templates/locomotion/floor/AutoMovieMotionFloor";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { outOf } from "../../../internal/whole-body/outOf";
import { underFeet } from "../../../internal/whole-body/underFeet";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { AXES } from "./AXES";
import { BREATH_FACES } from "./BREATH_FACES";
import { GROUND_TOP } from "./GROUND_TOP";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { footing } from "./footing";
import { limbs } from "./limbs";
import { promised } from "./promised";
import { signCase } from "./signCase";
import { standsStill } from "./standsStill";
import { tumbleWay } from "./tumbleWay";
import { ON_FACE } from "./ON_FACE";
import { propAct } from "./propAct";

type IContact = AutoMovieMotionPassage.ICourse.IContact;

/**
 * A person gives way to a fright, a push, a grab or a slap, ducks, dives for cover, is knocked down
 * and gets up, or is thrown over somebody else's hip.
 *
 * All lengths, degrees and seconds are chosen.
 */
export function reactionCases(): readonly IStagedCase[] {
  return [
    ...THREATS.flatMap(([label, away]) => [
      gives(`reaction-flinch-${label}`, "flinch", away),
      // Half as startled, the body goes half as far.
      gives(`reaction-flinch-slight-${label}`, "flinch", away, 0.5),
      staggers(`reaction-stagger-${label}`, away, [{ side: "right", goes: 0.28, until: "caught1" }, { side: "left", goes: 0.5, until: null }, { side: "right", goes: 0.5, until: null }]),
      staggers(`reaction-shoved-${label}`, away),
      // The trunk follows the hand that has it.
      gives(`reaction-grabbed-${label}`, "pulled", { x: -away.x, y: 0, z: -away.z }),
    ]),
    ...SIDES.flatMap((side) => [turnsHead(`reaction-give-head-toward-${side}`, side), turnsHead(`reaction-give-head-away-${side}`, otherOf(side)), turnsHead(`reaction-slapped-${side}`, otherOf(side), true)]),
    gives("reaction-give-trunk-ahead", "pulled", AXES.ahead), gives("reaction-give-trunk-back", "pulled", AXES.back), gives("reaction-duck", "duck", AXES.ahead), gives("reaction-brace", "brace", AXES.ahead),
    gives("reaction-balance-recovery", "rocked", AXES.back), gives("reaction-perturbed", "rocked", AXES.ahead), falls("reaction-knockdown", "back"), falls("reaction-knockdown-gets-up", "back", true), falls("reaction-dive-for-cover", "front"), thrown(),
  ];
}

/** Where a threat comes from, and the way from it. The second one stands to the left. */
const THREATS: readonly (readonly [label: string, away: IAutoMovieVector3])[] = [["ahead", AXES.back], ["side", AXES.right]];

/** Seconds of standing before anything happens. */
const BEGIN: number = 0.3;
const START = { location: here(), from: at(STAGE_START.id, BEGIN), body: "a", stood: STAGE_START } as const;

/** One person alone, whom the acts bear. */
function alone(name: string, seconds: number, does: readonly IAutoMovieStagingStatement[]): IStagedCase {
  return companyCase(name, { seconds, persons: [{ id: "a", moves: true }], does: () => does });
}

/** What is seen of each way to give at its fullest, for a whole share: how far the hips go and sink, in legs, and degrees of the trunk. */
const SEEN = { flinch: [0.06, 0, 12], pulled: [0.06, 0, 14], duck: [-0.18, 0.38, 18], brace: [0.04, 0.11, 10], rocked: [0.07, 0.02, -6] } as const satisfies Record<AutoMovieMotionReaction.Name, readonly [goes: number, sinks: number, lean: number]>;

/** The body goes along a way over feet that stay, and comes back. */
function gives(name: string, how: AutoMovieMotionReaction.Name, way: IAutoMovieVector3, share: number = 1): IStagedCase {
  const [goes, sinks, lean] = SEEN[how].map((size) => size * share) as [number, number, number];
  return alone(name, BEGIN + 2.4, [
    AutoMovieMotionReaction.give({ ...START, id: "gives", how, way, share, notices: 0.16, chestAngle: 3, side: "left" }),
    bodySeen.moved("hips", STAGE_START.id, "gives/given", { least: limbs.leg(goes - NEAR), most: limbs.leg(goes + NEAR) }, way), bodySeen.moved("hips", STAGE_START.id, "gives/given", { least: limbs.leg(-sinks - NEAR), most: limbs.leg(-sinks + NEAR) }, AXES.up),
    promised("the chest leans", here(), at("gives/given"), { type: "angle", a: { type: "world" }, axisA: way, b: onPart("a", "chest"), axisB: AXES.up }, { least: 90 - lean - 4, most: 90 - lean + 4 }),
    ...(how === "flinch" ? SIDES.map((side) => bodySeen.apart(`${side}Palm`, `${side}Cheek`, "gives/given", { most: FIST + NEAR })) : how === "duck" ? SIDES.map((side) => bodySeen.apart(`${side}Palm`, `${side}ThighFront`, ["gives/given", "gives/leaves"], { most: limbs.arm(0.051) })) : []),
    ...["hips", "neck", "leftPalm", "rightPalm"].map((part) => bodySeen.moved(part, STAGE_START.id, "gives/end", { most: 0.03 })),
  ]);
}

/** Newton seconds of a flat hand on a cheek. */
const SLAP: number = 2;

/** The face goes to one side, and the crown with it, over a trunk that stays. Where it hurts, a hand that is not shown has struck the other cheek. */
function turnsHead(name: string, side: AutoMovieBodySide, hurts: boolean = false): IStagedCase {
  const sign: number = outOf(side);
  return signCase(name, "struckAside", { side, ...(hurts ? { face: BREATH_FACES.pain } : {}), also: [
    bodySeen.turned("head", { type: "world" }, "gesture/begin", { least: -3, most: 3 }), bodySeen.turned("head", { type: "world" }, "gesture/shown", { least: 24 * sign - 5, most: 24 * sign + 5 }), bodySeen.turned("head", { type: "world" }, "gesture/end", { least: -3, most: 3 }),
    bodySeen.moved("crown", "gesture/begin", "gesture/shown", { least: limbs.leg(0.011) }, AXES[side]), bodySeen.moved("hips", "gesture/begin", "gesture/shown", { most: limbs.leg(0.021) }),
    ...(hurts ? [AutoMovieMotionForce.jolt({ id: "slap", location: here(), from: at("gesture/begin"), at: onPart("a", `${otherOf(side)}Cheek`), in: { type: "world" }, impulse: { ...ORIGIN, x: SLAP * sign } })] : []),
  ] });
}

/** A step of a plain length, which the checks read again. */
type IPacedStep = AutoMovieMotionReaction.IStep & { readonly goes: number };

/** A push tips the body over its feet, which step after it, the right one first and the left one next, until they have it again. */
function staggers(name: string, away: IAutoMovieVector3, steps: readonly [IPacedStep, ...IPacedStep[]] = [{ side: "right", goes: 0.35, until: null }, { side: "left", goes: 0.35, until: null }]): IStagedCase {
  const ends: number = steps.at(-1)!.goes;
  return alone(name, BEGIN + 2.2, [
    AutoMovieMotionReaction.stagger({ ...START, id: "staggers", way: away, steps, opening: { right: "tipped", left: "caught0" }, notices: 0.16, tips: 0.18, swings: 0.13, settles: 0.6, tipShare: 0.25, lift: 0.05 }), bodySeen.moved("hips", STAGE_START.id, "staggers/tipped", { least: limbs.leg(0.022) }, away),
    ...["hips", "neck"].map((part) => bodySeen.moved(part, STAGE_START.id, "staggers/stands", { least: limbs.leg(ends - 0.08), most: limbs.leg(ends + 0.08) }, away)),
    ...SIDES.map((side) => bodySeen.past(`${side}Sole`, GROUND_TOP, AXES.up, "staggers/stands", { most: limbs.leg(0.01) })),
  ]);
}

/** Onto the seat and the back after a blow, or over knees and palms onto the front, and up again where it says so. */
function falls(name: string, onto: "back" | "front", rises: boolean = false): IStagedCase {
  const [lain, up] = [BEGIN + 1.8, 4] as const;
  const gone = at(STAGE_START.id, lain);
  const way: AutoMovieMotionReaction.IBackFall | AutoMovieMotionReaction.IFrontFall = onto === "back"
    ? { onto: "back", seated: 0.45, rolls: 0.2, supine: 0.2, rollLean: -45, seat: -0.54 }
    : { onto: "front", kneels: 0.4, braced: 0.2, prone: 0.2, kneelLean: 35, kneelHip: 35, braceLean: 65, braceElbow: 15, kneeAhead: 0.51, palmOut: 0.24, palmAhead: 1.15 };
  return alone(name, lain + (rises ? up : 0), [
    AutoMovieMotionReaction.fall({ ...START, id: "falls", ground: underFeet("a", STAGE_START), notices: 0.16, ...way, ...(rises ? { until: gone } : {}) }),
    ...(onto === "back" ? [
      bodySeen.past("neck", "hips", AXES.up, "falls/seated", { least: limbs.leg(0.269) }), ...SIDES.map((side) => bodySeen.past(`${side}Heel`, "hips", AXES.ahead, "falls/seated", { least: limbs.leg(0.108) })),
      // The head lies behind the seat, and the face looks up.
      bodySeen.past("head", "hips", AXES.back, "falls/supine", { least: limbs.leg(0.431) }), bodySeen.past("noseBridge", "headBack", AXES.up, "falls/supine", { least: limbs.leg(0.108) }),
    ] : [
      ...SIDES.map((side) => bodySeen.past(`${side}Palm`, GROUND_TOP, AXES.up, "falls/kneels", { least: limbs.arm(0.087) })), bodySeen.past("sternum", GROUND_TOP, AXES.up, "falls/braced", { least: limbs.leg(0.108) }),
      bodySeen.past("head", "hips", AXES.ahead, "falls/prone", { least: limbs.leg(0.431) }), bodySeen.past("headBack", "noseBridge", AXES.up, "falls/prone", { least: 0 }),
    ]),
    ...(rises ? [AutoMovieMotionFloor.up({ ...START, id: "rises", from: gone, off: "back", side: "right", ground: underFeet("a", STAGE_START), form: AutoMovieMotionFloor.FORM, still: 0.3 }), ...["hips", "neck"].map((part) => bodySeen.moved(part, STAGE_START.id, "rises/stands", { most: 0.05 }))] : []),
  ]);
}

/** A person who is drawn against the back of somebody bent goes over it, once round, onto the own back. */
function thrown(): IStagedCase {
  const [loads, over, falls, strikes, rests] = [0.3, 0.35, 0.25, 0.2, 0.5] as const;
  /** The hips some metres ahead of where they stood, and some legs up. A height that is not stated follows from what they lie on. */
  const hipsAt = (z: number, y?: number): IAutoMovieMotionPlacing => ({ frame: onPart("a"), in: held(onPart("a"), STAGE_START), place: { x: 0, z, ...(y === undefined ? {} : { y: limbs.leg(y) }) }, spread: { distance: 0.08, angle: 25 } });
  const [hips, chest] = [onPart("b"), onPart("b", "chest")];
  const lain = (part: string): IContact => ({ a: GROUND_TOP, b: onPart("a", part), hold: tilted(50), from: "struck", to: null, sets: "falls" });
  return companyCase("reaction-thrown", {
    seconds: BEGIN + loads + over + falls + strikes + rests + 0.8,
    // The back of the thrower is before the one who is thrown.
    persons: [{ id: "a", moves: true }, { id: "b", at: { x: 0, y: 0, z: 0.35 }, moves: true }],
    does: () => [
      AutoMovieMotionPassage.course({
        id: "set", location: here(), from: STAGE_START,
        beats: [
          beat("still", BEGIN), beat("loaded", loads, { root: hipsAt(0.02, 0.04), turns: tumbleWay.tips("still", "x", 40), sets: "still" }), beat("over", over, { root: hipsAt(0.4, 0.2), turns: tumbleWay.tips("loaded", "x", 130) }),
          beat("falls", falls, { root: hipsAt(0.95, -0.2), turns: tumbleWay.tips("over", "x", 210) }), beat("struck", strikes, { root: hipsAt(1.4), turns: tumbleWay.tips("falls", "x", 270) }), beat("lies", rests, { root: hipsAt(1.4) }),
        ],
        contacts: [
          ...SIDES.flatMap((side) => FOOT_PARTS.map((part) => footing(`${side}${part}`, {}, { from: "begin", to: part === "Heel" ? "still" : "loaded", sets: null }))),
          { a: onPart("b", "lowerBack"), b: onPart("a", "abdomen"), hold: { ...propAct.ANYHOW, ...ON_FACE }, from: "loaded", to: "over", sets: "still" },
          ...["seat", "lowerBack", "upperBack"].map(lain),
        ],
        balanced: [{ bodies: ["a"], from: "begin", to: "still" }],
      }),
      standsStill("b", here()),
      AutoMovieMotionReach.through({
        id: "bends", location: here(), from: STAGE_START,
        targets: [
          { end: chest, target: shifted(held(chest, STAGE_START), limbs.legs({ y: -0.26, z: 0.18 }, "b")), arrives: at("set/loaded"), stance: UNSTATED },
          { end: chest, target: shifted(held(chest, STAGE_START), limbs.legs({ y: -0.31, z: 0.22 }, "b")), arrives: at("set/over"), stance: UNSTATED }, { end: chest, target: held(chest, STAGE_START), arrives: at("set/lies"), stance: UNSTATED },
        ],
      }),
      bodySeen.past("leftSole", GROUND_TOP, AXES.up, "set/over", { least: limbs.leg(0.538) }), bodySeen.past("hips", hips, AXES.ahead, "set/lies", { least: limbs.metre(0.3) }),
      bodySeen.past("noseBridge", "headBack", AXES.up, "set/lies", { least: limbs.leg(0.054) }), bodySeen.moved(hips, STAGE_START.id, "set/lies", { most: limbs.metre(0.1) }),
    ],
  });
}

/** Metres or legs within which a part is where it is sent. */
const NEAR: number = 0.02;

/** Metres from the palm to the outside of a closed fist. */
const FIST: number = 0.045;
