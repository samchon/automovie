import type { AutoMovieBodySide, IAutoMovieStagingStatement } from "@automovie/interface";

import { FACES } from "../../../internal/expression/FACES";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { beat } from "../../../internal/whole-body/beat";
import { bodySeen as seen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { floorWay } from "./floorWay";
import { footRaised } from "./footRaised";
import { limbs } from "./limbs";
import { playRows } from "./playRows";
import { setCase } from "./setCase";
import { stanceWay } from "./stanceWay";
import { still } from "../../../internal/expression/still";
import { tilted } from "../../../internal/whole-body/tilted";
import { outOf } from "../../../internal/whole-body/outOf";
import { walkWay } from "./walkWay";

type IContact = AutoMovieMotionPassage.ICourse.IContact;
type IBeat = AutoMovieMotionPassage.ICourse.IBeat;

/**
 * One foot slides away ahead on a wet floor, from a stance or at the end of a walk, while both arms
 * fly round. The person catches the weight over both feet, or comes down on the seat and on both
 * palms or both forearms.
 *
 * All lengths and seconds are chosen, and the lengths counted in the legs and arms of whoever slips.
 */
export function slipCases(): readonly IStagedCase[] {
  return [
    ...SIDES.flatMap((side) => [false, true].flatMap((walks) => [caught(side, walks), falls(side, walks, "palms")])),
    falls("left", false, "forearms"),
  ];
}

/** How it goes on after the foot has slid. */
interface ISlip {
  readonly side: AutoMovieBodySide;
  readonly walks: boolean;

  /** Legs that the foot slides, how far the hips then are down and back, and how far the chest is behind them. */
  readonly slides: number;
  readonly sinks: number;
  readonly back: number;
  readonly behind: number;

  /** What follows, counted from where the person stood. */
  readonly beats: (stood: number) => readonly IBeat[];
  readonly contacts: (stood: number) => readonly IContact[];

  /** Beat at which each foot of the stance leaves, or `null`. */
  readonly leaves: string | null;
  readonly balanced: AutoMovieMotionPassage.ICourse["balanced"];

  /** Seconds after the slide. */
  readonly after: number;
  readonly seen: (stood: number) => readonly IAutoMovieStagingStatement[];
}

function slip(name: string, { side, walks, slides, sinks, back, behind, beats, contacts, leaves, balanced, after, seen: also }: ISlip): IStagedCase {
  const walk = { steps: walks ? walkWay.along({ points: [{ z: WAY }], step: 0.65, first: otherOf(side) }) : [], by: "leg", seconds: 0.6 } as const;
  const stood: number = walks ? WAY : 0;
  const before = walkWay.parts(walk);
  const [first, ...others] = before.beats;
  const last: string = walks ? `land${walk.steps.length}` : "still";
  const begins: number = (walks ? walkWay.lasts(walk) : 0.3) + 0.25;
  const sliding = (length: number): IAutoMovieMotionPlacing => footRaised(side, limbs.legs({ y: 0.005, z: stood + length }));
  return companyCase(`hazard-slip-${name}-${side}${walks ? "-after-walk" : ""}`, {
    seconds: begins + 0.45 + after + 0.3, persons: [{ id: "a", moves: true }],
    does: () => [
      AutoMovieMotionPassage.course({
        id: "set", location: here(), from: STAGE_START,
        beats: [
          first!, ...others, beat("slips", 0.25, { root: before.hips(-0.02) }),
          beat("flung", 0.18, { root: hipsAt(-0.04, stood - 0.02), named: [sliding(0.35 * slides), trunk(stood - 0.06), ...arms(0)] }),
          beat("slid", 0.27, { root: hipsAt(-sinks, stood - back), named: [sliding(slides), trunk(stood - back - behind), ...arms(1)] }),
          ...beats(stood),
        ],
        contacts: [...before.contacts(side === "left" ? { left: "slips", right: leaves } : { left: leaves, right: "slips" }), ...contacts(stood)],
        balanced: [{ bodies: ["a"], from: "begin", to: "still" }, ...balanced],
      }),
      playRows("fright", begins, [[0, still(FACES.startled)], [0.2, FACES.startled], [after, FACES.startled]]),
      seen.moved(`${side}Sole`, `set/${last}`, "set/slid", { least: limbs.leg(slides - 0.05), most: limbs.leg(slides + 0.05) }, AXES.ahead),
      ...also(stood),
    ],
  });
}

/** The trunk goes forward over both feet, which bear it wide apart, and the person rises. */
function caught(side: AutoMovieBodySide, walks: boolean): IStagedCase {
  const slides: number = 0.34;
  return slip("caught", {
    side, walks, slides, sinks: 0.15, back: 0.02, behind: 0.17, leaves: null, after: 1.75,
    beats: (stood) => [
      beat("caught", 0.3, { root: hipsAt(-0.26, stood + 0.11), named: [trunk(stood + 0.26), ...arms(2)] }),
      beat("rising", 0.75, { root: hipsAt(-0.075, stood + slides / 2), named: [trunk(stood + slides / 2 + 0.04), ...arms(3)] }),
      beat("stands", 0.7, { root: hipsAt(-0.045, stood + slides / 2), named: [trunk(stood + slides / 2)] }),
    ],
    contacts: (stood) => [stanceWay.placed(side, { x: 0.055 * outOf(side), z: stood + slides }, { from: "caught", to: null, sets: "flung" }, limbs.legOf("a"))],
    balanced: [{ bodies: ["a"], from: "rising", to: null }],
    seen: () => [
      seen.past("chest", onPart("a"), AXES.ahead, "set/slid", { most: limbs.leg(-0.055) }), seen.past("chest", onPart("a"), AXES.ahead, "set/caught", { least: limbs.leg(0.055) }),
      seen.apart("leftSole", "rightSole", "set/caught", { least: limbs.leg(0.32) }), seen.past("rightPalm", "rightUpperArm", AXES.up, "set/slid", { least: limbs.arm(0.34) }),
    ],
  });
}

/** Both feet lose the ground under the body, which comes down on the seat and on both arms behind it. */
function falls(side: AutoMovieBodySide, walks: boolean, brace: "palms" | "forearms"): IStagedCase {
  const slides: number = 0.54;
  const other: AutoMovieBodySide = otherOf(side);
  const seat: number = -0.45;
  const behind: number = brace === "palms" ? 0.09 : 0.26;
  const down = (stood: number) => ({ root: hipsAt(-0.88, stood + seat), named: [trunk(stood + seat - behind)] });
  const braced = (stood: number): readonly IContact[] => SIDES.map((arm) => brace === "palms"
    ? floorWay.palm(arm, { x: limbs.leg(0.29), z: limbs.leg(stood + seat - 0.28) }, { from: "struck", to: null, sets: "slid" })
    : { a: shifted(onPart("ground", "top"), limbs.legs({ x: 0.26 * outOf(arm), z: stood + seat - 0.47 })), b: onPart("a", `${arm}Elbow`), hold: tilted(60), from: "struck", to: null, sets: "slid" });
  return slip(brace === "palms" ? "fall" : "fall-forearms", {
    side, walks, slides, sinks: 0.41, back: 0.215, behind: 0.13, leaves: "flung", after: 1.6,
    beats: (stood) => [beat("struck", 0.25, { ...down(stood), sets: "slid" }), beat("rested", 0.6, down(stood)), beat("lies", 0.75, down(stood))],
    contacts: (stood) => [
      floorWay.lain("seat", { from: "struck", to: null, sets: "slid" }), ...braced(stood),
      // A heel comes to lie on the ground, whatever way it points.
      { a: shifted(onPart("ground", "top"), limbs.legs({ x: 0.1 * outOf(side), z: stood + slides - 0.055 })), b: onPart("a", `${side}Heel`), hold: tilted(80), from: "rested", to: null, sets: "struck" },
      stanceWay.placed(other, { z: stood + 0.055 }, { from: "struck", to: null, sets: "slid" }, limbs.legOf("a")),
    ],
    balanced: [],
    seen: () => [
      seen.past("seat", onPart("ground", "top"), AXES.up, "set/slid", { least: limbs.leg(0.11) }), seen.past("seat", onPart("ground", "top"), AXES.up, ["set/struck", "set/lies"], { most: limbs.leg(0.032) }),
      ...SIDES.map((arm) => seen.past(brace === "palms" ? `${arm}Palm` : `${arm}Elbow`, onPart("ground", "top"), AXES.up, ["set/struck", "set/lies"], { most: 0.03 })),
      ...(brace === "palms" ? SIDES.map((arm) => seen.past(`${arm}Palm`, "sternum", AXES.ahead, "set/rested", { most: limbs.leg(-0.055) })) : []),
    ],
  });
}

/** The hips so many legs up and ahead of where they were at the begin. */
function hipsAt(y: number, z: number): IAutoMovieMotionPlacing {
  return setCase.hipsAt(limbs.legs({ y, z }));
}

/** The chest so many legs ahead of where it was at the begin. */
function trunk(z: number): IAutoMovieMotionPlacing {
  return { frame: onPart("a", "chest"), in: held(onPart("a", "chest"), STAGE_START), place: limbs.legs({ x: 0, z }), spread: { distance: 0.05, angle: 20 } };
}

/** Both palms on their way once round the shoulders: ahead and up, over the head and back, down behind, and home. */
function arms(phase: 0 | 1 | 2 | 3): readonly IAutoMovieMotionPlacing[] {
  const [out, up, ahead] = ([[0.62, 0.69, 0.59], [0.69, 1.07, -0.17], [0.79, 0.09, -0.52], [0.62, -0.34, 0.28]] as const)[phase];
  return SIDES.map((side) => ({ frame: onPart("a", `${side}Palm`), in: onPart("a", "chest"), place: limbs.arms({ x: side === "left" ? out : -out, y: up, z: ahead }), spread: { distance: 0.06, angle: 60 } }));
}

/** Legs of the walk before a slip. */
const WAY: number = 1.5;
