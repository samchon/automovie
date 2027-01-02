import { AutoMovieGeometryModel } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import {
  AutoMovieArchetypeFrame,
  AutoMovieArchetypePart,
} from "../../index";
import { readPart } from "../../internal/test/archetypes/readPart";

test("frame keeps three unrelated fillings' own contacts", () => {
  const frame = { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } as const;
  const mount = { frame, accepts: "both" } as const;
  for (const [name, shape, kg] of [
    ["scaffold", { type: "box", width: 0.05, height: 0.1, depth: 0.12 }, 0.5],
    ["loom", { type: "sphere", radius: 0.03 }, 0.35],
    ["bed", { type: "tube", stations: [{ y: 0, outer: 0.03 }, { y: 0.1, outer: 0.02 }] }, 0.2],
  ] as const) {
    const filling = AutoMovieArchetypePart.leaf({
      element: { shape, material: "wood", weight: { type: "measured", kg } },
      ports: { root: mount },
      sites: { [name]: { frame, surface: { type: "point" } } },
    });
    const slot = {
      part: filling, demand: { mount: "root" }, at: AutoMovieArchetypePart.ref("base", "socket"),
      publish: { sites: { touch: name } },
    };
    const part = AutoMovieArchetypeFrame.part({
      base: "base", body: AutoMovieArchetypePart.frame({ socket: mount }),
      members: { member: slot },
    });
    readPart(part, (product) => {
      assert.equal(product.weigh().mass, kg);
      assert.ok(product.sites().includes("touch"), name);
    });
  }
});

test("frame copies keep each filling's own contacts", () => {
  const frame = { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } as const;
  const mount = { frame, accepts: "both" } as const;
  for (const [name, shape, kg] of [
    ["firewood", { type: "box", width: 0.05, height: 0.1, depth: 0.12 }, 0.5],
    ["beads", { type: "sphere", radius: 0.03 }, 0.35],
    ["plates", { type: "tube", stations: [{ y: 0, outer: 0.03 }, { y: 0.1, outer: 0.02 }] }, 0.2],
  ] as const) {
    const filling = AutoMovieArchetypePart.leaf({
      element: { shape, material: "wood", weight: { type: "measured", kg } },
      ports: { root: mount },
      sites: { [name]: { frame, surface: { type: "point" } } },
    });
    const slot = {
      part: filling, demand: { mount: "root" }, at: AutoMovieArchetypePart.ref("base", "socket"),
      publish: { sites: { touch: name } },
    };
    const part = AutoMovieArchetypeFrame.part({
      base: "base", body: AutoMovieArchetypePart.frame({ socket: mount }),
      members: {
        unit: {
          part: filling, demand: slot.demand,
          at: { copies: { first: slot.at } },
          publish: slot.publish,
        },
      },
    });
    readPart(part, (product) => {
      assert.equal(product.weigh().mass, kg);
      assert.ok(product.sites().includes("touch-first"), name);
    });
  }
});

test("frame reports a missing mount at its slot and keeps the sibling", () => {
  const frame = { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } as const;
  const mount = { frame, accepts: "both" } as const;
  const part = (kg: number) => AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 },
      material: "wood", weight: { type: "measured", kg },
    },
    ports: { socket: mount },
  });
  const built = AutoMovieArchetypeFrame.part({
    base: "base", body: AutoMovieArchetypePart.frame({ socket: mount }),
    members: {
      good: { part: part(1), demand: { mount: "socket" }, at: AutoMovieArchetypePart.ref("base", "socket") },
      bad: { part: part(2), demand: { mount: "absent" }, at: AutoMovieArchetypePart.ref("base", "socket") },
    },
  });
  const result = AutoMovieGeometryModel.assemblePart({ id: "frame", root: AutoMovieArchetypePart.use(built) });
  assert.equal(result.success, false);
  assert.ok(
    result.errors.some(({ kind, segments, value }) =>
      kind === "reference" && segments.includes("bad") && segments.includes("slot") &&
      segments.at(-2) === "demand" && value === "absent",
    ),
    JSON.stringify(result.errors),
  );
  assert.ok(result.value);
  const ids = result.value.model.parts.map(({ id }) => id);
  assert.ok(ids.some((id) => id.includes("good")));
  assert.ok(ids.some((id) => id.includes("bad")));
});

test("frame forwards optional draw and ground declarations unchanged", () => {
  const frame = { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } as const;
  const draw = { family: "frame-test", units: { w: "m" }, fixed: { w: 0.5 } } as const;
  const ground = { stands: true };
  const built = AutoMovieArchetypeFrame.part({
    base: "base",
    body: AutoMovieArchetypePart.frame({ socket: { frame, accepts: "both" } }),
    members: {},
    publish: { draw, ground },
  });
  assert.deepEqual(built.draw, draw);
  assert.deepEqual(built.ground, ground);
});
