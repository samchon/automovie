import {
  AutoMovieArchetypeBasketballHoop,
  AutoMovieArchetypeFrame,
  AutoMovieArchetypeGoal,
  AutoMovieArchetypePuttingGreen,
  AutoMovieArchetypeSphericalBall,
} from "@automovie/archetypes";
import {
  AutoMovieEngineAffordanceValidation,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
  AutoMovieEngineViolationCollector,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * The hoop publishes the centre, normal and clear radius of its actual rim.
 *
 * Scenarios:
 *
 * 1. Both producer entry points publish the opening from two real ring sizes.
 * 2. Placing the hoop moves the opening and turns its normal with the rim.
 * 3. A whole ball clears the centre but hits metal on a near-edge crossing.
 * 4. Invalid radii, the field goal and the putting cup retain distinct roles.
 */
export function test_archetypes_sport_basketball_hoop_opening(): void {
  const small: ReturnType<typeof AutoMovieArchetypeBasketballHoop.create> =
    AutoMovieArchetypeBasketballHoop.create({ ring: 0.45, bar: 0.016 }, 0);
  const large: ReturnType<typeof AutoMovieArchetypeGoal.create> =
    AutoMovieArchetypeGoal.create(
      { kind: "basketballHoop", ring: 0.459, bar: 0.02 },
      7,
    );
  const sphere: IAutoMoviePhysicalShape | undefined =
    AutoMovieArchetypeSphericalBall.create({ kind: "basketball" }, 0)
      .shapes()
      .find((shape) => shape.kind === "sphere");
  if (sphere?.kind !== "sphere")
    throw new Error("The basketball needs a sphere collider.");
  const ball: number = sphere.radius;
  const atRest: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const placement: IAutoMovieTransform = {
    translation: { x: 2, y: 4, z: -3 },
    rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(
      90,
    ),
    scale: { x: 1, y: 1, z: 1 },
  };
  for (const [hoop, expectedRadius] of [
    [small, 0.225],
    [large, 0.2295],
  ] as const) {
    const rings: readonly IAutoMoviePhysicalShape[] = hoop
      .shapes()
      .filter((shape) => shape.id.startsWith("ring-"));
    const front: IAutoMoviePhysicalShape | undefined = rings.find(
      (shape) => shape.id === "ring-1",
    );
    const rear: IAutoMoviePhysicalShape | undefined = rings.find(
      (shape) => shape.id === "ring-9",
    );
    if (front === undefined || rear === undefined)
      throw new Error("The hoop needs opposing rim tubes.");

    const centre: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
      front.transform.position,
      rear.transform.position,
    )(0.5);
    const surfaces: readonly ReturnType<
      typeof AutoMovieEnginePhysics.preparePhysicalShapeNearest
    >[] = rings.map((shape) =>
      AutoMovieEnginePhysics.preparePhysicalShapeNearest(shape),
    );
    function nearest(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
      return Math.min(
        ...surfaces.map(
          (query): number => query(atRest, a, b).distance,
        ),
      );
    }
    const insideRadius: number = nearest(centre, centre);
    const opening: IAutoMovieAffordance = hoop.affordance("rimOpening");
    const grip: IAutoMovieAffordance = hoop.affordance("rim");
    TestValidator.predicate(
      "the centre site and clear radius come from the modeled tubes",
      opening.kind === "circular-aperture" &&
        opening.extent === null &&
        opening.radius !== undefined &&
        nclose(insideRadius, expectedRadius, 1e-9) &&
        nclose(opening.radius, insideRadius, 1e-9) &&
        vclose(opening.frame.translation, centre, 1e-9) &&
        vclose(hoop.site("rimOpening").translation, centre, 1e-9) &&
        vclose(
          AutoMovieArchetypeFrame.axis(opening.frame, "y"),
          { x: 0, y: 1, z: 0 },
          1e-9,
        ),
    );
    TestValidator.predicate(
      "the front grasp and board surface retain their own roles",
      grip.kind === "bar" &&
        grip.grip === "hook" &&
        vclose(grip.frame.translation, front.transform.position, 1e-9) &&
        hoop.affordance("board").kind === "surface",
    );

    const placed: IAutoMovieTransform = hoop.placed("rimOpening", placement);
    TestValidator.predicate(
      "translated and tilted hoop places its opening in the tilted plane",
      vclose(
        placed.translation,
        { x: 2 + centre.x, y: 4 - centre.z, z: -3 + centre.y },
        1e-9,
      ) &&
        vclose(
          AutoMovieArchetypeFrame.axis(placed, "y"),
          { x: 0, y: 0, z: 1 },
          1e-9,
        ),
    );

    function bodyClearance(z: number): number {
      return (
        nearest(
          { x: centre.x, y: centre.y + 0.5, z },
          { x: centre.x, y: centre.y - 0.5, z },
        ) - ball
      );
    }
    const nearEdge: number = insideRadius - ball + 0.005;
    TestValidator.predicate(
      "a centre within the disc can still send the ball into the front tube",
      bodyClearance(centre.z) > 0 &&
        nearEdge > 0 &&
        nearEdge < insideRadius &&
        bodyClearance(centre.z + nearEdge) < 0,
    );
  }

  const opening: IAutoMovieAffordance = small.affordance("rimOpening");
  for (const radius of [opening.radius, undefined, 0, -1]) {
    const out: AutoMovieEngineViolationCollector =
      new AutoMovieEngineViolationCollector();
    AutoMovieEngineAffordanceValidation.validateAffordance(
      { ...opening, radius },
      "rimOpening",
      out,
    );
    TestValidator.equals(
      `opening radius ${radius} admission`,
      out.items.map((item) => item.path),
      radius === opening.radius ? [] : ["rimOpening.radius"],
    );
  }
  const field: ReturnType<typeof AutoMovieArchetypeGoal.create> =
    AutoMovieArchetypeGoal.create({ kind: "footballGoal" });
  TestValidator.error("a field goal has no circular rim site", () =>
    field.affordance("rimOpening"),
  );
  TestValidator.equals(
    "the putting cup stays a socket",
    AutoMovieArchetypePuttingGreen.create().affordance("cup").kind,
    "socket",
  );
}
