import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import { AutoMovieEngineModelValidation, AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieTransform } from "@automovie/interface";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../internal/seeded-parameters/requireArchetypeFixture";
import { assertArchetypeRefused } from "../internal/test/archetypes/assertArchetypeRefused";
import { AutoMovieArchetypeTrebuchet } from "./AutoMovieArchetypeTrebuchet";

function assertNoNegativeZeroTransform(transform: IAutoMovieTransform, label: string): void {
  const numbers: readonly number[] = [
    transform.translation.x,
    transform.translation.y,
    transform.translation.z,
    transform.rotation.x,
    transform.rotation.y,
    transform.rotation.z,
    transform.rotation.w,
    transform.scale.x,
    transform.scale.y,
    transform.scale.z,
  ];
  for (const value of numbers) {
    assert.ok(!Object.is(value, -0), `${label} contains -0`);
  }
}

describe("AutoMovieArchetypeTrebuchet", (): void => {
  test("creates a valid counterweight trebuchet with frame, counterweight, arm, sling spans, pouch, pin and winch", (): void => {
    const engine = requireArchetypeFixture(AutoMovieArchetypeTrebuchet.create(undefined, 7));
    assert.equal(engine.id, "trebuchet");
    assert.equal(engine.name, "trebuchet");
    assert.ok(AutoMovieEngineModelValidation.validateModel({ model: engine }).success);

    const affordanceIds: string[] = engine.affordances.map((a) => a.id).sort();
    assert.deepEqual(affordanceIds, ["arm", "counterweight", "frame", "pin", "pouch", "winch"]);

    const partIds: Set<string> = new Set(engine.parts.map((p) => p.id));
    for (const required of ["base", "post-left", "post-right", "axle", "arm", "counterweight", "pouch", "sling-left", "sling-right", "release-pin", "winch-drum"]) {
      assert.ok(partIds.has(required), `missing trebuchet part ${required}`);
    }

    assert.ok(nclose(engine.dimensions.armLength!, 5.85, 1e-9));
    assert.ok(nclose(engine.dimensions.shortArm!, 1.2, 1e-9));
    assert.ok(nclose(engine.dimensions.axleHeight!, 3.15, 1e-9));
    assert.ok(nclose(engine.dimensions.cocked!, 32, 1e-9));
    assert.ok(nclose(engine.dimensions.release!, 70, 1e-9));
  });

  test("canonicalizes -0 across all rest part transforms, affordance frames and rest bounds", (): void => {
    const engine = requireArchetypeFixture(AutoMovieArchetypeTrebuchet.create({ id: "siege-treb" }, 3));
    for (const part of engine.parts) {
      if (part.transform !== null) {
        assertNoNegativeZeroTransform(part.transform, `part ${part.id}`);
      }
    }
    for (const affordance of engine.affordances) {
      assertNoNegativeZeroTransform(affordance.frame, `affordance ${affordance.id}`);
    }

    const bounds: AutoMovieArchetypeTrebuchet.IBounds = AutoMovieArchetypeTrebuchet.bounds(engine);
    assert.ok(bounds.min.y >= -1e-9, `rest min.y ${bounds.min.y} must stand on or above Y = 0`);
    assert.ok(bounds.size.x > 1 && bounds.size.y > 3 && bounds.size.z > 6);
    for (const value of [
      bounds.min.x, bounds.min.y, bounds.min.z,
      bounds.max.x, bounds.max.y, bounds.max.z,
      bounds.size.x, bounds.size.y, bounds.size.z,
    ]) {
      assert.ok(Number.isFinite(value) && !Object.is(value, -0));
    }
  });

  test("articulates arm with plumb counterweight, swing track and release launch without throwing on refusals", (): void => {
    const engine = requireArchetypeFixture(AutoMovieArchetypeTrebuchet.create(undefined, 11));
    const cocked = requireArchetypeFixture(engine.articulate({ arm: -engine.dimensions.cocked! }));
    const released = requireArchetypeFixture(engine.articulate({ arm: engine.dimensions.release! }));
    assert.ok(released.affordance("pouch").frame.translation.y > cocked.affordance("pouch").frame.translation.y);

    const counterweightPart = released.parts.find((p) => p.id === "counterweight")!;
    const up = AutoMovieEngineQuaternion.rotateVector(counterweightPart.transform!.rotation, { x: 0, y: 1, z: 0 });
    assert.ok(nclose(up.x, 0, 1e-9) && nclose(up.y, 1, 1e-9) && nclose(up.z, 0, 1e-9), "counterweight hangs plumb");

    const track = AutoMovieArchetypeTrebuchet.swing(engine, 1.5);
    assert.equal(track.link, "arm");
    assert.equal(track.profile.type, "pendulum");
    assert.equal(track.profile.start, 1.5);
    assert.equal(track.launch, engine.dimensions.release);

    const shot = AutoMovieArchetypeTrebuchet.launch(engine, 120);
    assert.ok(shot.velocity.y > 0 && shot.velocity.z < 0);

    // Deterministic seed replay and structured out-of-range refusal (no throw).
    const replay = requireArchetypeFixture(AutoMovieArchetypeTrebuchet.create(undefined, 11));
    assert.equal(JSON.stringify(engine), JSON.stringify(replay));
    assertArchetypeRefused(AutoMovieArchetypeTrebuchet.create({ counterweight: 999999 }));
    assertArchetypeRefused(engine.articulate({ arm: engine.dimensions.reach! + 1 }));
  });
});
