import type { AutoMovieBodySide, IAutoMovieStagingStatement } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { gone } from "../../../internal/statement/gone";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { worldAt } from "../../../internal/test/staging/worldAt";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import type { AutoMovieMotionClosing } from "../../../primitives/closing/AutoMovieMotionClosing";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionGrappling } from "../../../templates/interaction/grappling/AutoMovieMotionGrappling";
import { AutoMovieMotionSocial } from "../../../templates/interaction/social/AutoMovieMotionSocial";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { AXES } from "./AXES";
import { BEGIN } from "./BEGIN";
import { bodySeen as seen } from "./bodySeen";
import { GROUND_TOP } from "./GROUND_TOP";
import type { IStagedCase } from "./IStagedCase";
import { companyCase } from "./companyCase";
import { goesHome } from "./goesHome";
import { graspOf } from "./graspOf";
import { gripOf } from "./gripOf";
import { handShown } from "./handShown";
import { hopping } from "./hopping";
import { knucklesOf } from "./knucklesOf";
import { laidOn } from "./laidOn";
import { limbs } from "./limbs";
import { palmsMeet } from "./palmsMeet";
import { standsUntil } from "./standsUntil";
import { tilted } from "../../../internal/whole-body/tilted";

/**
 * Greetings and games of two: a handshake of several beats, a dap, hooked little fingers with a
 * stamp, a hand that is kissed, two thumbs that wrestle and two chests that meet in a jump.
 *
 * All places, degrees and seconds are chosen.
 */
export function greetingGameCases(): readonly IStagedCase[] {
  return [
    secret("right"), secret("left"), dapped("right"), dapped("left"), hooked(), handKissed(), thumbs("right"), thumbs("left"), bumped(),
  ];
}

type IBeat = AutoMovieMotionSocial.ISecretHandshake.IBeat;

const PEOPLE = ["a", "b"] as const;
const FACING: readonly companyCase.IPerson[] = [{ id: "a" }, { id: "b", at: { x: 0, y: 0, z: 0.55 }, facing: 180 }];

/** The hands of both that go home. */
function homes(sides: readonly AutoMovieBodySide[], arrives: number): readonly AutoMovieMotionReach.IThrough.IPlace[] {
  return PEOPLE.flatMap((person) => sides.map((side) => goesHome({ person, side, arrives })));
}

function beaten(grip: IAutoMovieMotionJoin, arrives: number, stays: number = 0.1, more: Partial<Pick<IBeat, "loads" | "draws">> & { readonly closes?: AutoMovieMotionClosing.IGrasp } = {}): IBeat {
  const { closes = null, ...timed } = more;
  return { meets: [{ grip, closes }], arrives, loads: 0, stays, draws: [], pose: UNSTATED, ...timed };
}

function palms(side: AutoMovieBodySide, fingers: "against" | "along"): IAutoMovieMotionJoin {
  return palmsMeet(onPart("a", `${side}Palm`), onPart("b", `${side}Palm`), fingers);
}

function fists(side: AutoMovieBodySide): IAutoMovieMotionJoin {
  return { a: knucklesOf("a", side), b: facing(knucklesOf("b", side)), hold: tilted(20) };
}

/** Each hand takes a shape as soon as the beat before is over. */
function shapes(side: AutoMovieBodySide, shown: readonly (readonly [from: string, shape: handShown.IHand["shape"], arrives: number, lasts: number])[]): readonly IAutoMovieStagingStatement[] {
  return PEOPLE.flatMap((person) => shown.map(([from, shape, arrives, lasts], index) => handShown({ person, side, shape, id: `${person} shape${index}`, from: at(from), arrives, lasts })));
}

/** Beat after beat with the same hand. The left hands also spread their fingers and snap them, which touches nobody. */
function secret(side: AutoMovieBodySide): IStagedCase {
  const right: boolean = side === "right";
  const first: readonly [IBeat, ...IBeat[]] = right ? [
    beaten(palms(side, "along"), 0.6), beaten(laidOn(["a", "rightHandBack"], ["b", "rightHandBack"]), 0.25), beaten(fists(side), 0.25),
    beaten(palms(side, "against"), 0.25, 0.2, { loads: 0.1, closes: graspOf({ side, on: "b", open: "flat" }) }),
    // A beat of their own: the second pats the first on the shoulder.
    beaten(laidOn(["b", "rightPalm"], ["a", "rightShoulderTop"]), 0.3),
  ] : [beaten(fists(side), 0.6), beaten(palms(side, "against"), 0.5), beaten(laidOn(["a", "leftElbow"], ["b", "leftElbow"], { tilt: 60 }), 0.3)];
  const seconds: number = first.reduce((sum, { arrives, stays }) => sum + Number(arrives) + Number(stays), 0);
  return companyCase(`social-act-secret-handshake${right ? "" : "-left"}`, {
    seconds: 0.3 + seconds + (right ? 0 : 0.5) + 0.6 + 0.3, persons: FACING,
    does: () => [
      AutoMovieMotionSocial.secretHandshake({ id: "greets", location: here(), from: BEGIN, beats: first, stance: UNSTATED, returns: homes([side], 0.6) }),
      ...(right ? shapes(side, [["greets/begin", "flat", 0.4, 0.5], ["greets/leaves1", "fist", 0.2, 0.1]])
        // The snap closes the thumb on a finger first and lets them go past each other.
        : shapes(side, [["greets/begin", "fist", 0.4, 0.25], ["greets/leaves0", "five", 0.2, 0.3], ["greets/leaves2", "pinched", 0.15, 0.05], ["b shape2/end", "clasped", 0.1, 0.1]])),
    ],
  });
}

/** A slap, a clasp that draws both together, and two pats with the free hands. */
function dapped(side: AutoMovieBodySide): IStagedCase {
  const [grasp, pull, count, cycle] = [0.3, 0.3, 2, 0.4];
  const free: AutoMovieBodySide = otherOf(side);
  const drawn = PEOPLE.map((person): AutoMovieMotionReach.IThrough.IPlace => {
    const chest = onPart(person, "chest");
    return { end: chest, target: shifted(held(chest, STAGE_START), { y: -0.01, z: 0.09 }), arrives: grasp + pull, stance: UNSTATED };
  });
  return companyCase(`social-act-dap${side === "right" ? "" : "-left"}`, {
    seconds: 0.3 + 0.6 + 0.1 + 0.15 + grasp + pull + count * cycle + 0.6 + 0.3, persons: FACING,
    does: () => [
      AutoMovieMotionSocial.secretHandshake({
        id: "daps", location: here(), from: BEGIN, stance: UNSTATED, returns: homes(["left", "right"], 0.6),
        beats: [beaten(palms(side, "against"), 0.6), beaten(palms(side, "against"), 0.15, grasp + pull + count * cycle, { loads: 0.15, draws: drawn, closes: graspOf({ side, on: "b", open: "flat" }) })],
      }),
      ...PEOPLE.map((person, index): IAutoMovieStagingStatement => {
        const [palm, back] = [onPart(person, `${free}Palm`), onPart(PEOPLE[1 - index]!, "upperBack")];
        return AutoMovieMotionReach.repeat({
          id: `${person} pats`, location: here(), from: at("daps/contact1", grasp + pull - 0.2), period: { least: cycle, most: cycle }, count,
          places: [{ end: palm, target: facing(shifted(back, { y: 0.05 })), hold: tilted(40), share: 0.5, sets: 1 }], touches: [{ a: back, b: palm, hold: tilted(40), from: 0.85, to: 1, sets: null }],
        });
      }),
    ],
  });
}

/** Two little fingers hook, both shake them twice, and the thumbs stamp it. */
function hooked(): IStagedCase {
  const little = (person: string) => onPart(person, "rightLittlePad");
  const palm = (person: string) => onPart(person, "rightPalm");
  const [bounces, cycle] = [2, 0.35];
  return companyCase("social-act-pinky", {
    seconds: 0.3 + 0.7 + 0.2 + bounces * cycle + 0.35 + 0.35 + 0.6 + 0.3, persons: FACING,
    does: () => [
      AutoMovieMotionSocial.pinkyPromise({
        id: "promises", location: here(), from: BEGIN, arrives: 0.7, receives: UNSTATED, bearings: [], balanced: [], returns: homes(["right"], 0.6),
        offers: { end: palm("a"), target: gripOf({ on: worldAt({ x: -0.03, y: 1.15, z: 0.22 }), out: AXES.right, fingers: AXES.ahead }).b, arrives: 0.7, hold: tilted(25), stance: UNSTATED },
        hook: {
          clasp: { a: little("a"), b: facing(little("b")), hold: tilted(50) }, loads: 0.2, closes: PEOPLE.map((person, index) => graspOf({ person, on: PEOPLE[1 - index]!, digits: ["Little"], open: "horns" })),
          shake: { frames: [palm("a"), palm("b")], along: AXES.down, amplitude: 0.03, period: cycle, lasts: bounces * cycle, ramp: 0.1 },
        },
        stamp: { a: onPart("a", "rightThumbPad"), b: onPart("b", "rightThumbPad"), hold: tilted(50) }, stamps: 0.35, presses: 0.35,
      }),
    ],
  });
}

/** The offered right hand is taken, lifted to the chest, and kissed on its back with a bow. */
function handKissed(): IStagedCase {
  const hand = onPart("b", "rightPalm");
  const chest = onPart("a", "chest");
  // The back of the hand looks up, and its fingers come toward the one who takes it.
  const offered = (y: number, z: number) => gripOf({ on: worldAt({ x: -0.03, y, z }), out: AXES.up, fingers: AXES.back }).b;
  return companyCase("social-act-hand-kiss", {
    seconds: 0.3 + 0.7 + 0.15 + 0.7 + 1.2 + 0.2 + 0.6 + 0.3, persons: [{ id: "a" }, { id: "b", at: { x: 0, y: 0, z: 0.7 }, facing: 180 }],
    does: () => [
      AutoMovieMotionGrappling.hold({
        id: "holds", location: here(), from: BEGIN, holds: [{ grip: palmsMeet(onPart("a", "rightPalm"), hand, "against", 35), closes: graspOf({ on: "b" }) }], arrives: 0.7, loads: 0.15, lasts: at("kisses/end", 0.2), stance: UNSTATED, returns: homes(["right"], 0.6),
      }),
      AutoMovieMotionReach.bring({ id: "offers", location: here(), from: BEGIN, end: hand, target: offered(1, 0.4), hold: tilted(20), arrives: at("holds/contact"), stance: UNSTATED }),
      AutoMovieMotionReach.bring({ id: "lifts", location: here(), from: at("holds/closed"), end: hand, target: offered(1.2, 0.36), hold: tilted(20), arrives: 0.6, stays: at("kisses/end"), stance: UNSTATED }),
      AutoMovieMotionContact.rest({
        id: "kisses", location: here(), from: at("holds/closed"), a: onPart("b", "rightHandBack"), b: onPart("a", "mouth"), hold: tilted(60), arrives: 0.7, lasts: 1.2,
        stance: { ...UNSTATED, named: [{ frame: chest, in: held(chest, STAGE_START), place: { y: -0.05, z: 0.18 }, spread: { distance: 0.04, angle: 15 } }] },
      }),
      seen.moved(hand, "holds/closed", "kisses/contact", { least: limbs.metre(0.1) }, AXES.up),
    ],
  });
}

/** The fingers lock, the clasp beats five times, the thumbs press each other, and one lies under the other. */
function thumbs(side: AutoMovieBodySide): IStagedCase {
  const [beats, beat] = [5, 1 / 2.43];
  const digits = ["Index", "Middle", "Ring", "Little"] as const;
  return companyCase(`social-thumb-wrestle${side === "right" ? "" : "-left"}`, {
    seconds: 0.3 + 0.4 + 0.15 + beats * beat + 0.3 + 0.35 + 0.3 + 0.3, persons: [{ id: "a" }, { id: "b", at: { x: 0, y: 0, z: 0.6 }, facing: 180 }],
    does: () => [
      AutoMovieMotionGrappling.hold({
        id: "bout", location: here(), from: BEGIN, holds: [{ grip: palms(side, "against"), closes: graspOf({ side, on: "b", digits, open: "flat" }) }], arrives: 0.4, loads: 0.15, lasts: at("pinned/end"), stance: UNSTATED, returns: homes([side], 0.3),
      }),
      AutoMovieMotionContact.rest({
        id: "pinned", location: here(), from: at("bout/closed"), a: onPart("a", `${side}ThumbPad`), b: onPart("b", `${side}ThumbPad`), hold: tilted(60), arrives: beats * beat + 0.3, lasts: 0.35, stance: UNSTATED,
      }),
      AutoMovieMotionPosture.layOver({
        id: "beats", location: here(), from: at("bout/closed"), lasts: beats * beat, ramp: 0.1, law: { type: "wave", period: beat, sines: [{ amplitude: 0.02, phase: 0 }] },
        on: PEOPLE.map((person) => ({ type: "frame", frame: onPart(person, `${side}Palm`), in: { type: "world" }, move: AXES.down })),
      }),
    ],
  });
}

/** Both jump toward each other, and the chests touch at the top. */
function bumped(): IStagedCase {
  const [height, crouches, pushes] = [0.25, 0.4, 0.3];
  const flies: number = hopping.airtime(height);
  // `a` stands at 0 and comes to 0.12, and `b` stands at 0.62 and comes to 0.5.
  const comes: number = 0.12;
  const jump = (person: string): AutoMovieMotionSocial.IChestBump.IJump => {
    const stood = held(onPart(person), STAGE_START);
    const sole = (part: string) => onPart(person, part);
    const feet: readonly string[] = ["leftHeel", "leftToePads", "rightHeel", "rightToePads"];
    return {
      leaves: ["leftToePads", "rightToePads"].map((part) => ({ a: facing(held(sole(part), STAGE_START)), b: sole(part), hold: {} })),
      lands: feet.map((part) => ({ a: gone(facing(held(sole(part), STAGE_START)), { z: comes }, onPart(person), STAGE_START), b: sole(part), hold: {} })),
      low: { ...UNSTATED, root: { frame: onPart(person), in: stood, place: { x: 0, y: -0.15, z: -0.02 }, facing: 0, spread: { distance: 0.04, angle: 8 } } }, turns: null,
      air: { ...UNSTATED, root: { frame: onPart(person), in: stood, facing: 0, spread: { distance: 0.1, angle: 10 } } },
    };
  };
  return companyCase("social-act-chest-bump", {
    seconds: 0.3 + crouches + pushes + flies + 0.8, persons: [{ id: "a", moves: true }, { id: "b", at: { x: 0, y: 0, z: 0.62 }, facing: 180, moves: true }],
    does: () => [
      ...PEOPLE.map((person) => standsUntil(person, at("bumps/low"))),
      AutoMovieMotionSocial.chestBump({
        id: "bumps", location: here(), from: BEGIN, jumps: [jump("a"), jump("b")], crouches, pushes, flies, share: 0.5, meets: [{ a: onPart("a", "sternum"), b: onPart("b", "sternum"), hold: tilted(20) }], dwell: 0.06, lasts: null,
      }),
      ...PEOPLE.map((person) => seen.past(onPart(person, "leftToePads"), GROUND_TOP, AXES.up, "bumps/contact", { least: limbs.metre(0.05, person) })),
    ],
  });
}
