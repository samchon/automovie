import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { TORCH_INPUTS } from "../../../executable/cases/internal/TORCH_INPUTS";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeTorch } from "./AutoMovieArchetypeTorch";

describe("AutoMovieArchetypeTorch", (): void => {
  test("stands on its tail with the lens up and the switch raised from the barrel by its travel", (): void => {
    const fixture = openPartFixture({
      torch: AutoMovieArchetypeTorch.part({
        length: 0.12,
        diameter: 0.022,
        headDiameter: 0.03,
        headLength: 0.03,
        kg: 0.09,
        switchOffset: 0.02,
        switchTravel: 0.002,
        switchDiameter: 0.008,
      }),
    });
    try {
      const ref = { type: "reference", target: "part-model", id: "torch" } as const;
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
      const near = (actual: number, expected: number, label: string): void =>
        assert.ok(Math.abs(actual - expected) <= 1e-12, `${label}: ${actual}`);
      const barrel = archetypeExtent(reader, "y", partsOf("barrel"));
      near(barrel.low, 0, "tail");
      near(barrel.high, 0.09, "barrel");
      const head = archetypeExtent(reader, "y", partsOf("head"));
      near(head.low, 0.09, "neck");
      near(head.high, 0.12, "lens end");
      near(archetypeExtent(reader, "x", partsOf("head")).size, 0.03, "head");
      near(fixture.weigh("torch").mass, 0.09, "mass");

      const grip = affordances.find((a) => a.id === "grip")!;
      assert.ok(grip.surface?.type === "line");
      const gripLen: number = Math.abs(grip.surface.points[1]!.x - grip.surface.points[0]!.x);
      near(grip.frame.translation.y, 0.045, "grip");
      near(gripLen, 0.09, "grip length");
      near(2 * grip.surface.radius, 0.022, "grip aperture");

      const up = { x: 0, y: 1, z: 0 };
      const lens = affordances.find((a) => a.id === "lens")!;
      near(lens.frame.translation.y, 0.12, "lens");
      near(AutoMovieGeometryQuaternion.rotateVector(lens.frame.rotation, up).y, 1, "lens upward");

      const button = affordances.find((a) => a.id === "switchPush")!;
      const switchJoint = joints.find((j) => j.id === "switch")!;
      near(button.frame.translation.y, 0.07, "switch height");
      near(button.frame.translation.z, 0.013, "switch raised");
      near(
        archetypeExtent(reader, "z", partsOf("button")).high,
        0.013,
        "the button is drawn where it is pressed",
      );
      assert.equal(switchJoint.axes[0]?.range?.[1], 0.002);
      near(AutoMovieGeometryQuaternion.rotateVector(button.frame.rotation, up).z, 1, "switch outward");
    } finally {
      fixture.close();
    }
  });

  test("refuses a head as long as the light or non-positive travel", (): void => {
    for (const change of [
      { headLength: 0.254 },
      { switchTravel: 0 },
      { kg: 0 },
    ] as const)
      refusePart(
        AutoMovieArchetypeTorch.part({ ...TORCH_INPUTS, model: "twoCellD", ...change }),
        /stations|height|positive|mass|kg|range|must/i,
      );
  });
});
