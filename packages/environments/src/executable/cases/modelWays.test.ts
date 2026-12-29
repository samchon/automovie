import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieEnvironmentFeature } from "../../index";
import { plainBox } from "../../internal/test/place-changes/plainBox";
import { requireFixture } from "./requireFixture";

test("a supplied deck joins the two grounds by its named way", () => {
  using compiler = new AutoMovieCompiler();
  const ground = (id: string, z: number) => ({
    type: "place" as const, id, place: { offset: { x: -2, y: 0, z } },
    content: AutoMovieEnvironmentFeature.terrain({
      width: 4, depth: 4, tolerance: 0.01, finish: { color: "#889900", roughness: 0.5 },
      relief: { type: "plane" },
    }),
  });
  const place = requireFixture(compiler.environment.compile({
    type: "environment", id: "yard", entries: [
      ground("near", -6), ground("far", 2),
      {
        id: "model", type: "place", place: { offset: { x: 0, y: -0.1, z: 0 } },
        content: AutoMovieEnvironmentFeature.model({
          model: { part: plainBox([1.5, 0.2, 4]) }, grounds: ["top"],
          ways: [{
            id: "deck", from: ["near"], to: ["far"], width: 1.5,
            points: [{ x: 0, y: 0.1, z: -2 }, { x: 0, y: 0.1, z: 2 }],
          }],
        }),
      },
    ],
  }));
  const { links, portals } = requireFixture(compiler.environment.routeGraph(place));
  assert.deepEqual(portals.map(({ spaceId }) => spaceId), ["yard/near", "yard/far"]);
  assert.deepEqual(links.map(({ connectorId, from, to, fixtureId, length }) => [connectorId, from, to, fixtureId, length]), [
    ["yard/model/deck", "yard/model/deck/from", "yard/model/deck/to", null, 4],
    ["yard/model/deck", "yard/model/deck/to", "yard/model/deck/from", null, 4],
  ]);
});
