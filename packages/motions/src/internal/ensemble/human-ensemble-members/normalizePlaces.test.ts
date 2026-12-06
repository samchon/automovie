import type { IAutoMovieMotionHumanEnsemble } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { normalizePlaces } from "./normalizePlaces";

const input = (places?: IAutoMovieMotionHumanEnsemble.IPlacesInput): IAutoMovieMotionHumanEnsemble.IInput => ({
  id: "row",
  seed: "s",
  count: 2,
  get bodies(): never {
    throw new Error("normalising places reads no body pool");
  },
  ...(places === undefined ? {} : { places }),
});

/** A refusal that records its axis by throwing it. */
const refuse = (axis: string): never => {
  throw new Error(`refused ${axis}`);
};

const A: IAutoMovieMotionHumanEnsemble.IPlace = { at: { x: 0, y: 0, z: 0 }, yaw: 0 };
const B: IAutoMovieMotionHumanEnsemble.IPlace = { at: { x: 1, y: 0, z: 2 }, yaw: 90 };

describe("normalizePlaces", () => {
  test("tags a bare list as a list of its values", () => {
    assert.deepEqual(normalizePlaces(input([A, B]), refuse), { type: "list", values: [A, B] });
  });

  test("keeps an already tagged form as it is", () => {
    const tagged = { type: "list" as const, values: [B] };
    assert.equal(normalizePlaces(input(tagged), refuse), tagged);
  });

  test("wraps a rule so each read calls it with the input as this", () => {
    const seen: unknown[] = [];
    const ensembleInput = input(function (this: IAutoMovieMotionHumanEnsemble.IInput, index: number) {
      seen.push(this);
      return index === 0 ? A : B;
    });
    const places = normalizePlaces(ensembleInput, refuse);
    assert.equal(places.type, "rule");
    if (places.type !== "rule") return;
    assert.deepEqual([places.read(0), places.read(1)], [A, B]);
    assert.deepEqual(seen, [ensembleInput, ensembleInput]);
  });

  test("refuses on places when neither places nor a formation is given", () => {
    assert.throws(() => normalizePlaces(input(), refuse), /refused places/);
  });
});
