import assert from "node:assert/strict";
import type { IAutoMovieHumanError } from "@automovie/interface";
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

test("a style of the right form is read whatever its numbers are", (): void => {
  const { value, errors } = read({ ...style, locks: [], loose: 2 });
  assert.deepEqual(errors, []);
  assert.deepEqual(value, { ...style, locks: [], loose: 2 });
});
