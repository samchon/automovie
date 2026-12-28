import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import { test } from "vitest";

import { assertBoundPart } from "../../internal/test/archetypes/assertBoundPart";
import { AutoMovieArchetypeCableMachine as Cable } from "../../models/gym/AutoMovieArchetypeCableMachine";
import { AutoMovieArchetypeClimbingRope as Rope } from "../../models/gym/AutoMovieArchetypeClimbingRope";
import { AutoMovieArchetypeResistanceBand as Band } from "../../models/gym/AutoMovieArchetypeResistanceBand";
import { AutoMovieArchetypeCar as Car } from "../../models/vehicles/land/AutoMovieArchetypeCar";

type BoundMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

for (const [name, unit, value, make] of [
  ["fixed carriage", "m", 0.5, (high: BoundMeasure) => Cable.part({ low: 0.5, high })],
  ["closed band", "m", 0, (opening: BoundMeasure) => Band.part({ opening })],
  ["rope on floor", "m", 4, (length: BoundMeasure) => Rope.part({ anchor: 3, length })],
  ["car seat", "degrees", 0, (recline: BoundMeasure) => Car.part({ kind: "sedan", recline })],
] as const)
  test(`Preserve clear gaps and pitch in repeated assemblies for a drawn ${name}`, () =>
    assertBoundPart(unit, value, make));
