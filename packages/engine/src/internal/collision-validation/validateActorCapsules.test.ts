import type { IAutoMovieCollisionActor } from "@automovie/interface";

import { staticActor } from "../../../../../tooling/test-runner/src/support/engine/staticActor";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { indexSkeletonTopology } from "../kinematics/forward-kinematics/indexSkeletonTopology";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { validateActorCapsules } from "./validateActorCapsules";

const actor: IAutoMovieCollisionActor = staticActor({
  node: "A",
  a: { x: 0, y: 0, z: 0 },
  b: { x: 1, y: 0, z: 0 },
  radius: 0.2,
});

describe("validateActorCapsules", (): void => {
  test("admits capsules between the actor's own bones", (): void => {
    const collector = new AutoMovieEngineViolationCollector();
    assert.equal(validateActorCapsules(actor, "$a", indexSkeletonTopology(actor.skeleton), collector), true);
    assert.deepEqual(collector.items, []);
  });

  test("checks every capsule and reports each fault at its own index", (): void => {
    const faulty: IAutoMovieCollisionActor = {
      ...actor,
      capsules: [
        { from: "hips", to: "head", radius: 0.2 },
        ...actor.capsules,
        { from: "hips", to: "spine", radius: -1 },
      ],
    };
    const collector = new AutoMovieEngineViolationCollector();
    assert.equal(validateActorCapsules(faulty, "$a", indexSkeletonTopology(faulty.skeleton), collector), false);
    const indices = new Set(collector.items.map(({ path }) => path.slice(0, "$a.capsules[0]".length)));
    assert.deepEqual([...indices].sort(), ["$a.capsules[0]", "$a.capsules[2]"]);
  });
});
