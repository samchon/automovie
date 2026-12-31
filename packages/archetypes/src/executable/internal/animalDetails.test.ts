import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ANIMAL_DETAILS } from "../../internal/animal-detail/ANIMAL_DETAILS";
import { assertDetailNear } from "../../internal/test/archetypes/assertDetailNear";
import { AutoMovieArchetypeCrab } from "../../internal/models/animals/aquatic/AutoMovieArchetypeCrab";
import { AutoMovieArchetypeSquid } from "../../internal/models/animals/aquatic/AutoMovieArchetypeSquid";
import { AutoMovieArchetypeFrog } from "../../internal/models/animals/wildlife/AutoMovieArchetypeFrog";
import { AutoMovieArchetypeInsect } from "../../internal/models/animals/wildlife/AutoMovieArchetypeInsect";
import { AutoMovieArchetypeSnake } from "../../internal/models/animals/wildlife/AutoMovieArchetypeSnake";
import { AutoMovieArchetypeSpider } from "../../internal/models/animals/wildlife/AutoMovieArchetypeSpider";
import type { AutoMovieArchetypeDetail } from "../../internal/models/core/AutoMovieArchetypeDetail";
import { CHAIN_INPUTS } from "../cases/internal/CHAIN_INPUTS";

type Create = (options: AutoMovieArchetypeDetail.IOptions) => IAutoMovieModelDeclaration;

/** Each specimen with the farthest that an extent may move, metres. */
const ANIMALS: Readonly<Record<keyof typeof ANIMAL_DETAILS, readonly [create: Create, limit: number]>> = {
  crab: [(options) => AutoMovieArchetypeCrab.create({ ...AutoMovieArchetypeCrab.REFERENCE, ...options }, 1), 0.004],
  frog: [(options) => AutoMovieArchetypeFrog.create({ ...AutoMovieArchetypeFrog.REFERENCE, ...options }, 1), 0.004],
  insect: [(options) => AutoMovieArchetypeInsect.create(options, 1), 0.001],
  snake: [(options) => AutoMovieArchetypeSnake.create({ ...CHAIN_INPUTS.snake, ...options }, 1), 0.002],
  spider: [(options) => AutoMovieArchetypeSpider.create({ ...AutoMovieArchetypeSpider.REFERENCE, ...options }, 1), 0.002],
  squid: [(options) => AutoMovieArchetypeSquid.create({ ...AutoMovieArchetypeSquid.REFERENCE, ...options }, 1), 0.004],
};

describe.each(Object.entries(ANIMALS))("animal %s in high detail", (key, [create, limit]) => {
  const drawings = () => create({ detail: "high" }).drawings!;

  test("shows its bodies near their cells", () => {
    assertDetailNear(create, drawings().map(({ part }) => part as string), limit);
  });

  test("draws a part with every row", () => {
    const drawn = new Set(drawings().map(({ form }) => form));
    const rows = ANIMAL_DETAILS[key as keyof typeof ANIMAL_DETAILS];
    assert.deepEqual(rows.filter(([, dress]) => !drawn.has(dress)).map(([name]) => String(name)), []);
  });
});
