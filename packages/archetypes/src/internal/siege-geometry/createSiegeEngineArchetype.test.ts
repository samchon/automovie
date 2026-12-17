import assert from "node:assert/strict";
import { nclose, vclose } from "@automovie/config";
import { AutoMovieCoreQuaternion } from "@automovie/core";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { assertArchetypeRefused } from "../test/archetypes/assertArchetypeRefused";
import { siegeStructureFloor } from "../test/archetypes/siegeStructureFloor";
import { createSiegeEngineArchetype } from "./createSiegeEngineArchetype";

const CASES = (["trebuchet", "mangonel"] as const).flatMap((kind) =>
  [0, 7].map((seed) => ({ kind, seed })),
);

describe("createSiegeEngineArchetype", (): void => {
  test.each(CASES)(
    "keeps every solid of a $kind above the ground over the arm's whole travel (seed $seed)",
    ({ kind, seed }): void => {
      const engine = requireArchetypeFixture(
        createSiegeEngineArchetype({ kind }, seed),
      );
      const findings: string[] = [];
      siegeStructureFloor(engine, kind, findings);
      assert.deepEqual(findings, []);
    },
  );

  test.each(CASES)(
    "swings the $kind's cradle on the arm's long end and stops at its reach (seed $seed)",
    ({ kind, seed }): void => {
      const engine = requireArchetypeFixture(
        createSiegeEngineArchetype({ kind }, seed),
      );
      const { armLength, axleHeight, cocked, reach } = engine.dimensions;
      const rest = engine.affordance("pouch").frame.translation;
      assert.ok(nclose(rest.z, armLength!, 1e-9));
      const high: number = rest.y - axleHeight!;
      // Straight up, the cradle's mouth faces back over the axle.
      const raised = requireArchetypeFixture(engine.articulate({ arm: 90 }));
      assert.ok(
        vclose(
          raised.affordance("pouch").frame.translation,
          { x: 0, y: axleHeight! + armLength!, z: -high },
          1e-9,
        ),
      );
      assertArchetypeRefused(engine.articulate({ arm: reach! + 1 }));
      assertArchetypeRefused(engine.articulate({ arm: -cocked! - 1 }));
    },
  );

  test("hangs the trebuchet's box plumb as the arm turns", (): void => {
    const engine = requireArchetypeFixture(
      createSiegeEngineArchetype({ kind: "trebuchet" }, 11),
    );
    const { cocked, release, reach } = engine.dimensions;
    for (const arm of [-cocked!, release!, reach!]) {
      const posed = requireArchetypeFixture(engine.articulate({ arm }));
      const box = posed.parts.find((part) => part.id === "counterweight")!;
      const up = AutoMovieCoreQuaternion.rotateVector(box.transform!.rotation, {
        x: 0,
        y: 1,
        z: 0,
      });
      assert.ok(vclose(up, { x: 0, y: 1, z: 0 }, 1e-9), `plumb at ${arm}`);
    }
  });
});
