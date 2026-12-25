import type { IAutoMovieFrameReference, IAutoMovieStagingStatement } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { during } from "../../../internal/statement/during";
import { here } from "../../../internal/test/here";
import { onPart } from "../../../internal/statement/onPart";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen as seen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { limbs } from "./limbs";
import { promised } from "./promised";
import { runWay } from "./runWay";
import { walkWay } from "./walkWay";
import { wayCase } from "./wayCase";

/**
 * Ways over a level floor: steps of all lengths, back, aside, round an obstacle, low, with a stop,
 * and turns on the spot. The person stands before each of them and after it.
 *
 * All steps, seconds and distances are chosen. A way is counted in the legs of whoever walks it,
 * and one round an obstacle in metres.
 */
export function locomotionCases(): readonly IStagedCase[] {
  const eight = (step: number, seconds: number) => ({ steps: walkWay.along({ points: [{ z: 8.6 }], step }), seconds });
  const four = walkWay.along({ points: [{ z: 4.3 }], step: 0.67 });
  const aside = walkWay.along({ points: [{ z: 4.3 }], step: 0.45, first: "left", faces: 90, closes: true });
  const back = walkWay.along({ points: [{ z: -2.15 }], step: 0.43, faces: 0 });
  return [
    travelled("walk", { steps: four, seconds: 0.6, still: 0.5 }, () => [seen.moved(onPart("a"), "goes/begin", "goes/still", { most: limbs.leg(0.032) })], 0.7),
    wayCase("locomotion-travel-run", {
      goes: wayCase.runs({ by: "leg", steps: runWay.paced([[0.54, 0.28, 0.04], [0.75, 0.27, 0.06], ...Array.from({ length: 6 }, () => [0.91, 0.26, 0.09] as const), [0.81, 0.27, 0.06], [0.59, 0.28, 0.04], [0.43, 0.28, 0.03]]) }),
      also: () => [seen.moved(onPart("a"), "goes/land4", "goes/land6", { least: limbs.leg(1.5) }, AXES.ahead)],
    }),
    travelled("backpedal", { steps: back, seconds: 0.62, arms: { swings: 0.1 } }, () => [faces([1, 0, 0], ["goes/land2", `goes/land${back.length}`])]),
    travelled("facing", { steps: aside, seconds: 0.4, arms: { swings: 0.035 } }, () => [faces([0, 0, -1], ["goes/land4", `goes/land${aside.length}`])]),
    // The same way in the same time.
    travelled("short-steps", eight(0.47, 0.44), () => [seen.moved(onPart("a"), "goes/land4", "goes/land6", { least: limbs.leg(0.75), most: limbs.leg(1.18) }, AXES.ahead)]),
    travelled("long-steps", eight(0.91, 0.85), () => [seen.moved(onPart("a"), "goes/land4", "goes/land6", { least: limbs.leg(1.6) }, AXES.ahead)]),
    travelled("still-arms", { steps: four, seconds: 0.62, arms: { swings: 0 } }, () => SIDES.map((side) => seen.past(`${side}Palm`, onPart("a"), AXES.ahead, ["goes/land2", "goes/land4"], { least: limbs.arm(-0.1), most: limbs.arm(0.24) }))),
    travelled("wide-arms", { steps: four, seconds: 0.62, arms: { swings: 0.59 } }, () => ["goes/land3", "goes/land4"].map((when) => seen.apart("leftPalm", "rightPalm", when, { least: limbs.arm(1.1) }))),
    travelled("elbows-out", { steps: four, seconds: 0.62, arms: { swings: 0.2, out: 0.76 } }, () => [seen.apart("leftElbow", "rightElbow", ["goes/land2", "goes/land4"], { least: limbs.arm(0.95) })]),
    travelled("speed", { steps: walkWay.along({ points: [{ z: 4.3 }], step: 0.6 }), seconds: 0.7 }, () => [seen.moved(onPart("a"), "goes/land2", "goes/land4", { least: limbs.leg(1.14), most: limbs.leg(1.31) }, AXES.ahead)]),
    aged(),
    round("navigate", true), round("navigate-hole", false),
    turned("turn-in-place", 90, [0, 0, -1]),
    // Toward a place on the right and behind.
    turned("turn-in-place-to-point", -143.13, [-0.8, 0, 0.6]),
    travelled("side-shuffle", { steps: walkWay.along({ points: [{ x: 0.65 }], step: 0.65, first: "left", faces: 0, closes: true }), seconds: 0.5 }),
    travelled("crouch-walk", { steps: walkWay.along({ points: [{ z: 4.3 }], step: 0.54 }), seconds: 0.62, lowers: -0.16, leans: 0.16 }, () => [
      ...["goes/land3", "goes/land4", "goes/land5"].map((when) => seen.moved(onPart("a"), "goes/still", when, { least: limbs.leg(-0.2), most: limbs.leg(-0.12) }, AXES.up)),
    ]),
    stopped(),
  ];
}

function travelled(name: string, walk: Omit<walkWay.IWalk, "by">, also?: () => readonly IAutoMovieStagingStatement[], rest?: number): IStagedCase {
  return wayCase(`locomotion-${name}`, { goes: wayCase.walks({ ...walk, by: "leg" }), ...(also === undefined ? {} : { also }), ...(rest === undefined ? {} : { rest }) });
}

/** The left shoulder is on one side of the right one, by which the trunk faces its way. */
function faces([x, y, z]: readonly [number, number, number], when: seen.IWhen): IAutoMovieStagingStatement {
  return seen.leans("rightUpperArm", "leftUpperArm", { x, y, z }, when, { most: 20 });
}

/** Two people go the same way in the same time. The older one takes shorter and so more steps. */
function aged(): IStagedCase {
  const [own, other] = [
    wayCase.walks({ steps: walkWay.along({ points: [{ z: 8.6 }], step: 0.72 }), by: "leg", seconds: 0.68 }),
    wayCase.walks({ id: "older goes", person: "b", steps: walkWay.along({ points: [{ z: 8.6 }], step: 0.45 }), by: "leg", seconds: 0.44, lifts: 0.03, lowers: -0.065, leans: 0.065, arms: { swings: 0.1 } }),
  ];
  return companyCase("locomotion-travel-elderly", {
    seconds: Math.max(own.lasts, other.lasts) + 0.5, persons: [{ id: "a", moves: true }, { id: "b", at: { x: 1.2, y: 0, z: 0 }, moves: true }],
    does: () => [
      own.act(), other.act(), ...wayCase.comes(own), ...wayCase.comes(other),
      seen.moved(onPart("a"), "goes/land4", "goes/land6", { least: limbs.leg(1.3) }, AXES.ahead), seen.moved(onPart("b"), "older goes/land4", "older goes/land6", { most: limbs.leg(1.02, "b") }, AXES.ahead),
    ],
  });
}

/** Round a solid or a hole on the straight line. The way is the author's. */
function round(name: string, solid: boolean): IStagedCase {
  const steps = walkWay.along({ points: [{ x: 0.95, z: 1.1 }, { x: 0.95, z: 2.9 }, { z: 4 }], step: 0.55, ends: 0 });
  const middle: IAutoMovieFrameReference = worldAt({ x: 0, y: 0, z: 2 });
  return wayCase(`locomotion-${name}`, {
    goes: wayCase.walks({ steps, by: "scene", seconds: 0.6 }),
    boxes: solid ? [placeBox({ id: "solid", half: { x: 0.5, y: 0.5, z: 0.5 }, mass: null, at: { x: 0, y: 0.5, z: 2 } })] : [],
    also: () => SIDES.map((side) => promised(`the ${side} foot stays off it`, here(), during(at("goes/begin"), null), { type: "distance", from: middle, to: onPart("a", `${side}Sole`) }, { least: 0.65 })),
  });
}

function turned(name: string, degrees: number, left: readonly [number, number, number]): IStagedCase {
  const steps = walkWay.turns(degrees);
  return travelled(name, { steps, seconds: 0.6, arms: { swings: 0 } }, () => [faces(left, `goes/land${steps.length}`)]);
}

/** A way, a stop, and the same way once more. */
function stopped(): IStagedCase {
  const two = walkWay.along({ points: [{ z: 2.15 }], step: 0.59 });
  const [first, ...others] = two;
  const steps = walkWay.then(two, [{ ...first!, waits: 0.9 }, ...others]);
  return travelled("route-with-stop", { steps, seconds: 0.6 }, () => [seen.moved(onPart("a"), "goes/begin", `goes/land${two.length}`, { least: limbs.leg(2.05), most: limbs.leg(2.25) }, AXES.ahead)]);
}
