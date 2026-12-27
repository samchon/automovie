import type { IAutoMovieResolvedRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createDrive } from "../test/trial/createDrive";
import { withTimed } from "../test/trial/withTimed";
import type { IRigWeight } from "./IRigWeight";
import { weighRig } from "./weighRig";
import { weighUnknowns } from "./weighUnknowns";

test("a rig is weighed once with the seconds, and the same whoever weighs it", (): void => {
  withTimed(createDrive([]), ({ staging, weights }): void => {
    assert.ok(weights !== undefined);
    const part = { unknowns: staging.bodies.map((_, body) => ({ body, root: true, coordinates: new Int32Array(0) })) };
    const weigh = (known: Parameters<typeof weighUnknowns>[0]["weights"], bodies = part) =>
      weighUnknowns({ staging, part: bodies, stated: () => true, bases: [], ...(known && { weights: known }) }).costs;
    assert.deepEqual(weigh(weights), weigh(undefined));
    for (const { rig } of staging.bodies) assert.deepEqual(weights.get(rig), weighRig(rig));
    const { rig } = staging.bodies[0]!;
    const other = { turn: 5, shift: 7, coordinates: new Float64Array(rig.coordinates.length) };
    const alone = { unknowns: part.unknowns.slice(0, 1) };
    assert.deepEqual([...weigh(new Map([[rig, other]]), alone)], [7, 7, 7, 5, 5, 5]);
  });
});

test("a metre costs every body as much as the one of the greatest reach, and a turn costs each its own", (): void => {
  withTimed(createDrive([]), ({ staging }): void => {
    const [large, small] = [0, 1].map((body) => staging.bodies[body]!.rig) as [IAutoMovieResolvedRig, IAutoMovieResolvedRig];
    const weightOf = (rig: IAutoMovieResolvedRig, turn: number, shift: number): readonly [IAutoMovieResolvedRig, IRigWeight] =>
      [rig, { turn, shift, coordinates: new Float64Array(rig.coordinates.length).fill(turn) }];
    const weights = new Map([weightOf(large, 2, 0.5), weightOf(small, 1, 100)]);
    const costsOf = (bodies: readonly number[]): readonly number[] => Array.from(weighUnknowns({
      staging, stated: () => true, bases: [], weights, part: { unknowns: bodies.map((body) => ({ body, root: true, coordinates: new Int32Array(0) })) },
    }).costs);
    const [first, second] = [[0.5, 0.5, 0.5, 2, 2, 2], [100, 100, 100, 1, 1, 1]];
    assert.deepEqual([costsOf([0]), costsOf([1])], [first, second]);
    assert.deepEqual(costsOf([0, 1]), [...first, 0.5, 0.5, 0.5, 1, 1, 1]);
  });
});
