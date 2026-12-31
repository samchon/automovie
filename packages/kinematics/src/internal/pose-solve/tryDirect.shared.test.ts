import type { IAutoMovieRig, IAutoMovieRigAxis, IAutoMovieRigJoint } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { askPose } from "../test/askPose";
import { stateBodies } from "../test/stateBodies";
import { onBody } from "../test/trial/onBody";
import { wishFrame } from "../test/wishFrame";
import { beginPose } from "./beginPose";
import { readState } from "./readState";
import { searchPose } from "./searchPose";
import { stateProblem } from "./stateProblem";
import { tryDirect } from "./tryDirect";

const ARMS = 8;
const LENGTHS: readonly number[] = [0.3, 0.3, 0.1];
const BENT: readonly number[] = [40, -80, 30];
const STILL = { x: 0, y: 0, z: 0, w: 1 } as const;

type Place = readonly [y: number, z: number];

/** Where the tip of one arm stands, and how each of its hinges moves it, from the angles alone. */
function placeArm(carrier: Place, degrees: ArrayLike<number>): { readonly tip: Place; readonly slopes: readonly Place[] } {
  let angle = 0;
  const bars = LENGTHS.map((length, i): Place => {
    angle += degrees[i]! * Math.PI / 180;
    return [length * Math.cos(angle), length * Math.sin(angle)];
  });
  const from = (first: number): Place => bars.slice(first).reduce<Place>(([y, z], bar) => [y + bar[0], z + bar[1]], [0, 0]);
  const [y, z] = from(0);
  return {
    tip: [carrier[0] + y, carrier[1] + z],
    slopes: LENGTHS.map((_, i): Place => { const [up, on] = from(i); return [-on, up]; }),
  };
}

/** A carrier that slides in a plane and bears arms of three hinges. The angles are those of the first arm. */
function carryArms(first: readonly number[], shoulder: Pick<IAutoMovieRigAxis, "range">): IAutoMovieRig {
  const slide = (id: string, y: number, z: number): IAutoMovieRigAxis =>
    ({ id, motion: "slide", direction: { x: 0, y, z }, range: { least: -1, most: 1 }, rest: 0 });
  const arms = Array.from({ length: ARMS }, (_, arm) => LENGTHS.map((_, bar) => `arm-${arm}-${bar}`));
  return {
    type: "rig", id: "carrier",
    links: ["base", "body", ...arms.flat()].map((id) => ({ id, mass: null, solids: [] })),
    joints: [
      { id: "body", parent: "base", child: "body", frame: { position: { x: 0, y: 0, z: 0 }, rotation: STILL },
        motion: { type: "axes", axes: [slide("up", 1, 0), slide("on", 0, 1)] } },
      ...arms.flatMap((bars, arm) => bars.map((id, bar): IAutoMovieRigJoint => ({
        id, parent: bars[bar - 1] ?? "body", child: id,
        frame: { position: bar === 0 ? { x: arm, y: 0, z: 0 } : { x: 0, y: LENGTHS[bar - 1]!, z: 0 }, rotation: STILL },
        motion: { type: "axes", axes: [{
          id: "turn", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -170, most: 170 },
          rest: (arm === 0 ? first : BENT)[bar]!, ...(arm === 0 && bar === 0 && shoulder),
        }] },
      }))),
    ],
    sites: arms.map((bars, arm) => ({
      id: `tip-${arm}`, surface: { type: "point" },
      on: { type: "link", id: bars.at(-1)!, frame: { position: { x: 0, y: LENGTHS.at(-1)!, z: 0 }, rotation: STILL } },
    })),
  };
}

/** Ask each tip for a place near the one where it stands. */
function askTips({ first = BENT, shift = [0, 0.02], range = { least: -170, most: 170 }, against = false }: {
  readonly first?: readonly number[];
  readonly shift?: Place;
  readonly range?: IAutoMovieRigAxis["range"];
  readonly against?: boolean;
}) {
  const wanted = Array.from({ length: ARMS }, (_, arm): Place => {
    const [y, z] = placeArm([0, 0], arm === 0 ? first : BENT).tip;
    return arm === 0
      ? [y + shift[0], z + shift[1]]
      : [y + (arm % 2 === 0 ? 0.004 : -0.004), z + 0.004 * (arm % 3 - 1)];
  });
  const stated = stateBodies({
    bodies: [{ rig: carryArms(first, { range }), fixed: true }],
    statements: [
      ...wanted.map(([y, z], arm) =>
        wishFrame({ id: `holds-${arm}`, rank: 10, of: onBody("carrier", `tip-${arm}`), hold: { y, z } })),
      // The same tip cannot stand 20 mm beside its own place too.
      ...(against ? [wishFrame({ id: "against", rank: 1000, of: onBody("carrier", "tip-0"), hold: { y: wanted[0]![0] + 0.02 } })] : []),
    ],
  });
  return { wanted, problem: stateProblem(askPose(stated, { rounds: 20 })) };
}

/** Solve and tell whether the matrix of all rows was stored, each with its whole band. */
function solve(problem: ReturnType<typeof stateProblem>) {
  const start = readState(problem, beginPose(problem), undefined, true);
  const original = globalThis.Float64Array;
  let whole = false;
  try {
    globalThis.Float64Array = new Proxy(original, {
      construct(target, args) {
        const made = Reflect.construct(target, args) as Float64Array;
        // Two rows for each arm. The last one that a shift joins to the first lies two rows before the end.
        whole ||= made.length === 2 * ARMS * (2 * ARMS - 1);
        return made;
      },
    });
    return { ...tryDirect(problem, start, 20), whole };
  } finally {
    globalThis.Float64Array = original;
  }
}

const armOf = (values: Float64Array, arm: number): Float64Array =>
  values.slice(2 + LENGTHS.length * arm, 2 + LENGTHS.length * (arm + 1));

describe("many held places on one carrier", (): void => {
  test("each arm is eliminated by itself, and all of them meet with the least departure, also at a stop", (): void => {
    for (const stop of [null, 40.5]) {
      const { wanted, problem } = askTips(stop === null ? {} : { range: { least: 39.5, most: stop } });
      const { state, whole } = solve(problem);
      assert.ok(state !== null);
      assert.equal(whole, false);
      const { values } = state.pose.bodies[0]!;
      const { offsets, weights } = state.ease;
      const [up, on] = [values[0]!, values[1]!];
      assert.ok(Math.abs(on) > 1e-4, "the carrier helps the arm that has to go furthest");
      if (stop !== null) assert.ok(Math.abs(values[2]! - stop) <= 1e-9, `the shoulder ends at ${values[2]}`);

      // At the least departure the holds of an arm pull its hinges back, and all of them together the carrier.
      const pulls = offsets.map((offset, unknown) => offset * weights[unknown]!);
      const slack = 1e-2 * Math.max(...pulls.map(Math.abs));
      const total: [number, number] = [0, 0];
      for (const [arm, [y, z]] of wanted.entries()) {
        const { tip, slopes } = placeArm([up, on], armOf(values, arm));
        assert.ok(Math.abs(tip[0] - y) <= 1.01e-4 && Math.abs(tip[1] - z) <= 1.01e-4, `arm ${arm} ends at ${tip}`);
        const pull = armOf(pulls, arm);
        // The last two hinges give both loads, and the shoulder has to agree unless its stop holds it.
        const [, [a, b], [c, d]] = slopes as readonly [Place, Place, Place];
        const size = a * d - b * c;
        const loads: Place = [(pull[1]! * d - b * pull[2]!) / size, (a * pull[2]! - pull[1]! * c) / size];
        const shoulder = slopes[0]![0] * loads[0] + slopes[0]![1] * loads[1] - pull[0]!;
        if (arm > 0 || stop === null) assert.ok(Math.abs(shoulder) <= slack, `arm ${arm} leaves ${shoulder}`);
        else assert.ok(shoulder > slack, "without its stop the shoulder would turn further");
        total[0] += loads[0];
        total[1] += loads[1];
      }
      for (const axis of [0, 1] as const)
        assert.ok(Math.abs(total[axis] - pulls[axis]!) <= ARMS * slack, `the carrier bears ${total[axis]} for ${pulls[axis]}`);
    }
  });

  test("an arm at its full length has no pull along itself, so the whole matrix answers", (): void => {
    const { wanted, problem } = askTips({ first: [0, 0, 0], shift: [0, 0.004] });
    const { state, whole } = solve(problem);
    assert.ok(state !== null);
    assert.equal(whole, true);
    const { values } = state.pose.bodies[0]!;
    for (const [arm, [y, z]] of wanted.entries()) {
      const { tip } = placeArm([values[0]!, values[1]!], armOf(values, arm));
      assert.ok(Math.abs(tip[0] - y) <= 1.01e-4 && Math.abs(tip[1] - z) <= 1.01e-4, `arm ${arm} ends at ${tip}`);
    }
  });

  test("a weaker wish that contradicts one of the places takes none of them away", (): void => {
    const { wanted, problem } = askTips({ against: true });
    assert.equal(solve(problem).state, null);
    const { state } = searchPose(problem);
    const { values } = state.pose.bodies[0]!;
    for (const [arm, [y, z]] of wanted.entries()) {
      const { tip } = placeArm([values[0]!, values[1]!], armOf(values, arm));
      assert.ok(Math.abs(tip[0] - y) <= 1e-3 && Math.abs(tip[1] - z) <= 1e-3, `arm ${arm} ends at ${tip}`);
    }
  });
});
