import type { IAutoMovieResolvedFrame, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createContext } from "../motion-measuring/createContext";
import { stageOne } from "../test/stageOne";
import { createRowRig } from "../test/trial/createRowRig";
import { writeBoom } from "../test/writeBoom";
import type { ITaken } from "./ITaken";
import { takenFrames } from "./takenFrames";
import { takenValues } from "./takenValues";

const WORLD: IAutoMovieResolvedFrame = {
  type: "fixed", body: -1, link: -1, site: -1, transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
};

/** A curve that stands at some values from one second to another. */
function still(kind: IAutoMovieStagedCurve["kind"], values: readonly number[], start: number, end: number): IAutoMovieStagedCurve {
  return {
    kind, width: values.length as IAutoMovieStagedCurve["width"], times: Float64Array.of(start, end),
    coefficients: Float64Array.from(values.flatMap((value) => [value, 0, 0, 0])),
  };
}

describe("What corrections took from additions", (): void => {
  const near = (value: number | undefined, wanted: number): void => assert.ok(value !== undefined && Math.abs(value - wanted) < 1e-9, `${value} is not ${wanted}`);

  test.each([16, 32])("consecutive scalar shifts visit only their own cuts across %i intervals", (count) => {
    const { links, joints } = createRowRig("lever", ["bend"]);
    const motion = (value: number) => stageOne(
      { links: links.map(({ id }) => id), joints },
      [{ times: [0, 1], coefficients: [value, 0, 0, 0] }],
    );
    let lengths = 0;
    const parts = new Proxy(Array.from({ length: count }, (_, i) => ({
      body: 0, coordinate: 0, statement: i, curve: still("scalar", [1], i / count, (i + 1) / count),
    })).reverse(), {
      get(target, key, receiver) {
        if (key === "length") ++lengths;
        return Reflect.get(target, key, receiver);
      },
    });
    const found = takenValues(motion(0), motion(1), parts);
    assert.deepEqual(found, parts.map(({ statement }) => ({ addition: statement, size: 1, taken: 1 })));
    assert.ok(lengths <= 4 * count, String(lengths));
  });

  test.each([16, 32])("consecutive frame shifts read %i intervals and goals in declaration order", (count) => {
    const context = createContext(writeBoom(30), null);
    let intervals = 0;
    let goals = 0;
    const parts = Array.from({ length: count }, (_, i) => {
      const start = 1 + i / count;
      const end = 1 + (i + 1) / count;
      const goal = still("place", [0, (i + 1) / count, 0], start, end);
      return {
        addition: i, target: 0, frame: WORLD, seen: WORLD,
        get interval() { ++intervals; return { start, end }; },
        move: still("place", [0, 1, 0], start, end), turn: still("place", [0, 0, 0], start, end),
        wanted: [{ statement: i, target: 0, place: { ...goal, get kind() { ++goals; return goal.kind; } }, attitude: null }],
      };
    }).reverse();
    const found = takenFrames(context, parts);
    assert.deepEqual(found, parts.flatMap(({ addition }) => [
      { addition, size: 1, taken: (addition + 1) / count },
      { addition, size: 0, taken: 0 },
    ]));
    assert.ok(intervals <= 8 * count && goals <= 8 * count, JSON.stringify({ intervals, goals }));
  });

  test("a correction against an addition takes from it, shared by size, and one along it takes nothing", (): void => {
    const { staging, motion: laid } = writeBoom(30);
    const body: number = staging.bodies.findIndex(({ id }) => id === "excavator");
    const coordinate: number = staging.bodies[body]!.rig.coordinates.findIndex(({ of }) => of === "boom");
    const part = (statement: number, value: number, start: number, end: number) => ({ statement, body, coordinate, curve: still("scalar", [value], start, end) });
    const taken = (highest: number, ...parts: readonly ReturnType<typeof part>[]): readonly ITaken[] => takenValues(writeBoom(highest).motion, laid, parts);
    // The boom is highest at 3 seconds, and there the correction of one degree is greatest.
    const [alone] = taken(29, part(7, 2, 1, 5));
    near(alone?.taken, 1);
    near(alone?.size, 2);
    const [greater, less] = taken(29, part(7, 3, 1, 5), part(8, 1, 1, 5));
    near(greater?.taken, 0.75);
    near(less?.taken, 0.25);
    // One that has ended by then bears nothing of what is corrected afterwards.
    const [, ended] = taken(29, part(7, 2, 1, 5), part(8, 2, 0, 0.001));
    assert.ok(ended !== undefined && ended.taken < 0.01);
    near(taken(31, part(7, 2, 1, 5))[0]?.taken, 0);
  });

  test("a shared loss peaks between the turns of the parts and at a common cap", () => {
    const { links, joints } = createRowRig("lever", ["bend"]);
    const motion = (a: number, b: number) => stageOne(
      { links: links.map(({ id }) => id), joints },
      [{ times: [0, 1], coefficients: [a, b, 0, 0] }],
    );
    const a = { body: 0, coordinate: 0, statement: 3, curve: motion(0, 1).curves[0]! };
    const b = { ...a, statement: 4, curve: still("scalar", [1], 0, 1) };
    // A = t, B = 1. The played value 2t loses 1-t from the sum.
    // The first share peaks at sqrt(2)-1, the second at the start.
    for (const parts of [[a, b], [b, a]]) {
      const found = takenValues(motion(0, 2), motion(1, 1), parts);
      near(found.find(({ addition }) => addition === 3)?.taken, 3 - 2 * Math.sqrt(2));
      near(found.find(({ addition }) => addition === 4)?.taken, 1);
    }
    // With B = -1 the correction -4(1-t) still divides by 1+t,
    // and reaches that total exactly at 0.6. B never opposes it.
    const opposite = { ...b, curve: still("scalar", [-1], 0, 1) };
    const [first, second] = takenValues(motion(-5, 5), motion(-1, 1), [a, opposite]);
    near(first?.taken, 0.6);
    near(second?.taken, 0);
  });

  test("what a joint stop took is read from the curve that was asked", () => {
    const { links, joints } = createRowRig("lever", ["bend"]);
    const motion = (...coefficients: [number, number, number, number]) => stageOne(
      { links: links.map(({ id }) => id), joints },
      [{ times: [0, 1], coefficients }],
    );
    // The additions rise to 8 and 4 above a base of 40, and the joint stops at 46.
    const line = (statement: number, rise: number) =>
      ({ body: 0, coordinate: 0, statement, curve: motion(0, rise, 0, 0).curves[0]! });
    const [parts, asked] = [[line(3, 8), line(4, 4)], motion(40, 12, 0, 0).curves[0]!];
    const rising = { ...asked, times: Float64Array.of(0, 0.5, 1) };
    const stopped = stageOne({ links: links.map(({ id }) => id), joints },
      [{ times: [0, 0.5, 1], coefficients: [40, 12, 0, 0, 46, 0, 0, 0] }]);
    for (const curve of [asked, { ...rising, coefficients: Float64Array.of(40, 12, 0, 0, 46, 12, 0, 0) }]) {
      const [first, second] = takenValues(stopped, stopped, parts, 1e-3, curve);
      near(first?.taken, 4);
      near(first?.size, 8);
      near(second?.taken, 2);
    }
    // Without what was asked the stopped motion shows no loss, and one that never stopped has none.
    near(takenValues(stopped, stopped, parts)[0]?.taken, 0);
    const free = motion(40, 12, 0, 0);
    near(takenValues(free, free, parts, 1e-3, asked)[0]?.taken, 0);
    // A base that already lies beyond the stop leaves nothing of what is added to it.
    const [whole] = takenValues(motion(46, 0, 0, 0), motion(46, 0, 0, 0), [line(3, 8)], 1e-3, motion(50, 8, 0, 0).curves[0]!);
    near(whole?.taken, 8);
  });

  test("a frame is compared with the place to which its additions led it", (): void => {
    const { staging, schedule, motion } = writeBoom(30);
    const context = createContext({ staging, schedule, motion, tracks: [] }, null);
    const during = { start: 1, end: 2 };
    const added = { addition: 7, target: 0, frame: WORLD, seen: WORLD, move: still("place", [0, 0.01, 0], 1, 2), turn: still("place", [0, 0, 0], 1, 2) };
    const found = takenFrames(context, [{
      ...added, interval: during,
      wanted: [{ statement: 7, target: 0, place: still("place", [0.1, 0.004, 0], 1, 2), attitude: null }],
    }]);
    assert.ok(found[0] && !("missing" in found[0]));
    // What the frame lacks across the addition was not taken from it.
    near(found[0]?.taken, 0.004);
    near(found[0]?.size, 0.01);
  });
});
