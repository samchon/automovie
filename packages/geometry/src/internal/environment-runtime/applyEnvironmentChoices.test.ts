import type { IAutoMovieEnvironmentDeclaration, IAutoMoviePartSpace } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryEnvironment } from "../../environment/AutoMovieGeometryEnvironment";

test.each([8, 16])("changes one literal member layout without copying %i siblings", (count) => {
  const entry: IAutoMoviePartSpace = {
    type: "space", id: "cabin", places: [],
    layout: { type: "environment", id: "lights", entries: [], choices: { lamp: "off", alarm: "off" } },
  };
  const member: IAutoMoviePartSpace = {
    type: "space", id: "deck", places: [],
    children: [{ name: "bay/port", space: entry, frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } }],
  };
  const others = Array.from({ length: count }, (_, i) => ({
    name: String(i), space: member, frame: { xyz: [i, 0, 0], xyzw: [0, 0, 0, 1] },
  } as const));
  const source: IAutoMovieEnvironmentDeclaration = {
    type: "environment", id: "ferry", entries: [], choices: { route: "east" },
    space: { type: "space", id: "ship", places: [], children: [{
      name: "level", space: member, repeat: {
        keys: ["A", "__proto__"], relation: { type: "grid", columns: 1, stepX: 2, stepZ: 2 },
        byKey: { ["__proto__"]: { seed: 17, space: { ...member, id: "upper" } } },
      },
    }, ...others] },
  };
  const apply = AutoMovieGeometryEnvironment.applyChoices;
  const base = apply(source, [], { weather: "wet" });
  assert.equal(base.space, source.space);
  assert.deepEqual(base.choices, { route: "east", weather: "wet" });
  const path = ["level", "__proto__", "bay/port"];
  const lit = apply(base, path, { lamp: "on" });
  const children = lit.space!.children!;
  const changed = children[0]!.repeat!.byKey!["__proto__"]!;
  assert.equal(changed.seed, 17);
  assert.equal(changed.space!.id, "upper");
  assert.deepEqual(changed.space!.children![0]!.space.layout!.choices, { lamp: "on", alarm: "off" });
  assert.deepEqual(entry.layout!.choices, { lamp: "off", alarm: "off" });
  assert.equal(children[0]!.space, member);
  assert.equal(children.slice(1).filter((child, i) => child !== others[i]).length, 0);
  assert.equal(structuredClone(others).filter((child, i) => child !== others[i]).length, count);
  assert.equal(apply(base, ["level"], { lamp: "off" }), base);
  assert.equal(apply(base, ["level", "A", "bay", "port"], { lamp: "on" }), base);
  assert.deepEqual(apply(lit, path, { lamp: "off" }), base);
});
