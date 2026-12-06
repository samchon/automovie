import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeUmbrellaRunner } from "../../props/AutoMovieArchetypeUmbrellaRunner";
import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { furlUmbrellaRunnerArchetype } from "./furlUmbrellaRunnerArchetype";

function furl(length: number, canopy: number): AutoMovieArchetype<AutoMovieArchetypeUmbrellaRunner.Affordance, "length"> {
  const builder: AutoMovieArchetypeBuilder<AutoMovieArchetypeUmbrellaRunner.Affordance, "length"> = new AutoMovieArchetypeBuilder({
    material: "composite",
    name: "umbrella",
    draw: new AutoMovieArchetypeDrawSession<"length">("umbrella", { length: "m" }, undefined),
  });
  furlUmbrellaRunnerArchetype(builder, length, canopy);
  return builder.build(0.5);
}

describe("furlUmbrellaRunnerArchetype", (): void => {
  test("hangs eight ribs from the notch at the shaft's top, long enough to span the canopy opened 75 degrees", (): void => {
    for (const [length, canopy] of [
      [0.84, 1.2],
      [0.955, 1.38],
    ] satisfies [number, number][]) {
      const umbrella = furl(length, canopy);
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
    const umbrella = furl(length, 1.2);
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
    const umbrella = furl(0.84, 1.2);
    const rib: number = archetypeExtent(umbrella, "y", ["rib0"]).size;
    const runner = umbrella.affordance("runner");
    assert.ok(Math.abs(runner.frame.translation.y - (0.84 - 0.65 * rib)) <= 1e-12);
    const sleeve = archetypeExtent(umbrella, "y", ["runner"]);
    assert.ok(Math.abs(sleeve.size - 0.03) <= 1e-12);
    assert.ok(Math.abs((sleeve.low + sleeve.high) / 2 - runner.frame.translation.y) <= 1e-12);
  });
});
