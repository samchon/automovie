import assert from "node:assert/strict";

import type { IAutoMovieHumanParameters, IAutoMovieHumanParts } from "@automovie/interface";
import { test } from "vitest";

import { AutoMovieHumanParameters } from "../../generation/anatomy/AutoMovieHumanParameters";
import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";

test("facial profiles retain valid siblings when another choice cannot be resolved", (): void => {
  const right: IAutoMovieHumanParts.IFeature = { region: "lids", side: "right", factory: "anatomical", revision: "1" };
  const features: IAutoMovieHumanParts.IFeature[] = [
    right,
    { ...right, side: undefined },
    { ...right, region: "jaw" },
    { ...right, region: "socket", factory: "constructor" },
    { ...right, region: "nostril", revision: "old" },
  ];
  const input: IAutoMovieHumanParameters = { ...HUMAN_TEST_PEOPLE.smallWoman.params, design: { parts: { features } } };
  const read: ReturnType<typeof AutoMovieHumanParameters.decode> = AutoMovieHumanParameters.decode(JSON.stringify(input));
  assert.ok(!read.success && read.value);
  assert.deepEqual(read.errors.map(({ path }: typeof read.errors[number]): string => path),
    ["1", "2.side", "3.factory", "4.revision"].map((suffix: string): string => "$.design.parts.features." + suffix));
  const restored: ReturnType<typeof AutoMovieHumanParameters.restore> = AutoMovieHumanParameters.restore(read.value.identity);
  assert.ok(restored.success);
  assert.deepEqual(restored.value.parameters.design?.parts, { features: [right, { ...right, side: "left" }] });
});
