import type { AutoMovieBodySide, IAutoMovieFrameReference, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

import { outOf } from "../../../internal/whole-body/outOf";
import { at } from "../../../internal/statement/at";
import { onPart } from "../../../internal/statement/onPart";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { v } from "../../../internal/statement/v";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { AXES } from "./AXES";
import { GROUND_TOP } from "./GROUND_TOP";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen as seen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { fightAct } from "./fightAct";
import { fightWay } from "./fightWay";
import { jumpWay } from "./jumpWay";
import { limbs } from "./limbs";
import { worldAt } from "../../../internal/test/staging/worldAt";

/**
 * Blows with fists, elbows, the head, knees and feet at a partner who stands ahead and faces back.
 *
 * Every number is stated for a fighter with the left foot ahead and mirrored for the other stance.
 * The partner is met on the side from which the blow comes.
 */
export function strikeCases(): readonly IStagedCase[] {
  return [
    ...(Object.keys(BLOWS) as readonly (keyof typeof BLOWS)[]).map((kind) => struck(`strike-row-${kind}`, BLOWS[kind], "left")),
    struck("strike-row-jabSouthpaw", BLOWS.jab, "right"), struck("strike-row-roundKickSouthpaw", BLOWS.roundKick, "right"),
    // The general forms of a kick, a knee, a foot and an elbow.
    struck("strike-row-kick", BLOWS.roundKick, "left"), struck("strike-row-knee", BLOWS.rearKnee, "left"), struck("strike-row-footStrike", BLOWS.sideKick, "left"),
    struck("strike-row-closeStrike", { ...BLOWS.risingElbow, own: "lead", back: v(0.08, -0.35, -0.2), chest: [15, -45] }, "left"),
    struck("strike-punch-straight", { ...BLOWS.jab, on: "sternum", distance: 1 }, "left"), beyondReach(), chain(), kneeInTheAir(), jumping(),
  ];
}

/** One blow. */
interface IBlow {
  /** Whether the end of the side ahead strikes or that of the side behind. */
  readonly own: "lead" | "rear";
  readonly end: (side: AutoMovieBodySide) => IAutoMovieFrameReference;

  /** Where the partner is met, named for a fighter with the left foot ahead, and metres to the partner. */
  readonly on: string;
  readonly distance: number;

  /** Where the end turns, counted from the place it meets, the way it comes, and metres per second. */
  readonly back: IAutoMovieVector3;
  readonly along: IAutoMovieVector3;
  readonly speed: number;

  /** Seconds from the turning point to the contact. */
  readonly drives: number;
  readonly chest?: readonly [number, number];

  /** Degrees by which the elbow is bent at the contact. */
  readonly elbow?: readonly [value: number, least: number, most: number];

  /** Whether the foot of that side leaves the ground. */
  readonly kicks?: boolean;
  readonly switches?: boolean;

  /** Degrees by which the hips are turned at the turning point and at the contact. Less than the chest where absent. */
  readonly faces?: readonly [number, number];
  readonly push?: number;
  readonly sinks?: number;

  /** Whether the body goes all the way round. */
  readonly spins?: boolean;
}

const STRAIGHT = v(0, 0.05, 1);
const site = (name: string) => (side: AutoMovieBodySide): IAutoMovieFrameReference => onPart("a", `${side}${name}`);

const BLOWS = {
  jab: { own: "lead", end: fightAct.knuckles, on: "chin", distance: 1.02, back: v(0.08, -0.06, -0.45), along: STRAIGHT, speed: 6, drives: 0.14, chest: [-12, -35], elbow: [16, 0, 35] },
  cross: { own: "rear", end: fightAct.knuckles, on: "chin", distance: 1.08, back: v(-0.12, -0.06, -0.5), along: STRAIGHT, speed: 8, drives: 0.14, chest: [-25, 40], elbow: [18, 0, 35], push: 0.12 },
  leadHook: { own: "lead", end: fightAct.knuckles, on: "rightJaw", distance: 0.85, back: v(0.3, -0.08, -0.2), along: v(-0.95, 0, 0.3), speed: 7, drives: 0.14, chest: [20, -45], elbow: [85, 65, 105] },
  rearHook: { own: "rear", end: fightAct.knuckles, on: "leftJaw", distance: 0.87, back: v(-0.3, -0.08, -0.22), along: v(0.95, 0, 0.3), speed: 7.5, drives: 0.15, chest: [-25, 45], elbow: [85, 65, 105] },
  leadUppercut: { own: "lead", end: fightAct.knuckles, on: "chin", distance: 0.82, back: v(0.05, -0.4, -0.2), along: v(0, 0.92, 0.4), speed: 7, drives: 0.16, chest: [15, -25], elbow: [80, 55, 105], sinks: 0.12 },
  rearUppercut: { own: "rear", end: fightAct.knuckles, on: "chin", distance: 0.84, back: v(-0.1, -0.42, -0.25), along: v(0, 0.92, 0.4), speed: 7.5, drives: 0.17, chest: [-30, 35], elbow: [80, 55, 105], sinks: 0.12 },
  chainPunch: { own: "lead", end: fightAct.knuckles, on: "sternum", distance: 0.93, back: v(0, -0.05, -0.35), along: AXES.ahead, speed: 5, drives: 0.13, chest: [0, -8] },
  rearChainPunch: { own: "rear", end: fightAct.knuckles, on: "sternum", distance: 0.93, back: v(0, -0.05, -0.35), along: AXES.ahead, speed: 5, drives: 0.13, chest: [0, 8] },
  backfist: { own: "lead", end: site("HandBack"), on: "leftJaw", distance: 0.95, back: v(-0.3, -0.02, -0.25), along: v(0.85, 0, 0.5), speed: 5.5, drives: 0.14, chest: [-10, -40] },
  hammerfist: { own: "rear", end: fightAct.bottomOf, on: "sternum", distance: 0.85, back: v(-0.05, 0.45, -0.15), along: v(0, -0.85, 0.5), speed: 6, drives: 0.16, chest: [-20, 25], elbow: [60, 30, 90] },
  palmHeel: { own: "rear", end: (side) => fightAct.placeOf(onPart("a", `${side}Palm`)), on: "chin", distance: 1, back: v(-0.12, -0.08, -0.45), along: STRAIGHT, speed: 7, drives: 0.14, chest: [-25, 40], elbow: [18, 0, 35] },
  horizontalElbow: { own: "rear", end: site("Elbow"), on: "leftJaw", distance: 0.7, back: v(-0.3, -0.1, -0.25), along: v(0.9, 0, 0.4), speed: 6, drives: 0.15, chest: [-30, 50], elbow: [130, 115, 148], push: 0.15 },
  risingElbow: { own: "rear", end: site("Elbow"), on: "chin", distance: 0.74, back: v(-0.08, -0.35, -0.2), along: v(0, 0.9, 0.45), speed: 6, drives: 0.16, chest: [-15, 45], elbow: [130, 115, 148], push: 0.15 },
  descendingElbow: { own: "rear", end: site("Elbow"), on: "chin", distance: 0.7, back: v(-0.05, 0.1, -0.12), along: v(0, -0.8, 0.6), speed: 4, drives: 0.12, chest: [-15, 45], elbow: [130, 115, 148], push: 0.15, sinks: 0.03 },
  spinningElbow: { own: "rear", end: site("Elbow"), on: "rightJaw", distance: 0.72, back: v(0.35, -0.05, -0.3), along: v(-0.9, 0, 0.3), speed: 6, drives: 0.18, chest: [-170, -260], elbow: [130, 115, 148], kicks: true, faces: [-150, -240], spins: true },
  spinningBackfist: { own: "rear", end: site("HandBack"), on: "rightJaw", distance: 1.05, back: v(0.5, -0.05, -0.4), along: v(-0.9, 0, 0.2), speed: 8, drives: 0.18, chest: [-170, -265], kicks: true, faces: [-150, -240], spins: true },
  headbutt: { own: "lead", end: () => onPart("a", "forehead"), on: "noseBridge", distance: 0.76, back: v(0, 0.03, -0.28), along: v(0, -0.1, 1), speed: 3, drives: 0.18, push: 0.18 },
  sideKick: { own: "lead", end: site("Heel"), on: "abdomen", distance: 1.1, back: v(0, -0.1, -0.5), along: STRAIGHT, speed: 7, drives: 0.18, kicks: true, faces: [-65, -85] },
  backKick: { own: "rear", end: site("Heel"), on: "abdomen", distance: 1.3, back: v(0, -0.25, -0.5), along: STRAIGHT, speed: 7, drives: 0.2, kicks: true, faces: [-165, -180] },
  hookKick: { own: "lead", end: site("Heel"), on: "leftRibs", distance: 0.95, back: v(-0.45, 0, -0.1), along: AXES.left, speed: 8, drives: 0.16, kicks: true, faces: [-90, -65] },
  crescentKick: { own: "rear", end: site("Sole"), on: "leftRibs", distance: 1.12, back: v(-0.5, -0.1, -0.15), along: v(1, 0, 0.1), speed: 8, drives: 0.18, kicks: true, faces: [5, 25] },
  meiaLuaDeFrente: { own: "rear", end: site("Sole"), on: "leftRibs", distance: 1.12, back: v(-0.55, -0.3, -0.3), along: v(1, 0.1, 0.1), speed: 7, drives: 0.22, kicks: true, faces: [0, 30] },
  armada: { own: "rear", end: site("Heel"), on: "rightRibs", distance: 1.1, back: v(0.5, -0.05, -0.1), along: v(-1, 0, 0.1), speed: 8, drives: 0.2, kicks: true, faces: [-230, -310], spins: true },
  axeKick: { own: "rear", end: site("Heel"), on: "sternum", distance: 1.18, back: v(0, 0.33, -0.1), along: v(0, -0.93, 0.3), speed: 6, drives: 0.16, kicks: true, faces: [5, 10] },
  stomp: { own: "rear", end: site("Sole"), on: "leftFootTop", distance: 0.75, back: v(0, 0.35, -0.15), along: AXES.down, speed: 4, drives: 0.2, kicks: true, faces: [0, 0], push: 0.04 },
  legSweep: { own: "lead", end: site("Sole"), on: "rightFoot", distance: 0.7, back: v(0.4, 0, -0.1), along: AXES.right, speed: 5, drives: 0.18, kicks: true, faces: [15, -15], push: 0.02, sinks: 0.2 },
  spinningHookKick: { own: "rear", end: site("Heel"), on: "rightRibs", distance: 1.12, back: v(0.5, 0, -0.15), along: AXES.right, speed: 9, drives: 0.18, kicks: true, faces: [-190, -260], spins: true },
  roundKick: { own: "rear", end: site("Shin"), on: "abdomen", distance: 1.15, back: v(-0.35, -0.3, -0.42), along: v(0.55, 0.1, 0.83), speed: 9, drives: 0.17, kicks: true, faces: [15, 65] },
  switchKick: { own: "lead", end: site("Shin"), on: "abdomen", distance: 1.15, back: v(0.35, -0.3, -0.42), along: v(-0.55, 0.1, 0.83), speed: 9, drives: 0.17, kicks: true, switches: true, faces: [-15, -65] },
  pushKick: { own: "lead", end: site("ToePads"), on: "abdomen", distance: 1.08, back: v(0, -0.15, -0.5), along: v(0, 0.1, 1), speed: 5, drives: 0.2, kicks: true, faces: [-10, -20] },
  teep: { own: "rear", end: site("ToePads"), on: "abdomen", distance: 1.32, back: v(0, -0.15, -0.5), along: v(0, 0.1, 1), speed: 5, drives: 0.2, kicks: true, faces: [5, 20] },
  leadKnee: { own: "lead", end: site("Knee"), on: "abdomen", distance: 0.74, back: v(0, -0.4, -0.3), along: v(0, 0.75, 0.65), speed: 6, drives: 0.17, kicks: true, faces: [0, -15], push: 0.15 },
  rearKnee: { own: "rear", end: site("Knee"), on: "abdomen", distance: 0.95, back: v(0, -0.4, -0.35), along: v(0, 0.75, 0.65), speed: 6, drives: 0.18, kicks: true, faces: [0, 15], push: 0.12 },
} as const satisfies Record<string, IBlow>;

/** One blow of `a` out of the guard on `b`. */
function struck(name: string, stated: IBlow, lead: AutoMovieBodySide): IStagedCase {
  const { distance, speed, drives, chest = [0, 0], elbow, kicks = false, switches = false, push, sinks, spins = false } = stated;
  const { faces = [0.4 * chest[0], 0.4 * chest[1]] } = stated;
  const mirrored = ({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 => v(x * outOf(lead), y, z);
  const degrees = ([a, b]: readonly [number, number]): readonly [number, number] => (lead === "left" ? [a, b] : [-a, -b]);
  const side: AutoMovieBodySide = stated.own === "lead" ? lead : otherOf(lead);
  const on: string = lead === "left" ? stated.on : stated.on.startsWith("left") ? stated.on.replace("left", "right") : stated.on.replace("right", "left");
  const end = stated.end(side);
  // A head, a knee and a foot leave the chest and both fists where they are.
  const strikes: boolean = stated.chest !== undefined;
  return companyCase(name, {
    seconds: 3.4, persons: [{ id: "a", moves: true }, { id: "b", at: { x: 0, y: 0, z: distance }, facing: 180 }],
    does: () => [
      fightWay({ lead, kicks: kicks ? side : null, switches, drives, faces: degrees(faces), push, sinks }),
      ...fightAct.guards({ arrives: at("goes/guard"), shape: name.endsWith("palmHeel") ? "flat" : "fist", ...(strikes ? { lasts: { [side]: at("blow/begin") } } : {}) }),
      ...fightAct.blows({
        from: at(kicks ? "goes/bears" : "goes/guard"), end, on: onPart("b", on), back: mirrored(stated.back), along: mirrored(stated.along), speed, preparation: at("goes/winds"), delivery: at("goes/drives"),
        ...(stated.chest === undefined ? {} : { chest: degrees(chest) }), ...(elbow === undefined ? {} : { bent: { link: `${side}LowerArm`, value: elbow[0], least: elbow[1], most: elbow[2] } }),
        returns: strikes ? [fightAct.raised(side)] : [], comes: on.endsWith("Foot") ? 0.12 : 0.05,
      }),
      ...(kicks && !["leftFootTop", "rightFootTop", "leftFoot", "rightFoot"].includes(on) ? [liftedAt(side, "blow/contact")] : []),
      // Half way round, the back looks at the partner.
      ...(spins ? [seen.past("upperBack", "sternum", AXES.ahead, "blow/turn", { least: limbs.leg(0.054) }), seen.past("sternum", "upperBack", AXES.ahead, "goes/lands", { least: limbs.leg(0.054) })] : []),
    ],
  });
}

function liftedAt(side: AutoMovieBodySide, when: string): IAutoMovieStagingStatement {
  return seen.past(`${side}Sole`, GROUND_TOP, AXES.up, when, { least: limbs.leg(0.054) });
}

/** The partner is five metres away, so the fist stops where the arm ends and the report says so. */
function beyondReach(): IStagedCase {
  return companyCase("strike-punch-beyond-reach", {
    seconds: 2.6, persons: [{ id: "a", moves: true }, { id: "b", at: { x: 0, y: 0, z: 5 }, facing: 180 }], misses: ["blow/hits/way/back", "blow/hits/way/arrives"],
    does: () => {
      const { along } = BLOWS.jab;
      return [
        fightWay({ lead: "left", drives: 0.14, faces: [-5, -14] }), ...fightAct.guards({ arrives: at("goes/guard"), lasts: { left: at("blow/begin") } }),
        ...fightAct.blows({ from: at("goes/guard"), end: fightAct.knuckles("left"), on: onPart("b", "sternum"), back: v(0.08, -0.06, -0.45), along, speed: null, preparation: at("goes/winds"), delivery: at("goes/drives"), returns: [fightAct.raised("left")], comes: null }),
        seen.apart("leftPalm", onPart("b", "sternum"), "blow/contact", { least: 3 }),
      ];
    },
  });
}

/** Four fists follow each other on one place, left and right in turn. */
function chain(): IStagedCase {
  const [first, each] = [0.3, 0.14];
  return companyCase("strike-chain-of-punches", {
    seconds: 3.4, persons: [{ id: "a", moves: true }, { id: "b", at: { x: 0, y: 0, z: 0.9 }, facing: 180 }],
    does: () => [
      fightWay({ lead: "left", winds: first, drives: each, faces: [0, 0] }), ...fightAct.guards({ arrives: at("goes/guard"), shape: "fist", lasts: { left: at("chain1/begin"), right: at("chain2/begin") } }),
      ...[1, 2, 3, 4].flatMap((n) => {
        const side: AutoMovieBodySide = n % 2 === 1 ? "left" : "right";
        return fightAct.blows({
          // A hand sets out again as the other one lands.
          id: `chain${n}`, from: n === 1 ? at("goes/guard") : n === 2 ? at("chain1/turn") : at(`chain${n - 1}/turn`, 0.02), end: fightAct.knuckles(side), on: onPart("b", "sternum"), back: v(0, -0.06, -0.3), along: AXES.ahead, speed: 4.5,
          preparation: n === 1 ? first : each, delivery: each, finish: 0.1, returns: n > 2 ? [fightAct.raised(side)] : [],
        });
      }),
      ...[2, 3, 4].map((n) => seen.past(fightAct.knuckles(n % 2 === 1 ? "left" : "right"), fightAct.knuckles(n % 2 === 1 ? "right" : "left"), AXES.ahead, `chain${n}/contact`, { least: limbs.metre(0.02) })),
    ],
  });
}

/** A knee that drives into nothing. */
function kneeInTheAir(): IStagedCase {
  return companyCase("strike-knee-shadow", {
    seconds: 3.4, persons: [{ id: "a", moves: true }],
    does: () => {
      const { back, along, drives, faces, push } = BLOWS.rearKnee;
      return [
        fightWay({ lead: "left", kicks: "right", drives, faces, push }), ...fightAct.guards({ arrives: at("goes/guard") }),
        ...fightAct.blows({ from: at("goes/bears"), end: onPart("a", "rightKnee"), on: worldAt(v(0, 1.05, 0.85)), struck: { bodies: ["ground"] }, back, along, speed: 5, preparation: at("goes/winds"), delivery: at("goes/drives") }),
        liftedAt("right", "blow/contact"), seen.past("rightKnee", "hips", AXES.up, "blow/contact", { least: 0 }),
      ];
    },
  });
}

/** The heel lands at the top of a jump. */
function jumping(): IStagedCase {
  return companyCase("strike-row-jumpingSideKick", {
    seconds: 3.4, persons: [{ id: "a", moves: true }, { id: "b", at: { x: 0, y: 0, z: 1.4 }, facing: 180 }],
    does: () => [
      jumpWay({ flight: 0.5, ahead: 0.54, kicks: "left" }), ...fightAct.guards({ arrives: at("goes/low") }),
      ...fightAct.blows({ from: at("goes/takeoff"), end: onPart("a", "leftHeel"), on: onPart("b", "abdomen"), back: v(0, -0.15, -0.5), along: STRAIGHT, speed: 6, preparation: 0.09, delivery: at("goes/air") }),
      ...SIDES.map((side) => liftedAt(side, "blow/contact")),
    ],
  });
}
