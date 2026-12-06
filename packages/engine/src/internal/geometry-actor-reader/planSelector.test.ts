import type { IAutoMovieCompiledShotSource, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IShotObjects } from "./IShotObjects";
import { planSelector } from "./planSelector";

const NONE: ReadonlyMap<string, IAutoMovieCompiledShotSource> = new Map();
const AT: IAutoMovieVector3 = { x: 1, y: 2, z: 3 };

describe("planSelector", (): void => {
  test("plans a point selector with no channels", (): void => {
    const plan = planSelector({ kind: "point", position: AT }, null, NONE, undefined);
    assert.equal(plan.objects, undefined);
    assert.deepEqual(plan.keys, []);
    assert.equal(plan.bind([])(0, () => []), AT);
  });

  test("plans a landmark selector at the landmark's position", (): void => {
    const world = { landmarks: [{ id: "gate", position: AT }] } as unknown as Parameters<typeof planSelector>[1];
    const plan = planSelector({ kind: "landmark", landmark: "gate" }, world, NONE, undefined);
    assert.deepEqual(plan.keys, []);
    assert.equal(plan.bind([])(0, () => []), AT);
  });

  test("refuses a missing landmark at planning", (): void => {
    assert.throws(
      () => planSelector({ kind: "landmark", landmark: "gate" }, null, NONE, undefined),
      /Landmark "gate" does not exist\. Inspect current world landmarks\./,
    );
  });

  test("plans an actor selector over its shot's objects and node transform channels", (): void => {
    // Only the shot id, models and nodes the search reads.
    const compiled = {
      shot: { id: "shot" },
      models: [{ id: "m" }],
      scene: { nodes: [{ id: "hero", model: "m" }] },
    } as unknown as IAutoMovieCompiledShotSource;
    const objects: IShotObjects = { keys: [], project: () => () => [] };
    const seen: IAutoMovieCompiledShotSource[] = [];
    const plan = planSelector({ kind: "actor", actor: "hero" }, null, new Map([["shot", compiled]]), undefined, (shot) => {
      seen.push(shot);
      return objects;
    });
    assert.deepEqual(seen, [compiled]);
    assert.equal(plan.objects, objects);
    assert.deepEqual(plan.keys, ["node:hero:translation", "node:hero:rotation", "node:hero:scale"]);
  });
});
