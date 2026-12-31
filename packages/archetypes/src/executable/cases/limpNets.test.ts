import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeBasketballHoop } from "../../templates/sport/AutoMovieArchetypeBasketballHoop";
import { AutoMovieArchetypeTennisNet } from "../../templates/sport/AutoMovieArchetypeTennisNet";
import { AutoMovieArchetypeVolleyballNet } from "../../templates/sport/AutoMovieArchetypeVolleyballNet";
import { AutoMovieArchetypeFieldGoal } from "../../templates/sport/field/AutoMovieArchetypeFieldGoal";
import { AutoMovieArchetypeWaterPoloGoal } from "../../templates/sport/field/AutoMovieArchetypeWaterPoloGoal";
import { SPORT_INPUTS } from "./internal/SPORT_INPUTS";
import { archetypeFamilyCompiler } from "./internal/archetypeFamilyCompiler";
import { asPartCase } from "./internal/asPartCase";
import { publishedParts } from "./internal/publishedParts";

/** Authored values: no net was measured. */
const MESH = {
  fabric: { bending: 2e-5, warp: 4000, weft: 3000 },
  source: "Authored for this test.",
  weight: 0.2,
} as const;

type Mesh = AutoMovieArchetypeFieldGoal.IMesh | undefined;

const LOOPS: readonly number[] = [0, 1, 2, 3, 4, 5, 6, 7];

/** Each net with its limp sides, the ties of each and the twine that each carries. */
const NETS: Readonly<
  Record<
    string,
    {
      create: (mesh: Mesh) => ReturnType<typeof asPartCase>;
      sides: Readonly<Record<string, readonly [held: readonly string[], carries: readonly string[]]>>;
    }
  >
> = {
  "football goal": {
    create: (mesh) =>
      asPartCase("case", AutoMovieArchetypeFieldGoal.part({ massKg: SPORT_INPUTS.footballGoal.mass, kind: "footballGoal", mesh }), { seed: 1 }),
    sides: {
      netLeft: [["hemPostLeft", "hemTopLeft", "hemRearLeft", "hemSideLeft"], ["netLeftStrings"]],
      netRight: [["hemPostRight", "hemTopRight", "hemRearRight", "hemSideRight"], ["netRightStrings"]],
      netTop: [["hemCrossbar", "hemCrest", "hemTopLeft", "hemTopRight"], ["netTopStrings"]],
      netRear: [["hemCrest", "hemFoot", "hemRearLeft", "hemRearRight"], ["netRearStrings"]],
    },
  },
  "tennis net": {
    create: (mesh) => asPartCase("case", AutoMovieArchetypeTennisNet.part({ massKg: SPORT_INPUTS.tennisNet.mass, mesh }), { seed: 1 }),
    sides: {
      "net-left": [["hemCordLeft", "hemPostLeft", "hemStrap"], ["net/twine-left"]],
      "net-right": [["hemCordRight", "hemPostRight", "hemStrap"], ["net/twine-right"]],
    },
  },
  "volleyball net": {
    create: (mesh) => asPartCase("case", AutoMovieArchetypeVolleyballNet.part({ massKg: SPORT_INPUTS.volleyballNet.mass, mesh }), { seed: 1 }),
    sides: { mesh: [["hemTop", "hemFootLeft", "hemFootRight"], ["net/twine"]] },
  },
  "basketball hoop": {
    create: (mesh) =>
      asPartCase("case", AutoMovieArchetypeBasketballHoop.part(
        { massKg: SPORT_INPUTS.basketballHoop.mass, basket: { loops: 8 }, mesh: mesh && { ...mesh, mass: 0.1 } },
      ), { seed: 1 }),
    sides: { net: [LOOPS.map((loop) => `loop${loop}`), ["hoop/strings"]] },
  },
  "water polo goal": {
    create: (mesh) =>
      asPartCase("case", AutoMovieArchetypeWaterPoloGoal.part(
        { massKg: SPORT_INPUTS.waterPoloGoal.mass, mesh: mesh && { ...mesh, pitch: 0.1 } },
      ), { seed: 1 }),
    sides: {
      "net-left": [["hemPostLeft", "hemTopLeft", "hemRearLeft"], ["net-leftStrings"]],
      "net-right": [["hemPostRight", "hemTopRight", "hemRearRight"], ["net-rightStrings"]],
      netTop: [["hemRail", "hemCrossbar", "hemTopLeft", "hemTopRight"], ["netTopStrings"]],
      netBack: [["hemRail", "hemRearLeft", "hemRearRight"], ["netBackStrings"]],
    },
  },
};

for (const [name, { create, sides }] of Object.entries(NETS))
  test(`the ${name} hangs limp where it is tied only when its mesh is measured`, (): void => {
    const read = (mesh: Mesh) => {
      const publication = requireArchetypeFixture(archetypeFamilyCompiler.model.compile(create(mesh)));
      return {
        publication,
        yields: requireArchetypeFixture(archetypeFamilyCompiler.model.product(publication, { type: "yields" })),
      };
    };
    assert.deepEqual(read(undefined).yields, {});
    const { publication, yields } = read(MESH);
    const limp = Object.entries(sides).flatMap(([part, [held, carries]]) =>
      publishedParts({ compiler: archetypeFamilyCompiler, publication }, part).map((id) => ({ id, held, carries })),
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
