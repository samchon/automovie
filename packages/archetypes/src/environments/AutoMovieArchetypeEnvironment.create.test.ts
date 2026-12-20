import { environmentAnchor } from "../internal/test/archetypes/environmentAnchor";
import { compileEnvironment } from "../internal/test/archetypes/compileEnvironment";
import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { vclose } from "@automovie/config";

import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentContent,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeEnvironment } from "./AutoMovieArchetypeEnvironment";

/** A crate a hand's width across and as high as a shin. */
const CRATE: IAutoMovieModelDeclaration = {
  id: "crate",
  name: "crate",
  type: "model", location: { file: "src/environments/AutoMovieArchetypeEnvironment.create.test.ts", line: 21, column: 3 },
  draw: { family: "box", units: {} },
  parts: [
    {
      id: "body",
      shape: { type: "box", width: 0.1, height: 0.3, depth: 0.1 },
    },
  ],
  physics: null,
};

describe("AutoMovieArchetypeEnvironment.create references", (): void => {
  const table = (): IAutoMovieEnvironmentContent =>
    AutoMovieArchetypeEnvironment.model({
        model: CRATE,
        anchors: {
          top: {
            position: { x: 0.02, y: 0.3, z: -0.01 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        },
      });
  const cup = (): IAutoMovieEnvironmentContent =>
    AutoMovieArchetypeEnvironment.model({ model: CRATE });

  test("places an entry on the anchor of one declared after it, and keeps the source order", (): void => {
    const environment: IAutoMovieCompiledEnvironment = requireArchetypeFixture(
      compileEnvironment({ location: { file: "src/environments/AutoMovieArchetypeEnvironment.create.test.ts", line: 48, column: 7 },
        id: "site",
        entries: [
          { id: "cup", type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironment.create.test.ts", line: 51, column: 24 }, content: cup(), place: { on: ["table", "top"] } },
          {
            id: "table",
            type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironment.create.test.ts", line: 54, column: 13 }, content: table(),
            place: { offset: { x: 2, y: 0, z: 3 } },
          },
        ],
      }),
    );
    assert.deepEqual(
      environment.placements.map(({ id }) => id),
      ["site/cup", "site/table"],
    );
    const top = environmentAnchor(environment, "table", "top").position;
    assert.ok(
      vclose(environment.placements[0]!.frame.position, top, 1e-9),
      JSON.stringify([environment.placements[0]!.frame.position, top]),
    );
    assert.ok(
      vclose(
        top,
        AutoMovieGeometryVector3.add(environment.placements[1]!.frame.position, {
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
    const result = compileEnvironment({ location: { file: "src/environments/AutoMovieArchetypeEnvironment.create.test.ts", line: 84, column: 20 },
      id: "site",
      entries: [
        { id: "table", type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironment.create.test.ts", line: 87, column: 24 }, content: table() },
        { id: "cup", type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironment.create.test.ts", line: 88, column: 22 }, content: cup(), place: { on: ["table", "side"] } },
      ],
    });
    assert.ok(!result.success);
    const refused = result.errors.find(
      ({ path }) => path === "$.entries.cup.place.on",
    );
    assert.ok(refused !== undefined, JSON.stringify(result.errors));
    assert.deepEqual(refused.value, ["table", "side"]);
    assert.ok(
      "feasible" in refused &&
        refused.feasible?.kind === "alternatives" &&
        refused.feasible.values.includes("table/top"),
      JSON.stringify(refused),
    );
  });

  test("refuses entries that stand on each other, naming the circle once", (): void => {
    const result = compileEnvironment({ location: { file: "src/environments/AutoMovieArchetypeEnvironment.create.test.ts", line: 106, column: 20 },
      id: "site",
      entries: [
        { id: "a", type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironment.create.test.ts", line: 109, column: 20 }, content: cup(), place: { on: ["b"] } },
        { id: "b", type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironment.create.test.ts", line: 110, column: 20 }, content: cup(), place: { on: ["a"] } },
        { id: "c", type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironment.create.test.ts", line: 111, column: 20 }, content: cup() },
      ],
    });
    assert.ok(!result.success);
    assert.equal(result.errors.length, 1, JSON.stringify(result.errors));
    assert.match(result.errors[0]!.path, /^\$\.entries\.(a|b)\.place\.on$/);
    assert.match(result.errors[0]!.reason, /wait for each other/);
  });
});
