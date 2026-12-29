import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieRouteManner, IAutoMovieRoutePlan } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieEnvironmentFeature } from "../../index";
import { plainBox } from "../../internal/test/place-changes/plainBox";
import { requireFixture } from "./requireFixture";

function deck(
  compiler: AutoMovieCompiler,
  width: number,
  support?: IAutoMovieRouteManner.Support,
) {
  const point = (z: number) => ({ x: 0, y: 0.1, z });
  const ground = (id: string, z: number) => ({
    type: "place" as const, id, place: { offset: { x: -2, y: 0, z } },
    content: AutoMovieEnvironmentFeature.terrain({
      width: 4, depth: 4, tolerance: 0.01, finish: { color: "#889900", roughness: 0.5 },
      relief: { type: "plane" },
    }),
  });
  return requireFixture(compiler.environment.compile({
    type: "environment", id: "yard", entries: [
      ground("near", -6), ground("far", 2),
      {
        id: "model", type: "place", place: { offset: { x: 0, y: -0.1, z: 0 } },
        content: AutoMovieEnvironmentFeature.model({
          model: { part: plainBox([1.5, 0.2, 4]) }, grounds: ["top"],
          ways: [{
            id: "deck", from: ["near"], to: ["far"], width, support,
            points: support === "holds"
              ? [point(-2), point(-1), point(0), point(1), point(2)]
              : [point(-2), point(2)],
          }],
        }),
      },
    ],
  }));
}

test("a supplied deck joins the two grounds by its named way", () => {
  using compiler = new AutoMovieCompiler();
  const place = deck(compiler, 1.5);
  const { links, portals } = requireFixture(compiler.environment.routeGraph(place));
  assert.deepEqual(portals.map(({ spaceId }) => spaceId), ["yard/near", "yard/far"]);
  assert.deepEqual(links.map(({ connectorId, from, to, fixtureId, length }) => [connectorId, from, to, fixtureId, length]), [
    ["yard/model/deck", "yard/model/deck/from", "yard/model/deck/to", null, 4],
    ["yard/model/deck", "yard/model/deck/to", "yard/model/deck/from", null, 4],
  ]);
});

test("preserves exact physical limits when welding geometry", () => {
  using compiler = new AutoMovieCompiler();
  const body: IAutoMovieRoutePlan.IBody = {
    shapes: [{
      kind: "box", id: "cart", material: "wood",
      halfExtents: { x: 0.375, y: 1, z: 0.375 },
      transform: { position: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    }],
    contacts: [{ x: 0, z: 0 }], slope: 0, step: 0, gap: 0, turning: { radius: 0, courses: [0] },
  };
  const read = (owner: AutoMovieCompiler, support: IAutoMovieRouteManner.Support, shortfall: number) => {
    const width = support === "floor" ? 0.75 - shortfall : 0.75;
    const environment = deck(owner, width, support);
    return owner.environment.linkRoute({
      environment, from: "yard/near", to: "yard/far",
      body: {
        ...body,
        manners: [
          { id: "climb", support: "holds", maxHoldReach: 1 - shortfall },
          { id: "wade", support: "fluid", maxDepth: 0.5 - shortfall },
        ],
      },
      fluidDepth: () => support === "fluid" ? 0.5 : null,
    });
  };
  for (const [support, kind] of [["floor", "width"], ["holds", "hold-reach"], ["fluid", "depth"]] as const) {
    const exact = read(compiler, support, 0);
    assert.ok(exact.success, JSON.stringify(!exact.success && exact.errors));
    assert.equal(exact.value.length, 4);
    assert.equal(exact.value.pieces[0]!.support, support);
    const narrow = read(compiler, support, 2 ** -41);
    assert.equal(narrow.success, false);
    assert.equal(narrow.errors[0]!.kind, kind);
    using fresh = new AutoMovieCompiler();
    assert.deepEqual(read(fresh, support, 2 ** -41), narrow);
    assert.deepEqual(read(compiler, support, 0), exact);
  }
});
