import type { IAutoMovieMotionFrameSample, IAutoMovieRigidTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { framePrepareTransform } from "./framePrepareTransform";
import type { AutoMovieEngineMotionFrame } from "../../motion/AutoMovieEngineMotionFrame";

const identity = { x: 0, y: 0, z: 0, w: 1 };

function reader(entity: string, root: (t: number) => IAutoMovieRigidTransform, rate: (t: number) => IAutoMovieMotionFrameSample | null = () => null): AutoMovieEngineMotionFrame.IReader<unknown> {
  return {
    entity,
    root,
    link: () => root,
    site: () => root,
    segment: () => root,
    rate: () => rate,
    cycle: () => undefined,
    instant: () => undefined,
    claims: () => [],
    restsThrough: () => false,
  };
}

describe("framePrepareTransform", () => {
  const scope: AutoMovieEngineMotionFrame.IScope<unknown> = {
    actor: "actor",
    reader: (entity) => reader(entity, (t) => ({ position: { x: 2 * t, y: 0, z: 0 }, rotation: identity })),
  };
  const shape = { type: "offset" as const, of: { type: "root" as const }, transform: { position: { x: 0, y: 1, z: 0 }, rotation: identity } };

  test("reads the target's world frame at each time", () => {
    const at = framePrepareTransform(scope, shape)(shape);
    assert.deepEqual(at(0.5).position, { x: 1, y: 1, z: 0 });
    assert.deepEqual(at(2).position, { x: 4, y: 1, z: 0 });
  });

  test("binds new values to the same prepared shape", () => {
    const bind = framePrepareTransform(scope, shape);
    const raised = bind({ ...shape, transform: { position: { x: 0, y: 5, z: 0 }, rotation: identity } });
    assert.deepEqual(raised(1).position, { x: 2, y: 5, z: 0 });
  });
});
