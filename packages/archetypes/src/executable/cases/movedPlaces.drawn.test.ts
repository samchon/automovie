import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertBoundPart } from "../../internal/test/archetypes/assertBoundPart";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../internal/test/archetypes/readPart";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeCableMachine } from "../../templates/gym/AutoMovieArchetypeCableMachine";
import { AutoMovieArchetypeLeverMachine } from "../../templates/gym/AutoMovieArchetypeLeverMachine";
import { AutoMovieArchetypeCar } from "../../templates/vehicles/AutoMovieArchetypeCar";

type BoundMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

test("Preserve clear gaps and pitch in repeated assemblies across a stack edit and undo", () => {
  const pair = (load: BoundMeasure) => AutoMovieArchetypeCableMachine.part({ spacing: 2, selected: load });
  const bound = pair({ dimension: "loadKg" });
  const fixture = openPartFixture({});
  try {
    for (const selected of [8, 16, 90, 8]) {
      requireArchetypeFixture(fixture.compiler.parts.replace([
        AutoMovieArchetypePart.model("literal", AutoMovieArchetypePart.use(pair(selected))),
        AutoMovieArchetypePart.model("bound", AutoMovieArchetypePart.use(bound, {
          draw: { family: "stackPair", units: { loadKg: "kg" }, fixed: { loadKg: selected } },
        })),
      ]));
      for (const id of ["literal", "bound"]) {
        const scene = requireArchetypeFixture(
          fixture.compiler.model.product({ target: "part-model", id }, { type: "scene" }),
        );
        const fixed = scene.parts.filter((part) => part.id.includes("stackResting"));
        assert.equal(fixed.length, selected === 90 ? 0 : 2);
        assert.ok(Math.abs(fixture.weigh(id).mass - 320) < 1e-9);
      }
      assert.deepEqual(fixture.extent("literal"), fixture.extent("bound"));
    }
  } finally {
    fixture.close();
  }
});

for (const [name, unit, value, make, worked] of [
  [
    "cable stack", "kg", 90,
    (selected: BoundMeasure) => AutoMovieArchetypeCableMachine.part({ selected }),
    // The handle hangs 0.2 below a pulley at 0.25, which reaches 0.18 ahead of the post.
    { mass: 180, sites: { grip: { at: [0, 0.05, -0.18], out: [0, 0, -1] } } },
  ],
  [
    "lever stack", "kg", 90,
    (selected: BoundMeasure) => AutoMovieArchetypeLeverMachine.part({
      stack: {
        mass: 90, selected, width: 0.3, depth: 0.12, height: 0.5,
        rise: 0.3, behind: 0.95, top: 0.9906,
      },
    }),
    // The front edge of the seat stands over the origin.
    { mass: 160, sites: { seat: { at: [0, 0.55, 0], out: [0, 1, 0] } } },
  ],
] as const)
  test(`Preserve clear gaps and pitch in repeated assemblies for a drawn ${name}`, () =>
    assertBoundPart(unit, value, make, worked));

test("Preserve clear gaps and pitch in repeated assemblies for drawn car steering", () => {
  const bound = AutoMovieArchetypeCar.part({ kind: "sedan", steeringRatio: { dimension: "ratio" } });
  const steered: Record<number, readonly [number, number]> = {};
  for (const ratio of [8, 16]) {
    const readAngles = (use: ReturnType<typeof AutoMovieArchetypePart.use>): readonly [number, number] => {
      let pair: readonly [number, number] = [0, 0];
      readPart(use, (car) => {
        pair = [
          car.follows("frontLeftWheel", "wheel", 80),
          car.follows("frontRightWheel", "wheel", 80),
        ];
      });
      return pair;
    };
    const literal = readAngles(
      AutoMovieArchetypePart.use(AutoMovieArchetypeCar.part({ kind: "sedan", steeringRatio: ratio })),
    );
    const drawn = readAngles(
      AutoMovieArchetypePart.use(bound, { draw: { family: "road", units: { ratio: "" }, fixed: { ratio } } }),
    );
    assert.ok(Math.abs(drawn[0] - literal[0]) < 1e-9, `left at ${ratio}`);
    assert.ok(Math.abs(drawn[1] - literal[1]) < 1e-9, `right at ${ratio}`);
    assert.ok(Math.abs(literal[0]) > 1 && Math.abs(literal[1]) > 1, `steered at ${ratio}`);
    steered[ratio] = literal;
  }
  assert.ok(Math.abs(steered[8]![0]) > Math.abs(steered[16]![0]), "higher ratio steers less");
});
