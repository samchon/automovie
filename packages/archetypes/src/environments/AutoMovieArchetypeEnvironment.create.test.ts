import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { vclose } from "@automovie/config";

import type {
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentContent,
  IAutoMovieEnvironmentModelSourceDeclared,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeEnvironment } from "./AutoMovieArchetypeEnvironment";

/** A crate a hand's width across and as high as a shin. */
const CRATE: IAutoMovieModelDeclaration = {
  id: "crate",
  name: "crate",
  dimensions: {
    family: "box",
    values: {},
    choices: {},
    bands: {},
    figures: {},
    units: {},
  },
  parts: [
    {
      id: "body",
      shape: { type: "box", width: 0.1, height: 0.3, depth: 0.1 },
    },
  ],
  physics: null,
};

const crate: IAutoMovieEnvironmentModelSourceDeclared = {
  type: "declared",
  declaration: CRATE,
};

describe("AutoMovieArchetypeEnvironment.create references", (): void => {
  const table = (): IAutoMovieEnvironmentContent =>
    requireArchetypeFixture(
      AutoMovieArchetypeEnvironment.model({
        model: crate,
        anchors: {
          top: {
            translation: { x: 0.02, y: 0.3, z: -0.01 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: 1, y: 1, z: 1 },
          },
        },
      }),
    );
  const cup = (): IAutoMovieEnvironmentContent =>
    requireArchetypeFixture(AutoMovieArchetypeEnvironment.model({ model: crate }));

  test("places an entry on the anchor of one declared after it, and keeps the source order", (): void => {
    const environment: IAutoMovieEnvironment = requireArchetypeFixture(
      AutoMovieArchetypeEnvironment.create({
        id: "site",
        entries: [
          { id: "cup", content: cup(), place: { on: "table/top" } },
          {
            id: "table",
            content: table(),
            place: { offset: { x: 2, y: 0, z: 3 } },
          },
        ],
      }),
    );
    assert.deepEqual(
      environment.stage.set.map(({ node }) => node),
      ["site/cup", "site/table"],
    );
    const top = environment.anchors["table/top"]!.translation;
    assert.ok(
      vclose(environment.stage.set[0]!.position, top, 1e-9),
      JSON.stringify([environment.stage.set[0]!.position, top]),
    );
    assert.ok(
      vclose(
        top,
        AutoMovieGeometryVector3.add(environment.stage.set[1]!.position, {
          x: 0.02,
          y: 0.3,
          z: -0.01,
        }),
        1e-9,
      ),
      JSON.stringify(top),
    );
  });

  test("refuses an anchor no entry has, naming the anchors there are", (): void => {
    const result = AutoMovieArchetypeEnvironment.create({
      id: "site",
      entries: [
        { id: "table", content: table() },
        { id: "cup", content: cup(), place: { on: "table/side" } },
      ],
    });
    assert.ok(!result.success);
    const refused = result.errors.find(
      ({ path }) => path === "entries.cup.place.on",
    );
    assert.ok(refused !== undefined, JSON.stringify(result.errors));
    assert.equal(refused.value, "table/side");
    assert.ok(
      "feasible" in refused &&
        refused.feasible?.kind === "alternatives" &&
        refused.feasible.values.includes("table/top"),
      JSON.stringify(refused),
    );
  });

  test("refuses entries that stand on each other, naming the circle once", (): void => {
    const result = AutoMovieArchetypeEnvironment.create({
      id: "site",
      entries: [
        { id: "a", content: cup(), place: { on: "b" } },
        { id: "b", content: cup(), place: { on: "a" } },
        { id: "c", content: cup() },
      ],
    });
    assert.ok(!result.success);
    assert.equal(result.errors.length, 1, JSON.stringify(result.errors));
    assert.match(result.errors[0]!.path, /^entries\.(a|b)\.place\.on$/);
    assert.match(result.errors[0]!.reason, /wait for each other/);
  });
});
