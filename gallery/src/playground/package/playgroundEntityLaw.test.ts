import { qclose, vclose } from "@automovie/config";
import type { IAutoMovieError, IAutoMovieRigidTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { SCENES } from "../../scenes/SCENES";
import { SceneBuild } from "../../scenes/data/SceneBuild";
import { SceneArchetype } from "../../scenes/package/SceneArchetype";
import type { IPlaygroundComposition } from "../structures/IPlaygroundComposition";
import type { IPlaygroundEntityLaw } from "../structures/IPlaygroundEntityLaw";
import { playgroundEntityLaw } from "./playgroundEntityLaw";

/** The single placed object and law of a catalog entity study. */
function study(id: string): {
  object: IPlaygroundComposition.IObject;
  law: IPlaygroundEntityLaw;
  end: number;
} {
  const composition: IPlaygroundComposition = SCENES.find((scene) => scene.id === id)!.composition!;
  const motion: IPlaygroundComposition.IEntityMotion = composition.entityMotion!;
  const law: IPlaygroundEntityLaw = motion.laws[0]!;
  const object: IPlaygroundComposition.IObject = composition.objects!.find(
    (item) => item.subject === law.subject,
  )!;
  return { object, law, end: motion.end };
}

/** Check one refused law: its located finding and its still, unrealized display. */
function refused(
  plan: playgroundEntityLaw.IPlan,
  object: IPlaygroundComposition.IObject,
  law: string,
  end: number,
  expected: Pick<IAutoMovieError, "path" | "value" | "fix">,
): void {
  const position = { x: object.x, y: object.y ?? 0, z: object.z };
  const heading = { x: 0, y: Math.sin((object.yaw * Math.PI) / 360), z: 0, w: Math.cos((object.yaw * Math.PI) / 360) };
  assert.equal(plan.unrealized, true);
  assert.equal(plan.start, 0);
  assert.equal(plan.end, end);
  assert.deepEqual(plan.instants, []);
  assert.equal(plan.errors?.length, 1);
  const [finding] = plan.errors!;
  assert.equal(finding!.domain, "constraint");
  assert.equal(finding!.path, expected.path);
  assert.equal(finding!.value, expected.value);
  assert.equal(finding!.fix, expected.fix);
  assert.equal(finding!.location?.subject, object.subject);
  assert.equal(finding!.location?.act, law);
  assert.ok(vclose(finding!.location!.point!, position, 1e-12));
  for (const seconds of [0, end / 2, end]) {
    const { root, parts } = plan.at(seconds);
    assert.ok(vclose(root.position, position, 1e-12));
    assert.ok(qclose(root.rotation, heading, 1e-12));
    assert.deepEqual(parts, []);
  }
}

/**
 * The playground binds a stored entity law to its placed model.
 *
 * Scenarios:
 *
 * 1. A staged object's root uses its floor position, height and heading,
 *    and an explicit rotation replaces the heading.
 * 2. A bird walk on the stock bird moves its root along the course and
 *    draws its driven leg parts.
 * 3. A law that needs another producer refuses at the placed subject with
 *    its remedy and shows the object still.
 * 4. A stored law this gallery does not install refuses by its name.
 */
describe("playgroundEntityLaw", (): void => {
  test("places the root at the staged position and heading", (): void => {
    const turned: IPlaygroundComposition.IObject = SceneBuild.object("box", "createBird", undefined, 1, -2, 90, 0.5);
    const { position, rotation } = playgroundEntityLaw.placement(turned);
    assert.ok(vclose(position, { x: 1, y: 0.5, z: -2 }, 1e-12));
    assert.ok(qclose(rotation, { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 }, 1e-12));
    const floor: IAutoMovieRigidTransform = playgroundEntityLaw.placement({ ...turned, y: undefined, yaw: 0 });
    assert.ok(vclose(floor.position, { x: 1, y: 0, z: -2 }, 1e-12));
    assert.ok(qclose(floor.rotation, { x: 0, y: 0, z: 0, w: 1 }, 1e-12));
    const tilted = { x: 0.6, y: 0, z: 0, w: 0.8 };
    assert.ok(qclose(playgroundEntityLaw.placement({ ...turned, rotation: tilted }).rotation, tilted, 1e-12));
  });

  test("walks the stock bird along its course with its legs drawn", (): void => {
    const { object, law, end } = study("entity-bird-walk");
    const model: SceneArchetype.Model = SceneArchetype.model(object);
    assert.equal(playgroundEntityLaw.quadruped(model), false);
    const plan: playgroundEntityLaw.IPlan = playgroundEntityLaw(law, object, model, end);
    assert.equal(plan.errors, undefined);
    assert.equal(plan.unrealized, undefined);
    assert.ok(plan.end > plan.start);
    const first: playgroundEntityLaw.ISample = plan.at(plan.start);
    const last: playgroundEntityLaw.ISample = plan.at(plan.end);
    assert.ok(Math.hypot(
      last.root.position.x - first.root.position.x,
      last.root.position.z - first.root.position.z,
    ) > 0.1);
    assert.ok(first.parts.length > 0);
    // Whole strides after the start the legs stand as they did, and a quarter of one after it one is swung.
    assert.ok(law.name === "AutoMovieMotionBird.walk");
    assert.notDeepEqual(plan.at(plan.start + law.params.gait.rows[0]!.stride / 4).parts, first.parts);
  });

  test("refuses a law on a producer it cannot drive", (): void => {
    const { law, end } = study("entity-bird-walk");
    const fish: IPlaygroundComposition.IObject = SceneBuild.object(law.subject, "createFish", undefined, 1, 2, 30, 0, {
      length: 0.3175, peduncle: 0.269875,
      widths: [0.012, 0.025, 0.038, 0.034, 0.027, 0.019, 0.014],
      depths: [0.022, 0.046, 0.07, 0.062, 0.049, 0.037, 0.025],
      caudalSpread: 0.076, dorsalHeight: 0.025, pectoralLength: 0.025, finThickness: 0.002,
    });
    refused(playgroundEntityLaw(law, fish, SceneArchetype.model(fish), end), fish, law.name, end, {
      path: "entityMotion.laws.subject",
      value: "createFish",
      fix: "Place a createBird model as this subject.",
    });
    const sit = study("entity-quadruped-sit");
    const dog: SceneArchetype.Model = SceneArchetype.model(sit.object);
    assert.equal(playgroundEntityLaw.quadruped(dog), true);
    const bird: IPlaygroundComposition.IObject = SceneBuild.object(sit.law.subject, "createBird", undefined, -1, 0.5);
    refused(playgroundEntityLaw(sit.law, bird, SceneArchetype.model(bird), sit.end), bird, sit.law.name, sit.end, {
      path: "entityMotion.laws.subject",
      value: "createBird",
      fix: "Place a quadruped model with its native species and limbs.",
    });
  });

  test("refuses a stored law the gallery does not install", (): void => {
    const { object, law, end } = study("entity-bird-walk");
    const missing = { ...law, name: "AutoMovieMotionBird.glide" } as unknown as IPlaygroundEntityLaw;
    refused(playgroundEntityLaw(missing, object, SceneArchetype.model(object), end), object, missing.name, end, {
      path: "entityMotion.laws.name",
      value: "AutoMovieMotionBird.glide",
      fix: "Choose an installed entity law for this subject.",
    });
  });
});
