import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { PROJECTILE_FLIGHT } from "./PROJECTILE_FLIGHT";
import { projectileFlight } from "./projectileFlight";

describe("projectileFlight", (): void => {
  test("drags every launched kind but the bolt over its cross-section πr²", (): void => {
    for (const kind of ["ball", "arrow", "roundShot", "grenade", "stone"] satisfies ("ball" | "arrow" | "roundShot" | "grenade" | "stone")[]) {
      const flight = projectileFlight(kind, undefined, 0.05);
      assert(flight.drag !== undefined, `${kind} drags`);
      assert(Math.abs(flight.drag.area - Math.PI * 0.0025) <= 1e-15, `${kind} area`);
      assert.equal(flight.drag.coefficient, kind === "arrow" ? PROJECTILE_FLIGHT.arrow : PROJECTILE_FLIGHT.sphere, `${kind} coefficient`);
    }
    assert.equal(projectileFlight("bolt", undefined, 0.005).drag, undefined);
  });

  test("bounces or rolls only the kinds that do not stick, and embeds only the kinds that do", (): void => {
    for (const kind of ["ball", "arrow", "bolt"] satisfies ("ball" | "arrow" | "bolt")[]) assert.equal(projectileFlight(kind, undefined, 0.01).restitution, undefined, `${kind} sticks`);
    for (const kind of ["roundShot", "grenade", "stone"] satisfies ("roundShot" | "grenade" | "stone")[])
      assert.equal(projectileFlight(kind, undefined, 0.01).restitution, PROJECTILE_FLIGHT.ground, `${kind} meets the ground`);
    assert.equal(projectileFlight("ball", undefined, 0.01).outcome?.embed, PROJECTILE_FLIGHT.ballEmbed);
    assert.equal(projectileFlight("arrow", undefined, 0.004).outcome?.embed, PROJECTILE_FLIGHT.arrowEmbed);
    for (const kind of ["bolt", "grenade", "stone"] satisfies ("bolt" | "grenade" | "stone")[]) assert.equal(projectileFlight(kind, undefined, 0.01).outcome, undefined, `${kind} embeds nowhere`);
  });

  test("embeds a round shot by its model's read penetration, and not without a model", (): void => {
    for (const model of ["sixPounder", "twelvePounder"] satisfies ("sixPounder" | "twelvePounder")[])
      assert.equal(projectileFlight("roundShot", model, 0.05).outcome?.embed, PROJECTILE_FLIGHT.shotEmbed[model], model);
    assert.equal(projectileFlight("roundShot", undefined, 0.05).outcome, undefined);
  });
});
