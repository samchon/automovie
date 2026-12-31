import assert from "node:assert/strict";

import type { IAutoMovieHumanParameters, IAutoMovieHumanParts } from "@automovie/interface";
import { test } from "vitest";

import { AutoMovieHumanParameters } from "../../generation/anatomy/AutoMovieHumanParameters";
import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";

test("an unnamed cut cannot claim a named site or erase the opposite selection", () => {
  const right = { region: "nostril", side: "right", factory: "anatomical", revision: "1" };
  const input = {
    ...HUMAN_TEST_PEOPLE.smallWoman.params,
    design: { parts: { features: [{ ...right, region: "unregistered" }, right] } },
  };
  const read = AutoMovieHumanParameters.decode(JSON.stringify(input));
  assert.ok(!read.success && read.value);
  assert.deepEqual(read.errors.map(({ path }) => path), ["$.design.parts.features.0.region"]);
  assert.deepEqual(read.value.parameters.design?.parts?.features, [right]);
});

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
