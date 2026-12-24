import type { IAutoMovieResolvedFrame, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createContext } from "../motion-measuring/createContext";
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

  test("a frame is compared with the place to which its additions led it", (): void => {
    const { staging, schedule, motion } = writeBoom(30);
    const context = createContext({ staging, schedule, motion, tracks: [] }, null);
    const during = { start: 1, end: 2 };
    const added = { addition: 7, target: 0, frame: WORLD, seen: WORLD, move: still("place", [0, 0.01, 0], 1, 2), turn: still("place", [0, 0, 0], 1, 2) };
    const found = takenFrames(context, { place: still("place", [0.1, 0.004, 0], 1, 2), attitude: null }, [added], during);
    assert.ok(typeof found !== "string");
    // What the frame lacks across the addition was not taken from it.
    near(found[0]?.taken, 0.004);
    near(found[0]?.size, 0.01);
  });
});
