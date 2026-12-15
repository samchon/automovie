import { nclose, vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionFrameSample, IAutoMovieRigidTransform } from "@automovie/interface";

import { framePrepareTransform } from "./framePrepareTransform";
import type { AutoMovieCoreMotionFrame } from "../../motion/evaluation/AutoMovieCoreMotionFrame";

const identity = { x: 0, y: 0, z: 0, w: 1 };

function reader(entity: string, root: (t: number) => IAutoMovieRigidTransform, rate: (t: number) => IAutoMovieMotionFrameSample | null = () => null): AutoMovieCoreMotionFrame.IReader<unknown> {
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
  const scope: AutoMovieCoreMotionFrame.IScope<unknown> = {
    actor: "actor",
    reader: (entity) => reader(entity, (t) => ({ position: { x: 2 * t, y: 0, z: 0 }, rotation: identity })),
  };
  const shape = { type: "offset" as const, of: { type: "root" as const }, transform: { position: { x: 0, y: 1, z: 0 }, rotation: identity } };

  test("reads the target's world frame at each time", () => {
    const at = framePrepareTransform(scope, shape)(shape);
    assert.deepEqual(at(0.5).position, { x: 1, y: 1, z: 0 });
    assert.deepEqual(at(2).position, { x: 4, y: 1, z: 0 });
  });

  test("reads link, site and segment targets through the reader's own members", () => {
    const at = (height: number) => (t: number): IAutoMovieRigidTransform => ({ position: { x: 2 * t, y: height, z: 0 }, rotation: identity });
    const raised: AutoMovieCoreMotionFrame.IScope<unknown> = {
      actor: "actor",
      reader: (entity) => ({
        ...reader(entity, at(0)),
        link: () => at(0.35),
        site: () => at(1.1),
        segment: (_link: string, share: number) => at(0.35 * share),
      }),
    };
    for (const [target, height] of [
      [{ type: "link", link: "axle" }, 0.35],
      [{ type: "site", entity: "cart", site: "handle" }, 1.1],
      [{ type: "segment", link: "axle", share: 0.5 }, 0.175],
    ] as const)
      assert.ok(nclose(framePrepareTransform(raised, target)(target)(0.9).position.y, height));
  });

  test("binds new values to the same prepared shape", () => {
    const bind = framePrepareTransform(scope, shape);
    const raised = bind({ ...shape, transform: { position: { x: 0, y: 5, z: 0 }, rotation: identity } });
    assert.deepEqual(raised(1).position, { x: 2, y: 5, z: 0 });
  });
});

describe("framePrepareTransform turn", () => {
  const world = (x: number, y: number, z: number) => ({
    type: "world" as const,
    transform: { position: { x, y, z }, rotation: identity },
  });
  const unread: AutoMovieCoreMotionFrame.IScope<unknown> = {
    actor: "actor",
    reader: (): never => {
      throw new Error("World frames require no entity read.");
    },
  };
  const turn = { type: "turn", of: world(1, 0, 0), from: world(0, 0, 0), to: world(0, 1, 0), degrees: 90 } as const;

  test("turns both position and attitude around the line between world targets", () => {
    // A quarter turn about +Y carries +X to -Z.
    const rotated = framePrepareTransform(unread, turn)(turn)(0);
    assert.ok(vclose(rotated.position, { x: 0, y: 0, z: -1 }, 1e-12));
    const sign: number = Math.sign(rotated.rotation.w);
    assert.ok(vclose(rotated.rotation, { x: 0, y: sign * Math.SQRT1_2, z: 0 }, 1e-12));
    assert.ok(nclose(Math.abs(rotated.rotation.w), Math.SQRT1_2, 1e-12));
  });

  test("refuses a rotation axis through coincident targets", () => {
    const read = framePrepareTransform(unread, turn)({ ...turn, to: turn.from });
    assert.throws(() => read(0));
  });
});
