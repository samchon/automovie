import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartLeaf } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import {
  AutoMovieArchetypeContact,
  AutoMovieArchetypeHeldTool,
  AutoMovieArchetypeLugWrench,
  AutoMovieArchetypePart,
} from "../../index";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../internal/test/archetypes/readPart";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";

for (const radius of [0.015, -0.015])
  test(`held tool validates the socket wrench at bar radius ${radius}`, () => {
    const compiler = new AutoMovieCompiler();
    try {
      const params = { barRadius: radius, gripPlace: 0.2 };
      const after = readPartProducts(compiler, AutoMovieArchetypeLugWrench.part(params));
      assert.equal(after.errors.length === 0, radius > 0);
      if (radius > 0) {
        const grip = after.sites?.find(({ id }) => id === "grip");
        assert.ok(grip?.surface?.type === "line");
        assert.equal(grip.surface.radius, 0.015);
        assert.equal(grip.frame.translation.y, 0.2);
        assert.equal(after.weight?.mass, 1.5);
      }
    } finally {
      compiler.close();
    }
  });

test("held tool removing an optional slot leaves no control, site or mass", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const frame = { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } as const;
    const handle = AutoMovieArchetypePart.leaf({
      element: { shape: { type: "box", width: 0.3, height: 0.03, depth: 0.03 },
        material: "oak", weight: { type: "measured", kg: 1 } },
      ports: { pin: { frame, accepts: "both" } },
      sites: {
        grip: AutoMovieArchetypeContact.of({ frame, shape: { type: "grip", length: 0.2, radius: 0.015 } }),
        edge: AutoMovieArchetypeContact.of({ frame, shape: { type: "edge", length: 0.1 } }),
      },
    });
    for (const mount of ["pin", undefined, "missing"]) {
      const product = readPartProducts(compiler, AutoMovieArchetypeHeldTool.part({
        base: "handle", handle,
        grips: { grip: AutoMovieArchetypePart.ref("handle", "grip") },
        ends: { edge: AutoMovieArchetypePart.ref("handle", "edge") },
        fittings: { guard: mount === undefined ? undefined : {
          part: handle, at: AutoMovieArchetypePart.ref("handle", "pin"), demand: { mount },
          joint: { type: "hinge", range: [0, 90] },
          publish: { sites: { guardEdge: "edge" } },
        } },
      }));
      if (mount === "missing") {
        assert.ok(product.errors.some(({ path }) => path.endsWith("slot.demand.mount")));
        assert.ok(product.sites?.some(({ id }) => id === "grip"), "handle grip stays");
        assert.ok(product.sites?.some(({ id }) => id === "edge"), "handle edge stays");
        continue;
      }
      assert.deepEqual(product.errors, []);
      assert.equal(product.weight?.mass, mount === undefined ? 1 : 2);
      assert.equal(product.sites?.some(({ id }) => id === "guardEdge"), mount !== undefined);
      assert.deepEqual(product.controls, mount === undefined ? {} : { guard: 0 });
    }
  } finally {
    compiler.close();
  }
});

const TOOL_FRAME = { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } as const;
const TOOL_MOUNT = { frame: TOOL_FRAME, accepts: "both" } as const;

function toolPart(): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.2, height: 0.04, depth: 0.04 },
      material: "oak", weight: { type: "measured", kg: 1 },
    },
    ports: {
      pin: TOOL_MOUNT,
      tip: { frame: { xyz: [0.1, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "support" },
    },
    sites: {
      grip: AutoMovieArchetypeContact.of({ frame: TOOL_FRAME, shape: { type: "grip", length: 0.1, radius: 0.01 } }),
      edge: AutoMovieArchetypeContact.of({ frame: TOOL_FRAME, shape: { type: "edge", length: 0.05 } }),
    },
  });
}

test("held tool fitting takes follows and locks under its draw option", () => {
  const part = toolPart();
  const following = (range: readonly [number, number]) => AutoMovieArchetypeHeldTool.part({
    base: "handle", handle: part,
    grips: { grip: AutoMovieArchetypePart.ref("handle", "grip") },
    ends: { edge: AutoMovieArchetypePart.ref("handle", "edge") },
    fittings: {
      leader: {
        part, at: AutoMovieArchetypePart.ref("handle", "pin"), demand: { mount: "pin" },
        joint: { type: "hinge", range: [0, 90] },
        publish: { sites: { leaderEdge: "edge" } },
      },
      follower: {
        part, at: AutoMovieArchetypePart.ref("handle", "pin"), demand: { mount: "pin" },
        joint: { type: "hinge", range },
        follows: { leader: "leader", ratio: -1 },
        publish: { sites: { followerEdge: "edge" } },
      },
    },
  });
  const invalid = openPartFixture({ tool: following([0, 90]) });
  try {
    const reader = requireArchetypeFixture(
      invalid.compiler.parts.prepare("tool", { ports: [], controls: ["leader", "follower"] }),
    );
    try {
      const result = reader.pose({ leader: 45 });
      assert.ok(!result.success);
      assert.deepEqual(result.errors.map(({ kind, value }) => [kind, value]), [["range", -45]]);
    } finally {
      reader.close();
    }
  } finally {
    invalid.close();
  }
  readPart(following([-90, 0]), (tool) => {
    assertNear(tool.follows("follower", "leader", 45), -45, "held tool follower");
    assertNear(tool.follows("follower", "leader", 90), -90, "follower at full travel");
    assert.ok(tool.sites().includes("leaderEdge"));
    assert.ok(tool.sites().includes("followerEdge"));
  });

  const locked = AutoMovieArchetypeHeldTool.part({
    base: "handle", handle: part,
    grips: { grip: AutoMovieArchetypePart.ref("handle", "grip") },
    ends: { edge: AutoMovieArchetypePart.ref("handle", "edge") },
    fittings: {
      guard: {
        part, at: AutoMovieArchetypePart.ref("handle", "pin"), demand: { mount: "pin" },
        joint: { type: "hinge", range: [0, 90] },
        locks: { axis: "guard", moving: "on", fixed: "off" },
        publish: { ports: { tip: "tip" } },
      },
    },
  });
  const use = (option: "on" | "off") => AutoMovieArchetypePart.use(locked, {
    draw: {
      family: "tool-lock", units: {},
      choices: { guard: { value: option, options: { on: {}, off: {} } } },
    },
  });
  readPart(use("on"), (tool) => {
    const closed = tool.port("tip", { guard: 0 }).at;
    const opened = tool.port("tip", { guard: 90 }).at;
    assert.ok(Math.hypot(opened[0] - closed[0], opened[2] - closed[2]) > 0.1, "guard moves");
  });
  readPart(use("off"), (tool) => {
    tool.omits("guard");
  });
});

test("held tool supplied head keeps its own mass and edge", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const handle = toolPart();
    const head = (width: number, kg: number, edgeX: number) => AutoMovieArchetypePart.leaf({
      element: {
        shape: { type: "box", width, height: 0.03, depth: 0.02 },
        material: "steel", weight: { type: "measured", kg },
      },
      ports: { pin: TOOL_MOUNT },
      sites: {
        edge: AutoMovieArchetypeContact.of({
          frame: { xyz: [edgeX, 0, 0], xyzw: [0, 0, 0, 1] },
          shape: { type: "edge", length: width },
        }),
      },
    });
    const build = (fitting: ReturnType<typeof head>, childSite: string) => AutoMovieArchetypeHeldTool.part({
      base: "handle", handle,
      grips: { grip: AutoMovieArchetypePart.ref("handle", "grip") },
      ends: { cuttingEdge: AutoMovieArchetypePart.ref("head", childSite) },
      fittings: {
        head: {
          part: fitting, at: AutoMovieArchetypePart.ref("handle", "pin"), demand: { mount: "pin" },
          publish: { sites: { headEdge: "edge" } },
        },
      },
    });
    const invalid = readPartProducts(compiler, build(head(0.2, 2, 0.1), "headEdge"));
    assert.deepEqual(invalid.errors.map(({ kind, path, value }) => [kind, path, value]), [
      ["reference", "$.root.sites.cuttingEdge.name", "headEdge"],
    ]);
    for (const [width, kg, edgeX] of [[0.2, 2, 0.1], [0.3, 3, 0.15]] as const) {
      const result = readPartProducts(compiler, build(head(width, kg, edgeX), "edge"));
      assert.deepEqual(result.errors, []);
      assert.ok(result.weight !== null);
      assertNear(result.weight.mass, 1 + kg, "handle plus supplied head mass");
      const edge = result.sites?.find(({ id }) => id === "cuttingEdge");
      if (edge === undefined) assert.fail("supplied head edge is missing");
      const published = result.sites?.find(({ id }) => id === "headEdge");
      assert.deepEqual(published?.frame, edge.frame);
      assert.deepEqual(published?.surface, edge.surface);
      assert.ok(edge.surface?.type === "line", "supplied head edge");
      assertNear(edge.frame.translation.x, edgeX, "supplied head edge place");
      const xs = edge.surface.points.map(({ x }) => x);
      assertNear(Math.max(...xs) - Math.min(...xs), width, "supplied head edge length");
    }
  } finally {
    compiler.close();
  }
});
