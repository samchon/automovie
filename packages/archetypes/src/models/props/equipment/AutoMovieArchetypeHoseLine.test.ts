import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { HOSE_LINE_SIZE } from "../../../internal/handheld-accessories/HOSE_LINE_SIZE";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeHoseLine } from "./AutoMovieArchetypeHoseLine";

describe("AutoMovieArchetypeHoseLine", (): void => {
  test("lays the line its stated length along +Z from the origin into the nozzle and its tip, the hose wrapping its bore", (): void => {
    const fixture = openPartFixture({ hose: AutoMovieArchetypeHoseLine.part({}) });
    try {
      const ref = { type: "reference", target: "part-model", id: "hose" } as const;
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "scene" }),
      );
      const affordances = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "affordances" }),
      );
      const joints = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "joints" }),
      );
      const reader = requireArchetypeFixture(
        fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }),
      );
      const partsOf = (name: string): string[] =>
        scene.parts.map(({ id }) => id).filter((id) => id === name || id.startsWith(`${name}:`));
      const { bore, length } = HOSE_LINE_SIZE;
      const nozzle = archetypeExtent(reader, "z", partsOf("nozzle"));
      assert.ok(Math.abs(nozzle.high - length) <= 1e-12, "the nozzle at the end");
      const line = archetypeExtent(reader, "z", partsOf("hose"));
      const nozzleSite = affordances.find(({ id }) => id === "nozzle");
      const tipSite = affordances.find(({ id }) => id === "tip");
      const flex = joints.find(({ id }) => id === "flex");
      assert.ok(nozzleSite !== undefined && tipSite !== undefined && flex !== undefined);
      // The run bends behind the coupling, so that it never cuts the nozzle's wall.
      assert.ok(Math.abs(line.low) <= 1e-12, "the line starts at the origin");
      assert.ok(Math.abs(line.high - flex.rest.translation.z) <= 1e-12, "the line runs to its bend");
      const coupling = archetypeExtent(reader, "z", partsOf("lead"));
      assert.ok(
        Math.abs(coupling.low - line.high) <= 1e-12 &&
          Math.abs(coupling.high - nozzle.low) <= 1e-12,
        "the coupling joins the bend to the nozzle",
      );
      assert.ok(Math.abs(tipSite.frame.translation.z - length) <= 1e-12, "the tip");
      assert.ok(archetypeExtent(reader, "x", partsOf("hose")).size > bore, "the hose wraps its bore");
    } finally {
      fixture.close();
    }
  });

  test("holds the nozzle over its rear, the hand ending clear behind the bail it swings", (): void => {
    const fixture = openPartFixture({ line: AutoMovieArchetypeHoseLine.part({}) });
    try {
      const ref = { type: "reference", target: "part-model", id: "line" } as const;
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "scene" }),
      );
      const affordances = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "affordances" }),
      );
      const joints = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "joints" }),
      );
      const reader = requireArchetypeFixture(
        fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }),
      );
      const partsOf = (name: string): string[] =>
        scene.parts.map(({ id }) => id).filter((id) => id === name || id.startsWith(`${name}:`));
      const grip = affordances.find(({ id }) => id === "nozzle");
      const bail = joints.find(({ id }) => id === "bail");
      const bailTip = affordances.find(({ id }) => id === "bailTip");
      assert.ok(grip !== undefined && grip.surface?.type === "line" && bail !== undefined && bailTip !== undefined);
      const length: number = Math.abs(
        grip.surface.points[1]!.x - grip.surface.points[0]!.x,
      );
      assert.ok(
        Math.abs(
          grip.frame.translation.z -
            length / 2 -
            archetypeExtent(reader, "z", partsOf("nozzle")).low,
        ) <= 1e-12,
        "from the nozzle's rear",
      );
      assert.ok(
        grip.frame.translation.z + length / 2 <
          archetypeExtent(reader, "z", partsOf("bailBar")).low,
        "clear behind the bail",
      );
      assert.equal(bail.axes[0]?.range?.[1], 90);
      assert.deepEqual(
        [...bail.parts].map((id) => id.split(":")[0]!).sort((a, b) => a.localeCompare(b)),
        ["bailArm-left", "bailArm-right", "bailBar"],
      );
      assert.equal(bailTip.rides, "bail");
      const open = archetypeExtent(reader, "z", partsOf("bailBar"), { bail: [90] });
      assert.ok(open.high < bail.rest.translation.z, "swung back over its hinge");
      assert.ok(
        grip.frame.translation.z + length / 2 < open.low,
        "the hand still ends behind the open bail",
      );
      assert.ok(
        archetypeExtent(reader, "y", partsOf("bailBar"), { bail: [90] }).low >
          archetypeExtent(reader, "y", partsOf("nozzle")).high,
        "over the nozzle",
      );
    } finally {
      fixture.close();
    }
  });

  test("bends the line behind the nozzle and backs it up round the hose on the run behind the bend", (): void => {
    const fixture = openPartFixture({ hose: AutoMovieArchetypeHoseLine.part({}) });
    try {
      const ref = { type: "reference", target: "part-model", id: "hose" } as const;
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "scene" }),
      );
      const affordances = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "affordances" }),
      );
      const joints = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "joints" }),
      );
      const reader = requireArchetypeFixture(
        fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }),
      );
      const partsOf = (name: string): string[] =>
        scene.parts.map(({ id }) => id).filter((id) => id === name || id.startsWith(`${name}:`));
      const flex = joints.find(({ id }) => id === "flex");
      const flexPitch = joints.find(({ id }) => id === "flexPitch");
      const nozzleSite = affordances.find(({ id }) => id === "nozzle");
      const backup = affordances.find(({ id }) => id === "backup");
      assert.ok(
        flex !== undefined &&
          nozzleSite !== undefined &&
          flexPitch !== undefined &&
          backup !== undefined &&
          backup.surface?.type === "line",
      );
      const hold: number = nozzleSite.frame.translation.z;
      assert.ok(flex.rest.translation.z < archetypeExtent(reader, "z", partsOf("nozzle")).low, "behind the nozzle");
      assert.ok((flex.axes[0]?.range?.[1] ?? 0) > 0, "the line bends");
      assert.equal(flexPitch.parent, "flex");
      assert.equal(backup.rides, "flexPitch");
      assert.ok(backup.frame.translation.z < hold, "behind the nozzle");
      const run = archetypeExtent(reader, "z", partsOf("hose"));
      const reach: number = Math.abs(
        backup.surface.points[1]!.x - backup.surface.points[0]!.x,
      ) / 2;
      assert.ok(
        backup.frame.translation.z - reach >= run.low &&
          backup.frame.translation.z + reach <= run.high,
        "on the run",
      );
      assert.ok(
        Math.abs(2 * backup.surface.radius - archetypeExtent(reader, "x", partsOf("hose")).size) <=
          1e-12,
        "round the hose",
      );
    } finally {
      fixture.close();
    }
  });
});
