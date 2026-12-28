import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPartFixture } from "../../test/archetypes/IPartFixture";
import { assertPartDetail } from "../../test/archetypes/assertPartDetail";
import { openPartFixture } from "../../test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../test/archetypes/requireArchetypeFixture";
import { tallyPartColors } from "../../test/archetypes/tallyPartColors";
import { MATERIAL_FINISH } from "./MATERIAL_FINISH";
import { boxSolid } from "./boxSolid";
import { declareMechanismPart } from "./declareMechanismPart";
import { facing } from "./facing";

test("shows the bare material of a solid unless its own color or opacity is stated", (): void => {
  const cube = [0.1, 0.1, 0.1] as const;
  const fixture: IPartFixture = openPartFixture({
    block: declareMechanismPart({
      members: {
        body: {
          solids: {
            bare: boxSolid("oak", cube, [0, 0, 0]),
            painted: boxSolid("oak", cube, [0.1, 0, 0], { color: "#c0392b" }),
            pane: boxSolid("glass", cube, [0.2, 0, 0]),
            mirror: boxSolid("glass", cube, [0.3, 0, 0], { opacity: 1 }),
          },
        },
      },
    }),
  });
  try {
    const { oak, glass } = MATERIAL_FINISH;
    assert.deepEqual(tallyPartColors(fixture, "block"), {
      [oak.color]: 1,
      "#c0392b": 1,
      [glass.color]: 2,
    });
    const { materials } = requireArchetypeFixture(
      fixture.compiler.model.product(
        { type: "reference", target: "part-model", id: "block" },
        { type: "scene" },
      ),
    );
    const clear = materials.filter(({ baseColor }) => baseColor.hex === glass.color);
    assert.deepEqual(clear.map(({ opacity }) => opacity).sort(), [glass.opacity, 1]);
    // A painted board is as matt as a bare one.
    for (const { baseColor, roughness } of materials)
      if (baseColor.hex !== glass.color) assert.equal(roughness, oak.roughness);
  } finally {
    fixture.close();
  }
});

test("gives physical solids richer default high-detail geometry without changing mass or extent", (): void => {
  assertPartDetail(
    declareMechanismPart({
      members: {
        body: {
          solids: {
            plank: boxSolid("oak", [0.4, 0.04, 0.2], [0, 0.02, 0]),
            cushion: boxSolid("foamRubber", [0.4, 0.08, 0.2], [0, 0.08, 0]),
          },
        },
      },
    }),
    { label: "mechanism-default-detail" },
  );
});

test("compiles emissive lenses, mounted lights, look/light outputs and moving lines", (): void => {
  const fixture: IPartFixture = openPartFixture({
    rigged: declareMechanismPart({
      members: {
        body: {
          solids: {
            base: boxSolid("steel", [0.2, 0.1, 0.2], [0, 0.05, 0]),
          },
        },
        arm: {
          joint: { type: "hinge", at: [0, 0.1, 0], turn: facing("+x"), range: [-45, 45] },
          solids: {
            lens: boxSolid("abs", [0.06, 0.06, 0.02], [0, 0.2, 0.02], {
              color: "#cccccc",
              roughness: 0.15,
              emissive: { r: 1, g: 0.95, b: 0.85, a: null, hex: null },
            }),
          },
        },
      },
      channels: [{ id: "power", unit: "share", range: { least: 0, most: 1 }, rest: 0 }],
      lights: {
        beam: {
          on: "arm",
          at: [0, 0.2, 0.03],
          turn: facing("+z", "+x"),
          light: {
            type: "spot",
            color: { r: 1, g: 0.95, b: 0.85, a: null, hex: null },
            intensity: 100,
            range: 20,
            coneAngle: 40,
            innerConeAngle: 20,
          },
        },
      },
      lines: {
        tether: {
          from: { at: [0, 0.05, 0] },
          to: { on: "arm", at: [0, 0.2, 0] },
          radius: 0.004,
          material: "nylon",
        },
      },
      outputs: [
        { type: "look", channel: "power", on: "arm", solid: "lens", property: "emission", rest: 0 },
        { type: "light", channel: "power", light: "beam", property: "emission", rest: 0 },
      ],
    }),
  });
  try {
    const scene = requireArchetypeFixture(
      fixture.compiler.model.product(
        { type: "reference", target: "part-model", id: "rigged" },
        { type: "scene" },
      ),
    );
    assert.equal(scene.lights?.length, 1);
    assert.equal(scene.outputs?.length, 2);
    assert.ok(scene.outputs?.some(({ to }) => to.type === "material" && to.property === "emission"));
    assert.ok(scene.outputs?.some(({ to }) => to.type === "light" && to.property === "emission"));
    assert.ok(scene.parts.some(({ id }) => id === "tether"));
  } finally {
    fixture.close();
  }
});
