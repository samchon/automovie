import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareFrame } from "./prepareFrame";
import type { AutoMovieEngineMotionFrame } from "../../motion/AutoMovieEngineMotionFrame";

const identity = { x: 0, y: 0, z: 0, w: 1 };

function scope(opened: string[]): AutoMovieEngineMotionFrame.IScope<unknown> {
  return {
    actor: "actor",
    reader(entity: string): AutoMovieEngineMotionFrame.IReader<unknown> {
      opened.push(entity);
      if (entity === "ghost") throw new RangeError("no entity ghost");
      const x: number = entity === "actor" ? 1 : 10;
      const root = (): IAutoMovieRigidTransform => ({ position: { x, y: 0, z: 0 }, rotation: identity });
      return {
        entity,
        root,
        link: () => root,
        site: () => root,
        segment: () => root,
        rate: () => () => null,
        cycle: () => undefined,
        instant: () => undefined,
        claims: () => [],
        restsThrough: () => false,
      };
    },
  };
}

describe("prepareFrame", () => {
  test("opens each entity's reader once, however many leaves name it", () => {
    const opened: string[] = [];
    const shape = {
      type: "turn" as const,
      of: { type: "root" as const },
      from: { type: "link" as const, entity: "door", link: "a" },
      to: { type: "link" as const, entity: "door", link: "b" },
      degrees: 10,
    };
    prepareFrame(scope(opened), shape);
    assert.deepEqual([...opened].sort(), ["actor", "door"]);
  });

  test("binds each leaf to its own entity's reader", () => {
    const shape = {
      type: "mirror" as const,
      of: { type: "root" as const },
      plane: { type: "root" as const, entity: "glass" },
    };
    const frame = prepareFrame(scope([]), shape).bind(shape, "transform").at(0);
    // Reflected in the plane through x = 10 square to +Y: x stays, as the plane is horizontal.
    assert.equal(frame.position.x, 1);
  });

  test("defers an unknown entity's refusal to the read", () => {
    const shape = { type: "root" as const, entity: "ghost" };
    const plan = prepareFrame(scope([]), shape);
    assert.throws(() => plan.bind(shape, "transform").at(0), /no entity ghost/);
  });
});
