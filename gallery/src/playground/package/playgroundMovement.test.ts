import { AutoMovieCompiler } from "@automovie/compiler";
import { qclose, vclose } from "@automovie/config";
import type { IAutoMovieRigidTransform } from "@automovie/interface";
import { AutoMovieMotionProp } from "@automovie/motions";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { SCENES } from "../../scenes/SCENES";
import { SceneBuild } from "../../scenes/data/SceneBuild";
import { SceneArchetype } from "../../scenes/package/SceneArchetype";
import type { IPlaygroundComposition } from "../structures/IPlaygroundComposition";
import { playMovement } from "./playMovement";
import { playgroundEntityPlan } from "./playgroundEntityPlan";
import { playgroundMovement } from "./playgroundMovement";

/** Play one movement over the objects it names. */
function play(
  declared: IPlaygroundComposition.IMovement,
  objects: readonly IPlaygroundComposition.IObject[],
  end: number,
): playgroundMovement.IPrepared {
  const compiler = new AutoMovieCompiler();
  try {
    return playgroundMovement(declared, declared.subjects.map((subject) => {
      const object = objects.find((item) => item.subject === subject);
      return object && { object, model: SceneArchetype.model(object, undefined, compiler) };
    }), end, compiler);
  } finally {
    compiler.close();
  }
}

/** The objects, the one movement and the end of a catalog study. */
function study(id: string): {
  objects: readonly IPlaygroundComposition.IObject[];
  movement: IPlaygroundComposition.IMovement;
  end: number;
} {
  const composition: IPlaygroundComposition = SCENES.find((scene) => scene.id === id)!.composition!;
  const motion: IPlaygroundComposition.IEntityMotion = composition.entityMotion!;
  return { objects: composition.objects!, movement: motion.movements[0]!, end: motion.end };
}

/** Whether a plan holds its object where it is placed for the whole study. */
function assertStill(plan: playgroundEntityPlan.IPlan | null | undefined, object: IPlaygroundComposition.IObject, end: number): void {
  assert.ok(plan);
  assert.equal(plan.unrealized, true);
  assert.equal(plan.start, 0);
  assert.equal(plan.end, end);
  assert.deepEqual(plan.instants, []);
  const placed = playgroundEntityPlan.placement(object);
  for (const seconds of [0, end / 2, end]) {
    const { root, parts } = plan.at(seconds);
    assert.ok(vclose(root.position, placed.position, 1e-12));
    assert.ok(qclose(root.rotation, placed.rotation, 1e-12));
    assert.deepEqual(parts, []);
  }
}

/**
 * The playground plays a declared movement over the objects it names.
 *
 * Scenarios:
 *
 * 1. A staged object's root uses its floor position, height and heading,
 *    and an explicit rotation replaces the heading.
 * 2. A bird walk on the stock bird moves its root along the course and
 *    draws its driven leg parts.
 * 3. A movement of links that the placed model lacks shows the object still,
 *    with a finding at that object.
 * 4. A subject that the movement does not move is named and stands still,
 *    and the others move.
 * 5. A member that is not placed has no plan, and the others keep theirs.
 */
describe("playgroundMovement", (): void => {
  test("places the root at the staged position and heading", (): void => {
    const turned: IPlaygroundComposition.IObject = SceneBuild.object("box", "createBird", undefined, 1, -2, 90, 0.5);
    const { position, rotation } = playgroundEntityPlan.placement(turned);
    assert.ok(vclose(position, { x: 1, y: 0.5, z: -2 }, 1e-12));
    assert.ok(qclose(rotation, { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 }, 1e-12));
    const floor: IAutoMovieRigidTransform = playgroundEntityPlan.placement({ ...turned, y: undefined, yaw: 0 });
    assert.ok(vclose(floor.position, { x: 1, y: 0, z: -2 }, 1e-12));
    assert.ok(qclose(floor.rotation, { x: 0, y: 0, z: 0, w: 1 }, 1e-12));
    const tilted = { x: 0.6, y: 0, z: 0, w: 0.8 };
    assert.ok(qclose(playgroundEntityPlan.placement({ ...turned, rotation: tilted }).rotation, tilted, 1e-12));
  });

  test("walks the stock bird along its course with its legs drawn", (): void => {
    const { objects, movement, end } = study("entity-bird-walk");
    const { plans: [plan], errors } = play(movement, objects, end);
    assert.deepEqual(errors, []);
    assert.ok(plan);
    assert.equal(plan.unrealized, undefined);
    assert.ok(plan.end > plan.start);
    const first: playgroundEntityPlan.ISample = plan.at(plan.start);
    const last: playgroundEntityPlan.ISample = plan.at(plan.end);
    assert.ok(Math.hypot(
      last.root.position.x - first.root.position.x,
      last.root.position.z - first.root.position.z,
    ) > 0.1);
    assert.ok(first.parts.length > 0);
    // Whole strides after the start the legs stand as they did, and a quarter of one after it one is swung.
    const walk = movement.movement;
    assert.ok(walk.type === "legged" && "table" in walk);
    const { stride } = Object.values(walk.table.gaits)[0]!.rows[0]!;
    assert.notDeepEqual(plan.at(plan.start + stride / 4).parts, first.parts);
  });

  test("shows an object still whose model lacks the links that the movement turns", (): void => {
    const box: IPlaygroundComposition.IObject = SceneBuild.object("box", "createBox", undefined, 1, 2, 30, 0, {
      width: 0.4, height: 0.3, depth: 0.3, mass: 0.4,
    });
    const end = 2;
    const { plans: [plan], errors } = play({
      name: "Any.turn",
      subjects: [box.subject],
      movement: AutoMovieMotionProp.articulate({
        model: playMovement.reference(box.subject),
        placement: playgroundEntityPlan.placement(box),
        tracks: [{ link: "lid", profile: { type: "minimum-jerk", from: 0, to: 25, start: 0.25, end: 1.75 } }],
      }),
    }, [box], end);
    assertStill(plan, box, end);
    assert.ok(errors.length > 0);
    for (const { location } of errors) {
      assert.equal(location?.subject, box.subject);
      assert.ok(location?.act);
    }
  });

  test("names a subject that the movement does not move, and moves the others", (): void => {
    const { objects, movement, end } = study("entity-insect-swarm");
    const extra: IPlaygroundComposition.IObject = { ...objects[0]!, subject: "extra", x: 1 };
    const { plans, errors } = play(
      { ...movement, subjects: [...movement.subjects, extra.subject] }, [...objects, extra], end,
    );
    assert.equal(plans.length, objects.length + 1);
    assert.ok(plans.slice(0, -1).every((plan) => plan !== null && plan.unrealized === undefined));
    assertStill(plans.at(-1), extra, end);
    assert.deepEqual(errors.map(({ location }) => location?.subject), [extra.subject]);
  });

  test("gives no plan to a member that is not placed, and moves the others", (): void => {
    const { objects, movement, end } = study("entity-insect-swarm");
    const { plans, errors } = play(movement, objects.slice(1), end);
    assert.equal(plans[0], null);
    assert.ok(plans.slice(1).every((plan) => plan !== null && plan.unrealized === undefined));
    assert.deepEqual(errors, []);
  });
});
