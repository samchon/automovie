import assert from "node:assert/strict";
import { test } from "vitest";

import { inspectArchetypeKindSelection } from "../../../executable/cases/internal/inspectArchetypeKindSelection";
import { assertArchetypeRefused } from "../../../internal/test/archetypes/assertArchetypeRefused";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeHorse } from "../equine/AutoMovieArchetypeHorse";
import { AutoMovieArchetypePony } from "../equine/AutoMovieArchetypePony";
import { AutoMovieArchetypeCamel } from "../wildlife/AutoMovieArchetypeCamel";
import { AutoMovieArchetypeDeer } from "../wildlife/AutoMovieArchetypeDeer";
import { AutoMovieArchetypeCat } from "./AutoMovieArchetypeCat";
import { AutoMovieArchetypeDog } from "./AutoMovieArchetypeDog";
import { AutoMovieArchetypeDonkey } from "./AutoMovieArchetypeDonkey";
import { AutoMovieArchetypeMule } from "./AutoMovieArchetypeMule";
import { AutoMovieArchetypeOx } from "./AutoMovieArchetypeOx";
import { AutoMovieArchetypeQuadruped } from "./AutoMovieArchetypeQuadruped";

/** The masses the shared quadruped kind cases state for a dog, an ox and a camel. */
const DOG = 23;
const OX = 300;
const CAMEL = 450;

/** The family that builds each kind on its own. */
const OWN: Readonly<
  Record<
    AutoMovieArchetypeQuadruped.Kind,
    (seed: number) => AutoMovieArchetype.IAdmission<AutoMovieArchetype>
  >
> = {
  horse: (seed) => AutoMovieArchetypeHorse.create({}, seed),
  pony: (seed) => AutoMovieArchetypePony.create({}, seed),
  donkey: (seed) => AutoMovieArchetypeDonkey.create({}, seed),
  mule: (seed) => AutoMovieArchetypeMule.create({}, seed),
  dog: (seed) => AutoMovieArchetypeDog.create({ mass: DOG }, seed),
  cat: (seed) => AutoMovieArchetypeCat.create({}, seed),
  ox: (seed) => AutoMovieArchetypeOx.create({ mass: OX }, seed),
  camel: (seed) => AutoMovieArchetypeCamel.create({ mass: CAMEL }, seed),
  deer: (seed) => AutoMovieArchetypeDeer.create({}, seed),
};

/** The selector's params for one kind, with the mass a dog, an ox and a camel need. */
function params(kind: AutoMovieArchetypeQuadruped.Kind): AutoMovieArchetypeQuadruped.IParams {
  const masses: Partial<Record<AutoMovieArchetypeQuadruped.Kind, number>> = {
    dog: DOG,
    ox: OX,
    camel: CAMEL,
  };
  const mass: number | undefined = masses[kind];
  return (mass === undefined ? { kind } : { kind, mass }) as AutoMovieArchetypeQuadruped.IParams;
}

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      AutoMovieArchetypeQuadruped.KINDS,
      (kind, seed) => AutoMovieArchetypeQuadruped.create(params(kind), seed),
      OWN,
    ),
    [],
  );
});

test("refuses an undocumented kind, offering the documented kinds", (): void => {
  assertArchetypeRefused(
    AutoMovieArchetypeQuadruped.create(
      { kind: "zebra" } as unknown as AutoMovieArchetypeQuadruped.IParams,
      1,
    ),
    {
      axis: "kind",
      feasible: { kind: "alternatives", values: [...AutoMovieArchetypeQuadruped.KINDS] },
    },
  );
});
