import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { createUmbrellaArchetype } from "./createUmbrellaArchetype";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { assertArchetypeRefused } from "../test/archetypes/assertArchetypeRefused";

describe("createUmbrellaArchetype", (): void => {
  test("takes BLUNT's model whole: the classic 840 mm long, the exec 955 mm", (): void => {
    for (const [model, length, mass] of [
      ["classic", 0.84, 0.66],
      ["exec", 0.955, 0.91],
    ] satisfies ["classic" | "exec", number, number][]) {
      const umbrella = requireArchetypeFixture(createUmbrellaArchetype({ model }, 2));
      const y = archetypeExtent(umbrella, "y");
      assert.ok(Math.abs(y.low) <= 1e-12 && Math.abs(y.high - length) <= 1e-12);
      assert.equal(umbrella.body?.mass, mass);
    }
  });

  test("closes the hand on the 120 mm handle at the drawn grip diameter", (): void => {
    const umbrella = requireArchetypeFixture(createUmbrellaArchetype({ gripDiameter: 0.035 }));
    const grip = umbrella.affordance("grip");
    assert.equal(grip.aperture, 0.035);
    assert.equal(grip.length, 0.12);
    assert.ok(Math.abs(grip.frame.translation.y - 0.06) <= 1e-12);
    assert.ok(Math.abs(archetypeExtent(umbrella, "x", ["handle"]).size - 0.035) <= 1e-12);
    assertArchetypeRefused(createUmbrellaArchetype({ gripDiameter: 0.05 }), { axis: "gripDiameter" });
  });

  test("furls the ribs on a runner when closed, and opens the canopy's full diameter under the shaft's top when open", (): void => {
    const closed = requireArchetypeFixture(createUmbrellaArchetype({ model: "classic" }));
    assert.equal(closed.affordance("runner").kind, "slider");
    assert.throws((): unknown => closed.affordance("canopy"));
    const open = requireArchetypeFixture(createUmbrellaArchetype({ model: "classic", open: true }));
    assert.throws((): unknown => open.affordance("runner"));
    const canopy = open.affordance("canopy");
    assert.equal(canopy.width, 1.2);
    assert.ok(Math.abs(canopy.frame.translation.y - 0.84) <= 1e-12);
    assert.ok(Math.abs(archetypeExtent(open, "x", ["canopy"]).size - 1.2) <= 1e-12);
  });

  test("hangs eight ribs from the notch at the shaft's top, long enough to span the canopy opened 75 degrees", (): void => {
    for (const [model, length, canopy] of [
      ["classic", 0.84, 1.2],
      ["exec", 0.955, 1.38],
    ] satisfies ["classic" | "exec", number, number][]) {
      const umbrella = requireArchetypeFixture(createUmbrellaArchetype({ model }));
      for (let i: number = 0; i < 8; ++i) {
        const rib = archetypeExtent(umbrella, "y", [`rib${i}`]);
        assert.ok(Math.abs(rib.high - length) <= 1e-12, "hung from the notch");
        assert.ok(Math.abs(2 * rib.size * Math.sin((75 * Math.PI) / 180) - canopy) <= 1e-12);
        const hinge = umbrella.affordance(`rib${i}`);
        assert.equal(hinge.travel, 75);
        assert.ok(Math.abs(Math.hypot(hinge.frame.translation.x, hinge.frame.translation.z) - 0.012) <= 1e-12);
      }
      assert.throws((): unknown => umbrella.affordance("rib8"));
    }
  });

  test("tables each rib's angle against the runner's rise, keeping the stretcher's length at every point", (): void => {
    const length: number = 0.84;
    const umbrella = requireArchetypeFixture(createUmbrellaArchetype({ model: "classic" }));
    const rib: number = archetypeExtent(umbrella, "y", ["rib3"]).size;
    const runner = umbrella.affordance("runner");
    const follows = umbrella.affordance("rib3").follows;
    assert.equal(follows?.type, "table");
    const table = follows?.type === "table" ? follows.table : [];
    assert.deepEqual(
      table.map((point) => point.follower),
      [0, 15, 30, 45, 60, 75],
    );
    assert.equal(table[0]?.leader, 0);
    assert.ok(Math.abs((table.at(-1)?.leader ?? 0) - (runner.travel ?? 0)) <= 1e-12, "the runner travels exactly to the open angle");
    for (const [i, point] of table.entries()) {
      if (i > 0) assert.ok(point.leader > (table[i - 1]?.leader ?? 0), "the leader rises strictly");
      const phi: number = (point.follower * Math.PI) / 180;
      const joint = { x: 0.3 * rib * Math.sin(phi), y: length - 0.3 * rib * Math.cos(phi) };
      const slide: number = runner.frame.translation.y + point.leader;
      assert.ok(Math.abs(Math.hypot(joint.x, joint.y - slide) - 0.35 * rib) <= 1e-12, `${point.follower} degrees`);
    }
  });

  test("seats the furled runner where the folded stretcher reaches, 30 mm long on its slide", (): void => {
    const umbrella = requireArchetypeFixture(createUmbrellaArchetype({ model: "classic" }));
    const rib: number = archetypeExtent(umbrella, "y", ["rib0"]).size;
    const runner = umbrella.affordance("runner");
    assert.ok(Math.abs(runner.frame.translation.y - (0.84 - 0.65 * rib)) <= 1e-12);
    const sleeve = archetypeExtent(umbrella, "y", ["runner"]);
    assert.ok(Math.abs(sleeve.size - 0.03) <= 1e-12);
    assert.ok(Math.abs((sleeve.low + sleeve.high) / 2 - runner.frame.translation.y) <= 1e-12);
  });
});
