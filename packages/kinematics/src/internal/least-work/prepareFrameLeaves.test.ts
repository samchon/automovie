import type { IAutoMovieResolvedFrame, IAutoMovieResolvedFrameDerived } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { GROUND_RIG } from "../test/GROUND_RIG";
import { TWO_LEGGED_RIG } from "../test/TWO_LEGGED_RIG";
import { stateBodies } from "../test/stateBodies";
import { leafBodies } from "./leafBodies";
import { prepareFrameLeaves } from "./prepareFrameLeaves";

const linkOf = (body: number, link: number = 0): IAutoMovieResolvedFrame =>
  ({ type: "fixed", body, link, site: -1, transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } });

const derive = (type: IAutoMovieResolvedFrameDerived["rule"]["type"], of: readonly IAutoMovieResolvedFrame[], bodies: readonly number[] = []): IAutoMovieResolvedFrame =>
  ({ type: "derived", rule: { type } as IAutoMovieResolvedFrameDerived["rule"], of, bodies: Int32Array.from(bodies), statements: new Int32Array(0), moment: -1 });

test("the bodies of the links of a frame are told without weighing, and each body is weighed once for all relations", (): void => {
  const { staging } = stateBodies({
    bodies: [{ rig: TWO_LEGGED_RIG, id: "one" }, { rig: TWO_LEGGED_RIG, id: "two" }, { rig: GROUND_RIG, id: "board" }], statements: [],
  });
  let weighed: number = 0;
  const bodies = staging.bodies.map((one) => ({ ...one, get rig() {
    ++weighed;
    return one.rig;
  } }));
  const listLeaves = prepareFrameLeaves({ bodies });
  const held: readonly AutoMovieKinematicsFrameReading.IRelation[] = [{ a: linkOf(0, 1), b: linkOf(2), lead: 1 }];
  const both: readonly AutoMovieKinematicsFrameReading.IRelation[] = [...held, { a: linkOf(1), b: linkOf(0), lead: 1 }];
  const mass: IAutoMovieResolvedFrame = derive("mass", [], [0]);
  const frames: readonly (readonly [frame: IAutoMovieResolvedFrame, alone: readonly number[], carrying: readonly number[]])[] = [
    [linkOf(1, 2), [1], [1]],
    [linkOf(-1), [-1], [-1]],
    [mass, [0], [0, 2]],
    [derive("mass", [], [1]), [1], [0, 1, 2]],
    [derive("between", [linkOf(2), mass]), [2, 0], [2, 0]],
    [derive("projected", [linkOf(1)], [2]), [1, 2], [1, 2]],
    [derive("held", [mass]), [], []],
    [derive("delayed", [linkOf(0)]), [], []],
    [derive("offset", [derive("held", [linkOf(0)])]), [], []],
  ];
  for (const [frame, alone, carrying] of frames)
    for (const [relations, expected] of [[[], alone], [both, carrying]] as const) {
      const leaves = listLeaves(relations, frame);
      assert.deepEqual([...new Set(leafBodies(relations, frame))], expected);
      assert.deepEqual([...new Set(leaves.map(({ body }) => body))], expected);
      if (frame === mass) assert.ok(leaves.filter(({ body }) => body === 0).length > 3);
    }
  assert.equal(weighed, 3);
});
