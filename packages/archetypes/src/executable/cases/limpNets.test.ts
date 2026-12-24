import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeBasketballHoop } from "../../models/sport/court/AutoMovieArchetypeBasketballHoop";
import { AutoMovieArchetypeTennisNet } from "../../models/sport/court/AutoMovieArchetypeTennisNet";
import { AutoMovieArchetypeVolleyballNet } from "../../models/sport/court/AutoMovieArchetypeVolleyballNet";
import { AutoMovieArchetypeFieldGoal } from "../../models/sport/field/AutoMovieArchetypeFieldGoal";
import type { AutoMovieArchetypeGoal } from "../../models/sport/field/AutoMovieArchetypeGoal";
import { AutoMovieArchetypeWaterPoloGoal } from "../../models/sport/field/AutoMovieArchetypeWaterPoloGoal";
import { SPORT_INPUTS } from "./internal/SPORT_INPUTS";
import { archetypeFamilyCompiler as compiler } from "./internal/archetypeFamilyCompiler";
import { publishedParts } from "./internal/publishedParts";

/** Authored values: no net was measured. */
const MESH = {
  fabric: { bending: 2e-5, warp: 4000, weft: 3000 },
  source: "Authored for this test.",
  weight: 0.2,
} as const;

type Mesh = AutoMovieArchetypeGoal.IMesh | undefined;

const LOOPS: readonly number[] = [0, 1, 2, 3, 4, 5, 6, 7];

/** Each net with its limp sides, the ties of each and the twine that each carries. */
const NETS: Readonly<
  Record<
    string,
    {
      create: (mesh: Mesh) => IAutoMovieModelDeclaration;
      sides: Readonly<Record<string, readonly [held: readonly string[], carries: readonly string[]]>>;
    }
  >
> = {
  "football goal": {
    create: (mesh) =>
      AutoMovieArchetypeFieldGoal.create({ ...SPORT_INPUTS.footballGoal, kind: "footballGoal", mesh }, 1),
    sides: {
      "net-left-stop": [["hemPostLeft", "hemTopLeft", "hemRearLeft", "hemSideLeft"], ["net-left"]],
      "net-right-stop": [["hemPostRight", "hemTopRight", "hemRearRight", "hemSideRight"], ["net-right"]],
      "net-top-stop": [["hemCrossbar", "hemCrest", "hemTopLeft", "hemTopRight"], ["net-top"]],
      "net-rear-stop": [["hemCrest", "hemFoot", "hemRearLeft", "hemRearRight"], ["net-rear"]],
    },
  },
  "tennis net": {
    create: (mesh) => AutoMovieArchetypeTennisNet.create({ ...SPORT_INPUTS.tennisNet, mesh }, 1),
    sides: {
      "net-left": [["hemCordLeft", "hemPostLeft", "hemStrap"], ["net-twine-left"]],
      "net-right": [["hemCordRight", "hemPostRight", "hemStrap"], ["net-twine-right"]],
    },
  },
  "volleyball net": {
    create: (mesh) => AutoMovieArchetypeVolleyballNet.create({ ...SPORT_INPUTS.volleyballNet, mesh }, 1),
    sides: { net: [["hemTop", "hemFootLeft", "hemFootRight"], ["net-twine"]] },
  },
  "basketball hoop": {
    create: (mesh) =>
      AutoMovieArchetypeBasketballHoop.create(
        { ...SPORT_INPUTS.basketballHoop, basket: { loops: 8 }, mesh: mesh && { ...mesh, mass: 0.1 } }, 1,
      ),
    sides: { "net-stop": [LOOPS.map((loop) => `loop${loop}`), LOOPS.map((loop) => `net-${loop}`)] },
  },
  "water polo goal": {
    create: (mesh) =>
      AutoMovieArchetypeWaterPoloGoal.create(
        { ...SPORT_INPUTS.waterPoloGoal, mesh: mesh && { ...mesh, pitch: 0.1 } }, 1,
      ),
    sides: {
      "net-left-stop": [["hemPostLeft", "hemTopLeft", "hemRearLeft"], ["net-left"]],
      "net-right-stop": [["hemPostRight", "hemTopRight", "hemRearRight"], ["net-right"]],
      "net-top-stop": [["hemRail", "hemCrossbar", "hemTopLeft", "hemTopRight"], ["net-top"]],
      "net-back-stop": [["hemRail", "hemRearLeft", "hemRearRight"], ["net-back"]],
    },
  },
};

for (const [name, { create, sides }] of Object.entries(NETS))
  test(`the ${name} hangs limp where it is tied only when its mesh is measured`, (): void => {
    const read = (mesh: Mesh) => {
      const publication = requireArchetypeFixture(compiler.model.compile(create(mesh)));
      return {
        publication,
        yields: requireArchetypeFixture(compiler.model.product(publication, { type: "yields" })),
      };
    };
    assert.deepEqual(read(undefined).yields, {});
    const { publication, yields } = read(MESH);
    const limp = Object.entries(sides).flatMap(([part, [held, carries]]) =>
      publishedParts({ compiler, publication }, part).map((id) => ({ id, held, carries })),
    );
    assert.deepEqual(Object.keys(yields).sort(), limp.map(({ id }) => id).sort());
    for (const { id, held, carries } of limp) {
      const give = yields[id];
      assert.ok(give?.type === "sheet", id);
      assert.deepEqual(give.fabric, MESH.fabric);
      assert.deepEqual(give.held, held);
      assert.deepEqual(give.carries, carries);
      assert.ok(give.open! > 0.7 && give.open! < 1, `${id} is open by ${give.open}`);
    }
  });
