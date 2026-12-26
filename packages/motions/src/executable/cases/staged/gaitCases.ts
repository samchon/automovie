import type { IAutoMovieStagingStatement } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { FACES } from "../../../internal/expression/FACES";
import { still } from "../../../internal/expression/still";
import { onPart } from "../../../internal/statement/onPart";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { AXES } from "./AXES";
import { GROUND_TOP } from "./GROUND_TOP";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen as seen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { limbs } from "./limbs";
import { playRows } from "./playRows";
import { runWay } from "./runWay";
import { walkWay } from "./walkWay";
import { wayCase } from "./wayCase";

/**
 * Walks and runs of all paces to a place where the person then stands, and walks up to and along
 * with somebody else.
 *
 * All steps, seconds and distances are chosen. Lengths of the body are counted in its own legs and
 * arms, and where somebody else stands in metres.
 */
export function gaitCases(): readonly IStagedCase[] {
  return [
    walked("tiptoe", { count: 10, seconds: 0.7, on: "ToePads", lowers: 0.065, lifts: 0.11, arms: { swings: 0.035, out: 0.59 } }, (last) => SIDES.map((side) =>
      seen.past(`${side}Heel`, GROUND_TOP, AXES.up, ["goes/mid1", `goes/land${last}`], { least: limbs.leg(0.02) }))),
    walked("stroll", { count: 7, seconds: 0.67, arms: { swings: 0.2 } }),
    walked("hurry", { count: 5, seconds: 0.45, leans: 0.055, arms: { swings: 0.45 } }),
    walked("trudge", { count: 8, seconds: 0.75, lowers: -0.075, leans: 0.13, lifts: 0.03, arms: { swings: 0.09 } }, () => [seen.past("chest", onPart("a"), AXES.ahead, "goes/land4", { least: limbs.leg(0.055) })]),
    walked("swagger", { count: 6, seconds: 0.6, leans: -0.03, arms: { swings: 0.34, out: 0.59 } }, () => SIDES.map((side) =>
      seen.apart(`${side}Palm`, onPart("a"), ["goes/land2", "goes/land4"], { least: limbs.arm(0.5) }))),
    walked("walk-slow", PACES.slow), walked("walk-normal", PACES.normal), walked("walk-fast", PACES.fast),
    wayCase("gait-walk-path", {
      goes: wayCase.walks({ steps: CORNER, by: "leg", seconds: 0.6, arms: { swings: 0.41, out: 0.48 } }),
      also: () => [seen.leans("rightUpperArm", "leftUpperArm", AXES.back, `goes/land${CORNER.length}`, { most: 12 })],
    }),
    ran("jog", RUNS.jog), ran("sprint", RUNS.sprint, false), ran("run-jog", RUNS.jog), ran("run-run", RUNS.run), ran("run-sprint", RUNS.sprint, false),
    // Eyes and mouth are wide open, and the head turns to what comes behind.
    ran("run-panic", RUNS.run, true, [playRows("flees", 0.1, [[0, still(PANIC)], [0.3, PANIC], [0.9, { ...PANIC, "neck.twist": 35, "head.twist": 30 }], [0.5, PANIC]])]),
    // Long in the air, with a smile.
    ran("run-joyful", RUNS.bound, true, [playRows.once("beams", 0.1, FACES.grin, [0.3, 2.5, 0.5])]),
    // To and fro, and round at the far end.
    wayCase("gait-pace-restless", {
      goes: wayCase.walks({ steps: PACED, by: "leg", seconds: 0.5, arms: { swings: 0.2 } }),
      also: () => [playRows.once("frets", 0.1, FRETS, [0.4, 0.5 * PACED.length - 0.8, 0.4]), seen.moved(onPart("a"), "goes/land1", "goes/land3", { least: limbs.leg(0.9) }, AXES.ahead)],
    }),
    // The chest of each is a tenth of a metre ahead of the hips.
    meets("approach", { legs: [{ z: 1.8, steps: 3 }] }, 1, FACING),
    meets("confront", { legs: [{ z: 2.2, steps: 4 }] }, 0.6, FACING), meets("confront-farther", { legs: [{ z: 1.8, steps: 3 }] }, 1, FACING),
    // Round the other person, to their back and to their left.
    meets("follow", { legs: [{ x: 0.85, z: 2.2, steps: 4 }, { x: 0.85, z: 3.8, steps: 3 }, { z: 4.6, steps: 2 }], ends: { degrees: 180, steps: 3 } }, 1.7, AXES.ahead),
    meets("escort", { legs: [{ x: -1, z: 3, steps: 5 }], ends: { degrees: 180, steps: 4 } }, 1, AXES.right),
    together("follow-walker", { x: 0, z: -1.6 }), together("follow-walker-close", { x: 0, z: -1 }), together("escort-walker", { x: 1, z: 0 }), together("escort-walker-right", { x: -0.8, z: 0 }),
  ];
}

/** Some legs ahead, in the middle of which the person has the speed of the steps. */
function walked(name: string, { count, ...style }: IStyle, also: (last: number) => readonly IAutoMovieStagingStatement[] = () => []): IStagedCase {
  const steps = walkWay.along({ legs: [{ z: AHEAD, steps: count }] });
  const length: number = AHEAD / count;
  return wayCase(`gait-${name}`, {
    goes: wayCase.walks({ steps, by: "leg", ...style }),
    also: () => [seen.moved(onPart("a"), "goes/land2", "goes/land4", { least: limbs.leg(1.9 * length), most: limbs.leg(2.1 * length) }, AXES.ahead), ...also(steps.length)],
  });
}
type IStyle = Omit<walkWay.IWalk, "steps" | "by"> & { readonly count: number };

/** Ahead with a flight in every step, and a stop. */
function ran(name: string, rows: Parameters<typeof runWay.paced>[0], heels: boolean = true, plays: readonly IAutoMovieStagingStatement[] = []): IStagedCase {
  const steps = runWay.paced(rows);
  return wayCase(`gait-${name}`, {
    goes: wayCase.runs({ steps, by: "leg", heels }),
    also: () => [
      // Neither sole is on the ground in the middle of a flight.
      ...SIDES.map((side) => seen.past(`${side}Sole`, GROUND_TOP, AXES.up, at("goes/leaves5", steps[4]!.flies / 2), { least: limbs.leg(0.011) })),
      seen.moved(onPart("a"), "goes/land4", "goes/land6", { least: limbs.leg(0.9 * (steps[5]!.z - steps[3]!.z)) }, AXES.ahead), ...plays,
    ],
  });
}

/** Up to somebody who stands three metres ahead and faces the begin. */
function meets(name: string, way: walkWay.IWay, gap: number, side: Parameters<typeof seen.past>[2]): IStagedCase {
  const goes = wayCase.walks({ steps: walkWay.along(way), by: "scene", seconds: 0.62 });
  return wayCase(`gait-${name}`, {
    goes, persons: [{ id: "b", at: { x: 0, y: 0, z: 3 }, facing: 180 }],
    also: () => [seen.past("sternum", onPart("b", "sternum"), side, goes.ends, { least: 0.7 * gap })],
  });
}

/** Along with somebody who walks as fast, at a place that is counted from them. */
function together(name: string, place: { readonly x: number; readonly z: number }): IStagedCase {
  const gap: number = Math.hypot(place.x, place.z);
  const walk = { steps: walkWay.along({ legs: [{ z: 5.4, steps: 9 }] }), by: "leg", seconds: 0.67 } as const;
  const [goes, leads] = [wayCase.walks(walk), wayCase.walks({ ...walk, id: "leads", person: "b" })];
  return companyCase(`gait-${name}`, {
    seconds: goes.lasts + 0.6, persons: [{ id: "a", moves: true }, { id: "b", at: { x: 0 - place.x, y: 0, z: 0 - place.z }, moves: true }],
    does: () => [
      leads.act(), goes.act(), ...wayCase.comes(leads), ...wayCase.comes(goes),
      seen.apart("sternum", onPart("b", "sternum"), ["goes/land2", null], { least: 0.85 * gap, most: 1.15 * gap }),
    ],
  });
}

const FACING = AXES.back;

/** Legs of a way ahead, and a way round a corner that ends turned to the left. */
const AHEAD: number = 4.3;
const CORNER: readonly walkWay.IStep[] = walkWay.along({ legs: [{ x: 1.6, z: 1.6, steps: 3 }, { x: 1.6, z: 4.3, steps: 4 }], ends: { degrees: 90, steps: 2 } });

/** There, a step aside and back again, turned to where the person came from. */
const PACED: readonly walkWay.IStep[] = walkWay.along({ legs: [{ z: 2.8, steps: 4 }, { x: 0.4, z: 2.8, steps: 1 }, { x: 0.4, z: 0, steps: 4 }] });
const FRETS: playRows.IShown = { ...FACES.worried, "neck.flexion": 8, "head.flexion": 6 };

const PACES = {
  slow: { count: 7, seconds: 0.68, arms: { swings: 0.17 } }, normal: { count: 5, seconds: 0.52, arms: { swings: 0.31 } }, fast: { count: 5, seconds: 0.48, leans: 0.03, arms: { swings: 0.41 } },
} as const satisfies Record<string, IStyle>;

/** Legs of each step, seconds on the ground before it and in the air. */
const PANIC: playRows.IShown = { ...FACES.startled, "neck.twist": 0, "head.twist": 0 };
const RUNS = {
  jog: [[0.65, 0.28, 0.04], [0.91, 0.27, 0.07], ...even(7, [1.02, 0.26, 0.1]), [0.86, 0.27, 0.06], [0.65, 0.28, 0.04], [0.54, 0.28, 0.03]],
  run: [[0.7, 0.25, 0.04], [1.08, 0.22, 0.08], ...even(5, [1.29, 0.2, 0.13]), [1.13, 0.22, 0.08], [0.86, 0.25, 0.05], [0.54, 0.27, 0.03]],
  bound: [[0.6, 0.26, 0.08], [0.85, 0.25, 0.16], ...even(5, [1.05, 0.24, 0.24]), [0.85, 0.26, 0.14], [0.65, 0.28, 0.06], [0.54, 0.28, 0.03]],
  sprint: [[0.75, 0.2, 0.04], [0.91, 0.18, 0.06], [1.18, 0.16, 0.08], [1.4, 0.14, 0.1], ...even(2, [1.5, 0.13, 0.11]), [1.29, 0.15, 0.09], [1.02, 0.18, 0.07], [0.75, 0.2, 0.05], [0.43, 0.22, 0.03]],
} as const satisfies Record<string, Parameters<typeof runWay.paced>[0]>;

function even(count: number, row: Parameters<typeof runWay.paced>[0][number]): Parameters<typeof runWay.paced>[0] {
  return Array.from({ length: count }, () => row);
}
