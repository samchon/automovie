import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type {
  IAutoMovieArchetypeError,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentEntry,
  IAutoMovieEnvironmentMass,
} from "@automovie/interface";

import { admitEnvironmentEntries } from "./admitEnvironmentEntries";

describe("admitEnvironmentEntries", (): void => {
  it("refuses unsafe names, non-whole seeds, bad frames and bad places", (): void => {
    const errors: IAutoMovieArchetypeError[] = [];
    const declaration: IAutoMovieEnvironmentDeclaration = {
      id: "yard/ ",
      seed: 1.5,
      frame: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 3 },
      },
      entries: [
        { id: "", content: MASS },
        { id: "a/b", content: MASS },
        { id: "dup", content: MASS },
        { id: "dup", content: MASS },
        {
          id: "bad",
          content: MASS,
          place: { turn: { x: 0, y: 0, z: 0, w: 0.5 } },
        },
        { id: "good", content: MASS, place: { offset: { x: 2, y: 0, z: 3 } } },
      ],
    };
    const admitted: readonly IAutoMovieEnvironmentEntry[] =
      admitEnvironmentEntries(declaration, errors);
    assert.deepEqual(
      admitted.map(({ id }) => id),
      ["dup", "good"],
    );
    assert.deepEqual(
      errors.map(({ path }) => path),
      [
        "id",
        "seed",
        "frame",
        "entries.",
        "entries.a/b",
        "entries.dup",
        "entries.bad.place.turn",
      ],
    );
  });

  it("refuses non-unit rotations in frames and places", (): void => {
    const errors: IAutoMovieArchetypeError[] = [];
    const admitted: readonly IAutoMovieEnvironmentEntry[] =
      admitEnvironmentEntries(
        {
          id: "yard",
          frame: {
            position: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1.5 },
          },
          entries: [
            { id: "ok", content: MASS },
            {
              id: "scaled",
              content: MASS,
              place: { turn: { x: 0, y: 0, z: 0, w: 2 } },
            },
          ],
        },
        errors,
      );
    assert.deepEqual(
      admitted.map(({ id }) => id),
      ["ok"],
    );
    assert.deepEqual(
      errors.map(({ path }) => path),
      ["frame", "entries.scaled.place.turn"],
    );
    assert.match(errors[0]!.reason, /unit quaternion/);
  });
});

const MASS: IAutoMovieEnvironmentMass = {
  type: "mass",
  outline: { type: "rectangle", x: 0, z: 0, width: 1, depth: 1 },
  height: 1,
  finish: { color: "#808080" },
};
