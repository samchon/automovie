import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartFrame, IAutoMoviePartLeaf } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeMeasure } from "../assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "./AutoMovieArchetypeContact";

const frame = { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } as const;
const down = { type: "turns", xyz: [0, 0, 0], turns: [{ axis: "x", degrees: 180 }] } as const;
const length = AutoMovieArchetypeMeasure.quantity<"len">("len");

test("contact typed sites map every shape with authored defaults and preserved common fields", () => {
  assert.deepEqual(AutoMovieArchetypeContact.grip({ frame, length, radius: 0.015 }), {
    frame,
    width: length,
    surface: { type: "span", length, radius: 0.015 },
    holds: { turnX: { type: "open" } },
  });
  const handle = AutoMovieArchetypeContact.handle({ frame, length: 0.2, radius: 0.015 });
  assert.deepEqual(handle, {
    frame,
    width: 0.2,
    surface: { type: "span", length: 0.2, radius: 0.015 },
  });
  assert.deepEqual(AutoMovieArchetypeContact.edge({ frame, length: 0.1 }), {
    frame,
    width: 0.1,
    surface: { type: "span", length: 0.1 },
  });
  assert.deepEqual(AutoMovieArchetypeContact.ledge({ frame, length: 0.2, thickness: 0.04 }), {
    frame,
    width: 0.2,
    surface: {
      type: "span",
      length: 0.2,
      radius: { operator: "*", left: 0.5, right: 0.04 },
    },
  });
  assert.deepEqual(AutoMovieArchetypeContact.round({ frame, radius: 0.05, thickness: 0.01 }), {
    frame,
    surface: { type: "round", radius: 0.05, thickness: 0.01 },
    holds: { turnY: { type: "open" } },
  });
  assert.deepEqual(AutoMovieArchetypeContact.pad({ frame, width: 0.2, depth: 0.3 }), {
    frame,
    width: 0.2,
    depth: 0.3,
    surface: { type: "rectangle", width: 0.2, depth: 0.3 },
  });
  assert.deepEqual(AutoMovieArchetypeContact.seat({ frame, width: 0.2, depth: 0.3 }), {
    frame,
    width: 0.2,
    depth: 0.3,
    surface: {
      type: "rectangle",
      width: 0.2,
      depth: 0.3,
      frame: {
        position: { x: 0, y: 0, z: { operator: "*", left: -0.5, right: 0.3 } },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    },
  });
  assert.deepEqual(AutoMovieArchetypeContact.point({ frame }), { frame, surface: { type: "point" } });
  assert.deepEqual(AutoMovieArchetypeContact.opening({ frame, width: 0.9, height: 2 }), {
    frame,
    width: 0.9,
    height: 2,
    surface: { type: "span", length: 0.9 },
  });
  assert.deepEqual(AutoMovieArchetypeContact.opening({ frame, width: 0.9, height: 2, depth: 0.2 }), {
    frame,
    width: 0.9,
    height: 2,
    depth: 0.2,
    surface: { type: "rectangle", width: 0.9, depth: 0.2 },
  });
  assert.deepEqual(AutoMovieArchetypeContact.mouth({ frame, radius: 0.06, thickness: 0.004 }), {
    frame,
    surface: { type: "round", radius: 0.06, thickness: 0.004 },
    holds: { turnY: { type: "open" } },
  });
  for (const site of [
    AutoMovieArchetypeContact.wear({ frame, width: 0.2, depth: 0.3 }),
    AutoMovieArchetypeContact.rest({ frame, width: 0.2, depth: 0.3 }),
    AutoMovieArchetypeContact.top({ frame, width: 0.2, depth: 0.3 }),
    AutoMovieArchetypeContact.inside({ frame, width: 0.2, depth: 0.3 }),
    AutoMovieArchetypeContact.face({ frame, width: 0.2, depth: 0.3 }),
  ]) {
    assert.deepEqual(site, {
      frame,
      width: 0.2,
      depth: 0.3,
      surface: { type: "rectangle", width: 0.2, depth: 0.3 },
    });
  }
  for (const site of [
    AutoMovieArchetypeContact.wear({ frame, radius: 0.05 }),
    AutoMovieArchetypeContact.rest({ frame, radius: 0.05 }),
    AutoMovieArchetypeContact.top({ frame, radius: 0.05 }),
    AutoMovieArchetypeContact.inside({ frame, radius: 0.05 }),
    AutoMovieArchetypeContact.face({ frame, radius: 0.05 }),
  ]) {
    assert.deepEqual(site, {
      frame,
      surface: { type: "round", radius: 0.05 },
      holds: { turnY: { type: "open" } },
    });
  }
  assert.deepEqual(AutoMovieArchetypeContact.tip({ frame }), { frame, surface: { type: "point" } });
  assert.deepEqual(AutoMovieArchetypeContact.mount({ frame }), { frame, surface: { type: "point" } });
  assert.deepEqual(AutoMovieArchetypeContact.way({ frame, width: 0.9, height: 1.2, depth: 0.04 }), {
    frame,
    width: 0.9,
    height: 1.2,
    depth: 0.04,
    surface: { type: "rectangle", width: 0.9, depth: 0.04 },
  });
  const bears = AutoMovieArchetypeContact.bears({ rupture: 5e7, root: [0, 0, 0.2] });
  assert.deepEqual(bears, { rupture: 5e7, root: [0, 0, 0.2] });
  assert.deepEqual(AutoMovieArchetypeContact.edge({
    frame,
    length: 0.1,
    material: "steel",
    holds: { turnY: { type: "open" } },
    bears,
  }), {
    frame,
    width: 0.1,
    surface: { type: "span", length: 0.1 },
    material: "steel",
    holds: { turnY: { type: "open" } },
    bears,
  });
  assert.deepEqual(AutoMovieArchetypeContact.edge({ frame, length: -0.1 }), {
    frame,
    width: -0.1,
    surface: { type: "span", length: -0.1 },
  });
});

test("contact symbolic binding keeps site geometry, holds, dimensions and faults", () => {
  const leaf = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.4, height: 0.4, depth: 0.4 },
      material: "wood",
      weight: { type: "measured", kg: 1 },
    },
    ports: { root: { frame, accepts: "both" } },
    sites: {
      grip: AutoMovieArchetypeContact.grip({ frame: { type: "turns", xyz: [0.1, 0.2, 0.3], turns: [] }, length, radius: 0.015 }),
      mouth: AutoMovieArchetypeContact.mouth({ frame: { type: "turns", xyz: [0, 0.2, 0], turns: [] }, radius: 0.08 }),
      rest: AutoMovieArchetypeContact.rest({ frame: down, width: 0.2, depth: 0.3 }),
      way: AutoMovieArchetypeContact.way({
        frame: { type: "turns", xyz: [0, 0.1, 0], turns: [] },
        width: 0.2,
        height: 0.4,
        depth: 0.02,
      }),
    },
  });
  const compiler = new AutoMovieCompiler();
  try {
    const result = readPartProducts(compiler, AutoMovieArchetypePart.use(leaf, {
      draw: { family: "contact", units: { len: "m" }, fixed: { len: 0.24 } },
    }));
    assert.deepEqual(result.errors, []);
    const find = (id: string) => {
      const site = result.sites?.find((one) => one.id === id);
      assert.ok(site, id);
      return site;
    };
    const grip = find("grip");
    assert.deepEqual(grip.frame.translation, { x: 0.1, y: 0.2, z: 0.3 });
    assert.ok(grip.surface?.type === "line");
    assert.equal(grip.surface.radius, 0.015);
    const gripX = grip.surface.points.map(({ x }) => x);
    assert.ok(Math.abs(gripX[0]! - 0.1 + 0.12) <= 1e-12);
    assert.ok(Math.abs(gripX[1]! - 0.1 - 0.12) <= 1e-12);
    assert.deepEqual(grip.holds, { turnX: { type: "open" } });
    const mouth = find("mouth");
    assert.deepEqual(mouth.frame.translation, { x: 0, y: 0.2, z: 0 });
    assert.deepEqual(mouth.holds, { turnY: { type: "open" } });
    assert.ok(mouth.surface?.type === "patch" || mouth.surface?.type === "line");
    const rest = find("rest");
    assert.deepEqual(rest.frame.translation, { x: 0, y: 0, z: 0 });
    assert.equal(rest.width, 0.2);
    assert.equal(rest.depth, 0.3);
    const way = find("way");
    assert.equal(way.width, 0.2);
    assert.equal(way.height, 0.4);
    assert.equal(way.depth, 0.02);
    assert.ok(way.surface?.type === "patch");

    const bad = AutoMovieArchetypePart.leaf({
      element: {
        shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
        material: "wood",
        weight: { type: "measured", kg: 1 },
      },
      ports: { root: { frame, accepts: "both" } },
      sites: {
        edge: AutoMovieArchetypeContact.edge({ frame, length: -0.1 }),
        mouth: AutoMovieArchetypeContact.mouth({ frame, radius: -0.05 }),
      },
    });
    const fault = readPartProducts(compiler, bad);
    assert.ok(fault.errors.some(({ kind, path }) => kind === "range" && path.includes("edge")),
      JSON.stringify(fault.errors));
    assert.ok(fault.errors.some(({ kind, path }) => kind === "range" && path.includes("mouth")),
      JSON.stringify(fault.errors));
  } finally {
    compiler.close();
  }
});

test("contact sites follow mirrored uses and a rotated parent frame", () => {
  const marker = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
      material: "wood",
      weight: { type: "measured", kg: 1 },
    },
    ports: { root: { frame, accepts: "both" } },
    sites: {
      spot: AutoMovieArchetypeContact.mount({
        frame: { type: "turns", xyz: [0.1, 0, 0], turns: [] },
      }),
    },
  });
  const mirrored = AutoMovieArchetypePart.assemble({
    base: "body",
    uses: { body: AutoMovieArchetypePart.use(marker, { mirror: "x" }) },
    joins: {},
    sites: { spot: AutoMovieArchetypePart.ref("body", "spot") },
  });
  const rotated = AutoMovieArchetypePart.assemble({
    base: "base",
    uses: {
      base: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
        element: {
          shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
          material: "wood",
          weight: { type: "measured", kg: 1 },
        },
        ports: {
          mount: {
            frame: { type: "turns", xyz: [0, 0, 0], turns: [{ axis: "y", degrees: 90 }] },
            accepts: "support",
          },
        },
      })),
      child: AutoMovieArchetypePart.use(marker),
    },
    joins: { mount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("base", "mount"), AutoMovieArchetypePart.ref("child", "root")) },
    sites: { spot: AutoMovieArchetypePart.ref("child", "spot") },
  });
  const compiler = new AutoMovieCompiler();
  try {
    const reflected = readPartProducts(compiler, mirrored);
    assert.deepEqual(reflected.errors, []);
    const mirroredSpot = reflected.sites?.find(({ id }) => id === "spot");
    assert.ok(mirroredSpot);
    assert.ok(Math.abs(mirroredSpot.frame.translation.x + 0.1) <= 1e-12);
    assert.ok(Math.abs(mirroredSpot.frame.translation.z) <= 1e-12);

    const turned = readPartProducts(compiler, rotated);
    assert.deepEqual(turned.errors, []);
    const rotatedSpot = turned.sites?.find(({ id }) => id === "spot");
    assert.ok(rotatedSpot);
    assert.ok(Math.abs(rotatedSpot.frame.translation.x) <= 1e-12);
    assert.ok(Math.abs(Math.abs(rotatedSpot.frame.translation.z) - 0.1) <= 1e-12);
  } finally {
    compiler.close();
  }
});

test("contact bears carries a bending load limit on a solid round bar", () => {
  const rupture = 5e7;
  const radius = 0.01;
  const leaf: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "cylinder", radius, height: 0.2 },
      material: "steel",
      weight: { type: "measured", kg: 1 },
    },
    ports: { base: { frame, accepts: "both" } },
    sites: {
      loaded: {
        ...AutoMovieArchetypeContact.mount({ frame: { type: "turns", xyz: [0, 0.05, 0], turns: [] } }),
        bears: AutoMovieArchetypeContact.bears({ rupture, root: [0, 0, 0] }),
      },
    },
  });
  const compiler = new AutoMovieCompiler();
  try {
    const result = readPartProducts(compiler, leaf);
    assert.deepEqual(result.errors, []);
    const site = result.sites?.find(({ id }) => id === "loaded");
    assert.ok(site);
    const expected = rupture * Math.PI * radius * radius * radius / (4 * 0.05);
    const load = site.load;
    assert.ok(typeof load === "number");
    assert.ok(Math.abs(load - expected) <= 1e-9 * expected, `${load} vs ${expected}`);
  } finally {
    compiler.close();
  }
});

test("contact unit frames remain valid as authored", () => {
  const sill: IAutoMoviePartFrame = { xyz: [0.2, 0.3, 0.4], xyzw: [0, 0, 0, 1] };
  assert.equal(AutoMovieArchetypeContact.of({ frame: sill, shape: { type: "point" } }).frame, sill);
});
