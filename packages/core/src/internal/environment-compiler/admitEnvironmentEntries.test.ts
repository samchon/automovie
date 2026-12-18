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
  it("refuses unsafe names, non-whole seeds, tilted frames and bad places", (): void => {
    const errors: IAutoMovieArchetypeError[] = [];
    const declaration: IAutoMovieEnvironmentDeclaration = {
      id: "yard/ ",
      seed: 1.5,
      frame: {
        position: { x: 0, y: Number.POSITIVE_INFINITY, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
      entries: [
        { id: "", content: MASS },
        { id: "a/b", content: MASS },
        { id: "dup", content: MASS },
        { id: "dup", content: MASS },
        {
          id: "bad",
          content: MASS,
          place: { offset: { x: Number.NaN, y: 0, z: 0 } },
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

  it("refuses non-unit and non-finite rotations in frames and places", (): void => {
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
            {
              id: "nan",
              content: MASS,
              place: { turn: { x: Number.NaN, y: 0, z: 0, w: 1 } },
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
      [
        "frame",
        "entries.scaled.place.turn",
        "entries.nan.place.turn",
      ],
    );
    assert.match(errors[0]!.reason, /unit quaternion/);
    assert.match(errors[2]!.reason, /finite/);

    const nonFinite: IAutoMovieArchetypeError[] = [];
    admitEnvironmentEntries(
      {
        id: "yard",
        frame: {
          position: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: Number.NaN, z: 0, w: 1 },
        },
        entries: [{ id: "ok", content: MASS }],
      },
      nonFinite,
    );
    assert.deepEqual(
      nonFinite.map(({ path }) => path),
      ["frame"],
    );
    assert.match(nonFinite[0]!.reason, /finite/);
  });
});

const MASS: IAutoMovieEnvironmentMass = {
  type: "mass",
  outline: { type: "rectangle", x: 0, z: 0, width: 1, depth: 1 },
  height: 1,
  finish: { color: "#808080" },
};
