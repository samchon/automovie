import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPartFixture } from "../../test/archetypes/IPartFixture";
import { openPartFixture } from "../../test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../test/archetypes/requireArchetypeFixture";
import { tallyPartColors } from "../../test/archetypes/tallyPartColors";
import { MATERIAL_FINISH } from "./MATERIAL_FINISH";
import { boxSolid } from "./boxSolid";
import { declareMechanismPart } from "./declareMechanismPart";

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
