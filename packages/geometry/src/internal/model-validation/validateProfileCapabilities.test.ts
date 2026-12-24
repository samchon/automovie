import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieConstraintViolation,
  IAutoMovieValidateProfileCapabilities,
} from "@automovie/interface";

import { validateProfileCapabilities } from "./validateProfileCapabilities";

const paths = (profiles: object[]): string[] => {
  const result = validateProfileCapabilities({
    profiles,
  } as unknown as IAutoMovieValidateProfileCapabilities.IProps);
  return result.success
    ? []
    : result.errors.map((v: IAutoMovieConstraintViolation): string => v.path);
};

describe("validateProfileCapabilities", (): void => {
  test("admits named, uniquely identified profiles", (): void => {
    assert.deepEqual(
      paths([
        { id: "vase", name: "Vase", },
        { id: "crate", name: "Crate" },
      ]),
      [],
    );
  });

  test("refuses a blank name and a repeated profile id", (): void => {
    assert.deepEqual(
      paths([
        { id: "vase", name: "Vase" },
        { id: "vase", name: "   " },
      ]),
      ["$input.profiles[1].name", "$input.profiles[1].id"],
    );
  });
});
