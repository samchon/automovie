import type {
  IAutoMovieCompilerReference,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMovieRigMaterial,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeKendoDo } from "./AutoMovieArchetypeKendoDo";
import { AutoMovieArchetypeKendoKote } from "./AutoMovieArchetypeKendoKote";
import { AutoMovieArchetypeKendoMen } from "./AutoMovieArchetypeKendoMen";
import { AutoMovieArchetypeKendoTare } from "./AutoMovieArchetypeKendoTare";

/** Authored indentation readings: no kendo padding was measured. */
const PADDING: IAutoMovieRigMaterial.IPressed = {
  area: 0.005,
  rows: [
    { force: 50, depth: 0.004 },
    { force: 200, depth: 0.01 },
  ],
  greatest: 0.014,
};

function collectLeafMaterials(
  part: IAutoMoviePart | IAutoMovieCompilerReference<"part-model">,
): (string | undefined)[] {
  if (!("type" in part)) return [];
  if (part.type === "leaf") return [part.element.material];
  if (part.type !== "assembly") return [];
  const out: (string | undefined)[] = [];
  for (const use of Object.values(part.uses)) {
    const count = use.copies?.length ?? 1;
    const mats = collectLeafMaterials(use.part);
    for (let i = 0; i < count; i += 1) out.push(...mats);
  }
  return out;
}

interface IKendoCase {
  readonly part: (pressed?: IAutoMovieRigMaterial.IPressed) => IAutoMoviePartAssembly;
  readonly paddedCount: number;
  readonly rigidCount: number;
}

const PIECES: Readonly<Record<string, IKendoCase>> = {
  kendoDo: {
    part: (pressed) => AutoMovieArchetypeKendoDo.part({ pressed }),
    paddedCount: 1,
    rigidCount: 1,
  },
  kendoTare: {
    part: (pressed) => AutoMovieArchetypeKendoTare.part({ pressed }),
    paddedCount: 8,
    rigidCount: 0,
  },
  kendoKote: {
    part: (pressed) => AutoMovieArchetypeKendoKote.part({ pressed }),
    paddedCount: 6,
    rigidCount: 0,
  },
  kendoMen: {
    part: (pressed) => AutoMovieArchetypeKendoMen.part({ pressed }),
    paddedCount: 4,
    rigidCount: 17,
  },
};

describe("kendo armour padding", (): void => {
  for (const [name, { part, paddedCount, rigidCount }] of Object.entries(PIECES)) {
    test(`${name} assigns pressed padding to fabric solids only when stated`, (): void => {
      const plain = part(undefined);
      assert.equal(plain.rig?.materials, undefined);

      const cushioned = part(PADDING);
      assert.deepEqual(cushioned.rig?.materials, [{ id: "fabric", pressed: PADDING }]);

      const materials = collectLeafMaterials(cushioned);
      const fabricCount = materials.filter((material) => material === "fabric").length;
      assert.equal(fabricCount, paddedCount, `${name} padded fabric count`);
      assert.equal(materials.length - fabricCount, rigidCount, `${name} rigid count`);

      const fixture = openPartFixture({ plain, cushioned });
      try {
        assert.ok(fixture.weigh("cushioned").mass > 0, `${name} compiles`);
      } finally {
        fixture.close();
      }
    });
  }
});
