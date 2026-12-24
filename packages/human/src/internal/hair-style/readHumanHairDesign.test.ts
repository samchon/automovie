import assert from "node:assert/strict";
import type { IAutoMovieHumanError, IAutoMovieHumanHairDesign } from "@automovie/interface";
import { test } from "vitest";

import { AutoMovieHumanHairstyles } from "../../hair/AutoMovieHumanHairstyles";
import type { IHumanHairLook } from "../hair-catalogue/IHumanHairLook";
import { readHumanHairDesign } from "./readHumanHairDesign";

function read(input: object): { readonly value: unknown; readonly errors: readonly IAutoMovieHumanError[] } {
  const errors: IAutoMovieHumanError[] = [];
  return { value: readHumanHairDesign(input, "$.style", errors), errors };
}

const { style }: IHumanHairLook = AutoMovieHumanHairstyles.highPonytail;

test.each(Object.entries(AutoMovieHumanHairstyles))("%s is admitted as it is written", (_name: string, look: IHumanHairLook): void => {
  const { value, errors } = read(JSON.parse(JSON.stringify(look.style)));
  assert.deepEqual(errors, []);
  assert.deepEqual(value, look.style);
});

test("the form of a field is named where it is wrong", (): void => {
  const { errors } = read({
    ...style, loose: "a little", hem: 3, wind: 1, locks: [{ ...style.locks[0], side: "left", tie: undefined }],
  });
  assert.deepEqual(errors.map(({ path }: IAutoMovieHumanError): string => path), [
    "$.style.wind", "$.style.locks[0].side", "$.style.locks[0].tie", "$.style.hem", "$.style.loose",
  ]);
});

test("a style that cannot be grown says why", (): void => {
  const broken = (edit: Partial<IAutoMovieHumanHairDesign>): number => read({ ...style, ...edit }).errors.length;
  assert.equal(broken({ locks: [] }), 1);
  assert.equal(broken({ ties: [] }), style.locks.length);
  assert.equal(broken({ locks: [style.locks[0]!, style.locks[0]!] }), 1);
  assert.equal(broken({ loose: 2, hem: { front: 0, back: 1 } }), 2);
  assert.equal(broken({ locks: [{ ...style.locks[0]!, rope: { strands: 2.5, thickness: 8, pitch: NaN } }] }), 2);
  assert.equal(broken({ parts: [{ name: "short", points: [{ bearing: 200, elevation: 0 }] }] }), 2);
});
