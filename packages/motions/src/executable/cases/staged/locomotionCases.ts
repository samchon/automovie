import type { IAutoMovieFrameReference, IAutoMovieStagingStatement } from "@automovie/interface";

import { onPart } from "../../../internal/statement/onPart";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { limbs } from "./limbs";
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
  const eight = (count: number, seconds: number) => ({ steps: walkWay.along({ legs: [{ z: 8.6, steps: count }] }), seconds });
  const four = walkWay.along({ legs: [{ z: 4.3, steps: 6 }] });
  const aside = walkWay.along({ legs: [{ z: 4.3, steps: 10, turns: 2 }], first: "left", faces: 90, closes: true });
  const back = walkWay.along({ legs: [{ z: -2.15, steps: 5 }], faces: 0 });
  return [
    travelled("walk", { steps: four, seconds: 0.6, still: 0.5 }, () => [bodySeen.moved(onPart("a"), "goes/begin", "goes/still", { most: limbs.leg(0.032) })], 0.7),
    wayCase("locomotion-travel-run", {
      goes: wayCase.runs({ by: "leg", steps: [
        { z: 0.54, stands: 0.28, flies: 0.04 }, { z: 1.29, stands: 0.27, flies: 0.06 }, { z: 2.2, stands: 0.26, flies: 0.09 }, { z: 3.11, stands: 0.26, flies: 0.09 },
        { z: 4.02, stands: 0.26, flies: 0.09 }, { z: 4.93, stands: 0.26, flies: 0.09 }, { z: 5.84, stands: 0.26, flies: 0.09 }, { z: 6.75, stands: 0.26, flies: 0.09 },
        { z: 7.56, stands: 0.27, flies: 0.06 }, { z: 8.15, stands: 0.28, flies: 0.04 }, { z: 8.58, stands: 0.28, flies: 0.03 },
      ] }),
      also: () => [bodySeen.moved(onPart("a"), "goes/land4", "goes/land6", { least: limbs.leg(1.5) }, AXES.ahead)],
    }),
    travelled("backpedal", { steps: back, seconds: 0.62, on: walkWay.BACK, arms: { swings: 0.1 } }, () => [faces([1, 0, 0], ["goes/land2", `goes/land${back.length}`])]),
    travelled("facing", { steps: aside, seconds: 0.4, arms: { swings: 0.035 } }, () => [faces([0, 0, -1], ["goes/land4", `goes/land${aside.length}`])]),
    // The same way in the same time.
    travelled("short-steps", eight(18, 0.44), () => [bodySeen.moved(onPart("a"), "goes/land4", "goes/land6", { least: limbs.leg(0.75), most: limbs.leg(1.18) }, AXES.ahead)]),
    travelled("long-steps", eight(9, 0.85), () => [bodySeen.moved(onPart("a"), "goes/land4", "goes/land6", { least: limbs.leg(1.6) }, AXES.ahead)]),
    travelled("still-arms", { steps: four, seconds: 0.62, arms: { swings: 0 } }, () => SIDES.map((side) => bodySeen.past(`${side}Palm`, onPart("a"), AXES.ahead, ["goes/land2", "goes/land4"], { least: limbs.arm(-0.1), most: limbs.arm(0.24) }))),
    travelled("wide-arms", { steps: four, seconds: 0.62, arms: { swings: 0.59 } }, () => ["goes/land3", "goes/land4"].map((when) => bodySeen.apart("leftPalm", "rightPalm", when, { least: limbs.arm(1.1) }))),
    travelled("elbows-out", { steps: four, seconds: 0.62, arms: { swings: 0.2, out: 0.76 } }, () => [bodySeen.apart("leftElbow", "rightElbow", ["goes/land2", "goes/land4"], { least: limbs.arm(0.95) })]),
    travelled("speed", { steps: walkWay.along({ legs: [{ z: 4.3, steps: 7 }] }), seconds: 0.7 }, () => [bodySeen.moved(onPart("a"), "goes/land2", "goes/land4", { least: limbs.leg(1.14), most: limbs.leg(1.31) }, AXES.ahead)]),
    aged(),
    round("navigate", true), round("navigate-hole", false),
    turned("turn-in-place", 90, 2, [0, 0, -1]),
    // Toward a place on the right and behind.
    turned("turn-in-place-to-point", -143.13, 4, [-0.8, 0, 0.6]),
    travelled("side-shuffle", { steps: walkWay.along({ legs: [{ x: 0.65, steps: 1 }], first: "left", faces: 0, closes: true }), seconds: 0.5 }),
    travelled("crouch-walk", { steps: walkWay.along({ legs: [{ z: 4.3, steps: 8 }] }), seconds: 0.62, lowers: -0.16, leans: 0.16 }, () => [
      ...["goes/land3", "goes/land4", "goes/land5"].map((when) => bodySeen.moved(onPart("a"), "goes/still", when, { least: limbs.leg(-0.2), most: limbs.leg(-0.12) }, AXES.up)),
    ]),
    stopped(),
  ];
}

function travelled(name: string, walk: Omit<walkWay.IWalk, "by">, also?: () => readonly IAutoMovieStagingStatement[], rest?: number): IStagedCase {
  return wayCase(`locomotion-${name}`, { goes: wayCase.walks({ ...walk, by: "leg" }), ...(also === undefined ? {} : { also }), ...(rest === undefined ? {} : { rest }) });
}

/** The left shoulder is on one side of the right one, by which the trunk faces its way. */
function faces([x, y, z]: readonly [number, number, number], when: bodySeen.IWhen): IAutoMovieStagingStatement {
  return bodySeen.leans("rightUpperArm", "leftUpperArm", { x, y, z }, when, { most: 20 });
}

/** Two people go the same way in the same time. The older one takes shorter and so more steps. */
function aged(): IStagedCase {
  const [own, other] = [
    wayCase.walks({ steps: walkWay.along({ legs: [{ z: 8.6, steps: 12 }] }), by: "leg", seconds: 0.68 }),
    wayCase.walks({ id: "older goes", person: "b", steps: walkWay.along({ legs: [{ z: 8.6, steps: 19 }] }), by: "leg", seconds: 0.44, lifts: 0.03, lowers: -0.065, leans: 0.065, arms: { swings: 0.1 } }),
  ];
  return companyCase("locomotion-travel-elderly", {
    seconds: Math.max(own.lasts, other.lasts) + 0.5, persons: [{ id: "a", moves: true }, { id: "b", at: { x: 1.2, y: 0, z: 0 }, moves: true }],
    does: () => [
      own.act(), other.act(), ...wayCase.comes(own), ...wayCase.comes(other),
      bodySeen.moved(onPart("a"), "goes/land4", "goes/land6", { least: limbs.leg(1.3) }, AXES.ahead), bodySeen.moved(onPart("b"), "older goes/land4", "older goes/land6", { most: limbs.leg(1.02, "b") }, AXES.ahead),
    ],
  });
}

/** Round a solid or a hole on the straight line. The way is the author's. */
function round(name: string, solid: boolean): IStagedCase {
  const steps = walkWay.along({ legs: [{ x: 0.95, z: 1.1, steps: 3 }, { x: 0.95, z: 2.9, steps: 3 }, { z: 4, steps: 3 }], ends: { degrees: 0, steps: 1 } });
  const middle: IAutoMovieFrameReference = worldAt({ x: 0, y: 0, z: 2 });
  return wayCase(`locomotion-${name}`, {
    goes: wayCase.walks({ steps, by: "scene", seconds: 0.6 }),
    boxes: solid ? [placeBox({ id: "solid", half: { x: 0.5, y: 0.5, z: 0.5 }, mass: null, at: { x: 0, y: 0.5, z: 2 } })] : [],
    also: () => SIDES.map((side) => bodySeen.apart(`${side}Sole`, middle, ["goes/begin", null], { least: 0.65 })),
  });
}

function turned(name: string, degrees: number, count: number, left: readonly [number, number, number]): IStagedCase {
  const steps = walkWay.turns(degrees, count);
  return travelled(name, { steps, seconds: 0.6, arms: { swings: 0 } }, () => [faces(left, `goes/land${steps.length}`)]);
}

/** A way, a stop, and the same way once more. */
function stopped(): IStagedCase {
  const two = walkWay.along({ legs: [{ z: 2.15, steps: 4 }] });
  const [first, ...others] = two;
  const steps = walkWay.then(two, [{ ...first!, waits: 0.9 }, ...others]);
  return travelled("route-with-stop", { steps, seconds: 0.6 }, () => [bodySeen.moved(onPart("a"), "goes/begin", `goes/land${two.length}`, { least: limbs.leg(2.05), most: limbs.leg(2.25) }, AXES.ahead)]);
}
