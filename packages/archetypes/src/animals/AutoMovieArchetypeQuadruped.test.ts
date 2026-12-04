import type { IAutoMovieModelPart } from "@automovie/interface";

import { assert, test } from "../../../../tooling/test-runner/src/support/unit";
import {
  AutoMovieArchetypeDonkey as Donkey,
  AutoMovieArchetypeMule as Mule,
  AutoMovieArchetypePony as Pony,
  AutoMovieArchetypeQuadruped as Quadruped,
} from "../index";

test("quadruped creation forwards species-specific options and seed through the family route", (): void => {
  const seed: number = 43;
  const cases: ReadonlyArray<readonly [
    Quadruped.IParams,
    () => ReturnType<typeof Quadruped.create>,
  ]> = [
    [{ kind: "pony", breed: "shetland" }, () => Pony.create({ breed: "shetland" }, seed)],
    [{ kind: "mule", sex: "male" }, () => Mule.create({ sex: "male" }, seed)],
    [{ kind: "donkey", id: "donkey" }, () => Donkey.create({ id: "donkey" }, seed)],
  ];
  for (const [params, named] of cases) {
    const actual = Quadruped.create(params, seed);
    const expected = named();
    assert.equal(actual.id, expected.id, params.kind);
    assert.ok(actual.dimensions.withersHeight !== undefined && expected.dimensions.withersHeight !== undefined, params.kind);
    assert.equal(actual.dimensions.withersHeight, expected.dimensions.withersHeight, params.kind);
    assert.deepEqual(actual.parts.map(({ id }: IAutoMovieModelPart): string => id), expected.parts.map(({ id }: IAutoMovieModelPart): string => id), params.kind);
    const trunk = (parts: readonly IAutoMovieModelPart[]): IAutoMovieModelPart["transform"] =>
      parts.find((part) => part.id === "trunk")!.transform;
    const actualTrunk = trunk(actual.parts);
    const expectedTrunk = trunk(expected.parts);
    assert.ok(actualTrunk && expectedTrunk, params.kind);
    assert.deepEqual(actualTrunk.translation, expectedTrunk.translation, params.kind);
  }
});
