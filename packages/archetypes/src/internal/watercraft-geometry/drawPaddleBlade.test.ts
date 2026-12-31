import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeCanoePaddle } from "../../templates/vehicles/AutoMovieArchetypeCanoePaddle";
import { AutoMovieArchetypeKayakPaddle } from "../../templates/vehicles/AutoMovieArchetypeKayakPaddle";
import { assertDetailSelection } from "../test/archetypes/assertDetailSelection";

const feather: number = AutoMovieArchetypeKayakPaddle.REFERENCE.featherTurn!;

for (const [size, params] of [
  ["read", { length: 2.4, gripSpacing: 0.54 }],
  ["short", { length: 2.2, bladeLength: 0.38, bladeWidth: 0.13, gripSpacing: 0.4, shaftDiameter: 0.024 }],
] as const)
  test(`water detail crowns both blades of the ${size} kayak paddle and keeps its feather`, (): void => {
    const { detailed, base } = assertDetailSelection(
      (options) => AutoMovieArchetypePart.use(AutoMovieArchetypeKayakPaddle.part({ ...params }), { ...options, seed: 1 }),
      "right-blade-left",
      [{ feather: [-feather] }, { feather: [feather / 2] }, { feather: [feather] }],
    );
    assert.deepEqual(names(detailed, base), [
      "ferrule", "left-blade-left", "left-blade-right", "right-blade-left", "right-blade-right",
    ]);
  });

test("water detail crowns the canoe paddle's blade and turns its T-grip", (): void => {
  const { detailed, base } = assertDetailSelection(
    (options) => AutoMovieArchetypePart.use(AutoMovieArchetypeCanoePaddle.part({ gripSetback: 0.24 }), { ...options, seed: 1 }), "blade-left", [],
  );
  assert.deepEqual(names(detailed, base), ["blade-left", "blade-right", "top-grip"]);
});

type Pair = ReturnType<typeof assertDetailSelection>;

/** The declared parts whose surface the high detail draws. */
function names(detailed: Pair["detailed"], base: Pair["base"]): string[] {
  return [...new Set(detailed.flatMap(({ name, geometry }, i) =>
    name !== null && !isDeepStrictEqual(geometry, base[i]!.geometry) ? [name] : [],
  ))].sort();
}
