import type { IAutoMovieStagingStatement } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { during } from "../../../internal/statement/during";
import { here } from "../../../internal/test/here";
import { onPart } from "../../../internal/test/staging/onPart";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen as seen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { promised } from "./promised";
import { runWay } from "./runWay";
import { walkWay } from "./walkWay";
import { wayCase } from "./wayCase";

/**
 * Walks and runs of all paces to a place where the person then stands, and walks up to and along
 * with somebody else.
 *
 * All steps, seconds and distances are chosen.
 */
export function gaitCases(): readonly IStagedCase[] {
  return [
    walked("tiptoe", { step: 0.4, seconds: 0.7, on: "ToePads", lowers: 0.06, lifts: 0.1, arms: { swings: 0.02, out: 0.34 } }, (last) => (["left", "right"] as const).map((side) =>
      seen.past(`${side}Heel`, onPart("ground", "top"), seen.UP, ["goes/mid1", `goes/land${last}`], { least: 0.02 }))),
    walked("stroll", { step: 0.55, seconds: 0.67, arms: { swings: 0.12 } }),
    walked("hurry", { step: 0.78, seconds: 0.45, leans: 0.05, arms: { swings: 0.26 } }),
    walked("trudge", { step: 0.48, seconds: 0.75, lowers: -0.07, leans: 0.12, lifts: 0.03, arms: { swings: 0.05 } }, () => [seen.past("chest", onPart("a"), seen.AHEAD, "goes/land4", { least: 0.05 })]),
    walked("swagger", { step: 0.66, seconds: 0.6, leans: -0.03, arms: { swings: 0.2, out: 0.34 } }, () => (["left", "right"] as const).map((side) =>
      seen.apart(`${side}Palm`, onPart("a"), ["goes/land2", "goes/land4"], { least: 0.3 }))),
    walked("walk-slow", PACES.slow), walked("walk-normal", PACES.normal), walked("walk-fast", PACES.fast),
    wayCase("gait-walk-path", {
      goes: wayCase.walks({ steps: walkWay.along({ points: [{ x: 1.5, z: 1.5 }, { x: 1.5, z: 4 }], step: 0.65, ends: 90 }), seconds: 0.6, arms: { swings: 0.24, out: 0.28 } }),
      also: () => [seen.leans("rightUpperArm", "leftUpperArm", { x: 0, y: 0, z: -1 }, `goes/land${walkWay.along({ points: [{ x: 1.5, z: 1.5 }, { x: 1.5, z: 4 }], step: 0.65, ends: 90 }).length}`, { most: 12 })],
    }),
    ran("jog", RUNS.jog), ran("sprint", RUNS.sprint, false), ran("run-jog", RUNS.jog), ran("run-run", RUNS.run), ran("run-sprint", RUNS.sprint, false),
    // The chest of each is a tenth of a metre ahead of the hips.
    meets("approach", { points: [{ z: 1.8 }], step: 0.6 }, 1, FACING),
    meets("confront", { points: [{ z: 2.2 }], step: 0.6 }, 0.6, FACING), meets("confront-farther", { points: [{ z: 1.8 }], step: 0.6 }, 1, FACING),
    // Round the other person, to their back and to their left.
    meets("follow", { points: [{ x: 0.85, z: 2.2 }, { x: 0.85, z: 3.8 }, { z: 4.6 }], step: 0.6, ends: 180 }, 1.7, { x: 0, y: 0, z: 1 }),
    meets("escort", { points: [{ x: -1, z: 3 }], step: 0.6, ends: 180 }, 1, { x: -1, y: 0, z: 0 }),
    together("follow-walker", { x: 0, z: -1.6 }), together("follow-walker-close", { x: 0, z: -1 }), together("escort-walker", { x: 1, z: 0 }), together("escort-walker-right", { x: -0.8, z: 0 }),
  ];
}

/** Four metres ahead, in the middle of which the person has the speed of the steps. */
function walked(name: string, { step, ...style }: IStyle, also: (last: number) => readonly IAutoMovieStagingStatement[] = () => []): IStagedCase {
  const steps = walkWay.along({ points: [{ z: 4 }], step });
  const metres: number = 4 / (steps.length - 1);
  return wayCase(`gait-${name}`, {
    goes: wayCase.walks({ steps, ...style }),
    also: () => [seen.moved(onPart("a"), "goes/land2", "goes/land4", { least: 1.9 * metres, most: 2.1 * metres }, seen.AHEAD), ...also(steps.length)],
  });
}
type IStyle = Omit<walkWay.IWalk, "steps"> & { readonly step: number };

/** Ten metres ahead with a flight in every step, and a stop. */
function ran(name: string, rows: Parameters<typeof runWay.paced>[0], heels: boolean = true): IStagedCase {
  const steps = runWay.paced(rows);
  return wayCase(`gait-${name}`, {
    goes: wayCase.runs({ steps, heels }),
    also: () => [
      // Neither sole is on the ground in the middle of a flight.
      ...(["left", "right"] as const).map((side) => promised(`the ${side} sole is off the ground`, here(), at("goes/leaves5", steps[4]!.flies / 2), { type: "distance", from: onPart("ground", "top"), to: onPart("a", `${side}Sole`), along: seen.UP }, { least: 0.01 })),
      seen.moved(onPart("a"), "goes/land4", "goes/land6", { least: 0.9 * (steps[5]!.z - steps[3]!.z) }, seen.AHEAD),
    ],
  });
}

/** Up to somebody who stands three metres ahead and faces the begin. */
function meets(name: string, way: walkWay.IWay, gap: number, side: Parameters<typeof seen.past>[2]): IStagedCase {
  const goes = wayCase.walks({ steps: walkWay.along(way), seconds: 0.62 });
  return wayCase(`gait-${name}`, {
    goes, persons: [{ id: "b", at: { x: 0, y: 0, z: 3 }, facing: 180 }],
    also: () => [seen.apart("sternum", onPart("b", "sternum"), goes.ends, { least: gap - 0.12, most: gap + 0.12 }), seen.past("sternum", onPart("b", "sternum"), side, goes.ends, { least: 0.7 * gap })],
  });
}

/** Five metres along with somebody who walks as fast, at a place that is counted from them. */
function together(name: string, place: { readonly x: number; readonly z: number }): IStagedCase {
  const gap: number = Math.hypot(place.x, place.z);
  const walk = { steps: walkWay.along({ points: [{ z: 5 }], step: 0.56 }), seconds: 0.67 } as const;
  const [goes, leads] = [wayCase.walks(walk), wayCase.walks({ ...walk, id: "leads", person: "b" })];
  return companyCase(`gait-${name}`, {
    seconds: goes.lasts + 0.6, persons: [{ id: "a", moves: true }, { id: "b", at: { x: 0 - place.x, y: 0, z: 0 - place.z }, moves: true }],
    does: () => [
      leads.act(), goes.act(), ...wayCase.comes(leads), ...wayCase.comes(goes),
      promised("both keep their distance", here(), during(at("goes/land2"), null), { type: "distance", from: onPart("b", "sternum"), to: onPart("a", "sternum") }, { least: 0.85 * gap, most: 1.15 * gap }),
    ],
  });
}

const FACING = { x: 0, y: 0, z: -1 } as const;

const PACES = {
  slow: { step: 0.56, seconds: 0.68, arms: { swings: 0.1 } }, normal: { step: 0.78, seconds: 0.52, arms: { swings: 0.18 } }, fast: { step: 0.84, seconds: 0.48, leans: 0.03, arms: { swings: 0.24 } },
} as const satisfies Record<string, IStyle>;

/** Metres of each step, seconds on the ground before it and in the air, ten metres in all. */
const RUNS = {
  jog: [[0.6, 0.28, 0.04], [0.85, 0.27, 0.07], ...even(7, [0.95, 0.26, 0.1]), [0.8, 0.27, 0.06], [0.6, 0.28, 0.04], [0.5, 0.28, 0.03]],
  run: [[0.65, 0.25, 0.04], [1, 0.22, 0.08], ...even(5, [1.2, 0.2, 0.13]), [1.05, 0.22, 0.08], [0.8, 0.25, 0.05], [0.5, 0.27, 0.03]],
  sprint: [[0.7, 0.2, 0.04], [0.85, 0.18, 0.06], [1.1, 0.16, 0.08], [1.3, 0.14, 0.1], ...even(2, [1.4, 0.13, 0.11]), [1.2, 0.15, 0.09], [0.95, 0.18, 0.07], [0.7, 0.2, 0.05], [0.4, 0.22, 0.03]],
} as const satisfies Record<string, Parameters<typeof runWay.paced>[0]>;

function even(count: number, row: Parameters<typeof runWay.paced>[0][number]): Parameters<typeof runWay.paced>[0] {
  return Array.from({ length: count }, () => row);
}
