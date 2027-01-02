import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartFrame } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import {
  AutoMovieArchetypeContact,
  AutoMovieArchetypeHeldTool,
  AutoMovieArchetypePart,
  AutoMovieArchetypeRunner,
} from "../index";
import { readPartProducts } from "../internal/test/part-changes/readPartProducts";

test("contact states one grip in two unrelated compositions", () => {
  const frame = { xyz: [-0.1, 0, 0], xyzw: [0, 0, 0, 1] } as const;
  const pin = { xyz: [0, 0.015, 0], xyzw: [0, 0, 0, 1] } as const;
  const edge = { xyz: [0.16, 0, 0], xyzw: [0, 0, 0, 1] } as const;
  const grip = AutoMovieArchetypeContact.of({ frame, shape: { type: "grip", length: 0.2, radius: 0.015 } });
  const bar = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.4, height: 0.03, depth: 0.03 },
      material: "wood", weight: { type: "measured", kg: 1 },
    },
    ports: {
      pin: { frame: pin, accepts: "support" },
      seat: { frame: { ...pin, xyz: [0, -0.015, 0] }, accepts: "base" },
      tip: { frame: edge, accepts: "both" },
    },
    sites: { grip, edge: AutoMovieArchetypeContact.of({ frame: edge, shape: { type: "edge", length: 0.08 } }) },
  });
  const cart = AutoMovieArchetypeRunner.part({
    base: "skid", body: bar,
    gear: { bar: { at: AutoMovieArchetypePart.ref("skid", "pin"), demand: { mount: "seat" }, part: bar } },
    sites: { grip: AutoMovieArchetypePart.ref("bar", "grip") },
  });
  const shears = AutoMovieArchetypeHeldTool.part({
    base: "bar", handle: bar,
    fittings: { blade: {
      at: AutoMovieArchetypePart.ref("bar", "pin"), part: bar, demand: { mount: "seat", sites: { edge: { surface: "line" } } },
      joint: { type: "hinge", range: [0, 45] },
    } },
    grips: { grip: AutoMovieArchetypePart.ref("bar", "grip"), other: AutoMovieArchetypePart.ref("blade", "grip") },
    ends: { left: AutoMovieArchetypePart.ref("bar", "edge"), right: AutoMovieArchetypePart.ref("blade", "edge") },
    ports: { leftTip: AutoMovieArchetypePart.ref("bar", "tip"), rightTip: AutoMovieArchetypePart.ref("blade", "tip") },
  });
  const compiler = new AutoMovieCompiler();
  try {
    for (const thing of [cart, shears]) {
      const { sites, errors } = readPartProducts(compiler, thing);
      assert.deepEqual(errors, []);
      const held = sites?.find(({ id }) => id === "grip");
      assert.ok(held?.surface?.type === "line");
      assert.equal(held.surface.radius, 0.015);
      assert.deepEqual(held.surface.points.map(({ x }) => x), [-0.1, 0.1]);
      assert.equal(held.frame.translation.x, -0.1);
      assert.equal(held.frame.translation.y, thing === cart ? 0.03 : 0);
    }
    for (const blade of [0, 22.5, 45]) {
      const { ports, errors } = readPartProducts(compiler, shears, { blade });
      assert.deepEqual(errors, []);
      assert.deepEqual(ports?.leftTip?.xyz, [0.16, 0, 0]);
      const right = ports?.rightTip?.xyz;
      assert.ok(right);
      const angle = blade * Math.PI / 180;
      assert.ok(Math.abs(right[0] - 0.16 * Math.cos(angle)) < 1e-9);
      assert.ok(Math.abs(right[2] + 0.16 * Math.sin(angle)) < 1e-9);
    }
  } finally {
    compiler.close();
  }
});

test("contact places each contact from a frame and preserves the free turn of a grip or rim", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const frame = { xyz: [0, 0.1, 0], xyzw: [0, 0, 0, 1] } as const;
    const mount = { frame: { ...frame, xyz: [0, 0, 0] }, accepts: "both" } as const;
    const body = AutoMovieArchetypePart.leaf({
      element: {
        shape: { type: "box", width: 0.5, height: 0.2, depth: 0.5 },
        material: "wood", weight: { type: "measured", kg: 1 },
      },
      ports: { root: mount },
    });
    for (const length of [0.25, { operator: "*", left: 2, right: 0.125 }] as const) {
      const contact = (shape: AutoMovieArchetypeContact.IInput["shape"]) => AutoMovieArchetypeContact.of({ frame, shape });
      const sites = {
        grip: contact({ type: "grip", length, radius: 0.02 }),
        edge: contact({ type: "edge", length }),
        ledge: contact({ type: "ledge", length, thickness: 0.06 }),
        face: contact({ type: "round", radius: length }),
        rim: contact({ type: "round", radius: length, thickness: 0.04 }),
        pad: contact({ type: "pad", width: 0.4, depth: length }),
        seat: contact({ type: "seat", width: 0.4, depth: length }),
      };
      assert.deepEqual(sites.ledge.surface, {
        type: "span", length, radius: { operator: "*", left: 0.5, right: 0.06 },
      });
      assert.deepEqual(sites.seat.surface, {
        type: "rectangle", width: 0.4, depth: length,
        frame: {
          position: { x: 0, y: 0, z: { operator: "*", left: -0.5, right: length } },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      });
      const contacts = AutoMovieArchetypePart.frame({ root: mount }, sites);
      assert.deepEqual(contacts, { type: "frame", ports: { root: mount }, sites });
      const assembly = AutoMovieArchetypePart.assemble({
        base: "body",
        uses: { body: AutoMovieArchetypePart.use(body), contacts: AutoMovieArchetypePart.use(contacts) },
        joins: { fixed: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "root"), AutoMovieArchetypePart.ref("contacts", "root")) },
        sites: Object.fromEntries(Object.keys(sites).map((id) => [id, AutoMovieArchetypePart.ref("contacts", id)])),
      });
      const result = readPartProducts(compiler, assembly);
      assert.deepEqual(result.errors, []);
      const place = (id: string) => {
        const site = result.sites?.find((one) => one.id === id);
        assert.ok(site, id);
        assert.deepEqual(site.frame.translation, { x: 0, y: 0.1, z: 0 });
        return site;
      };
      for (const id of ["grip", "edge", "ledge"]) {
        const { surface, holds } = place(id);
        assert.ok(surface?.type === "line");
        assert.deepEqual(surface.points.map(({ x }) => x), [-0.125, 0.125]);
        assert.equal(surface.radius, id === "grip" ? 0.02 : id === "ledge" ? 0.03 : 0);
        assert.deepEqual(holds, id === "grip" ? { turnX: { type: "open" } } : undefined);
      }
      for (const id of ["face", "rim"]) {
        const { surface, holds } = place(id);
        assert.deepEqual(holds, { turnY: { type: "open" } });
        assert.ok(surface?.type === "patch" || surface?.type === "line");
        assert.equal(surface.type, id === "face" ? "patch" : "line");
        const points = surface.type === "patch" ? surface.outline : surface.points;
        assert.equal(points.length, 24);
        for (const point of points) assert.ok(Math.abs(Math.hypot(point.x, point.z) - 0.25) < 1e-9);
        if (surface.type === "line") assert.equal(surface.radius, 0.02);
      }
      for (const id of ["pad", "seat"]) {
        const { surface } = place(id);
        assert.ok(surface?.type === "patch");
        const z = surface.outline.map((p) => p.z + (surface.frame?.position.z ?? 0));
        assert.equal(Math.min(...z), id === "seat" ? -0.25 : -0.125);
        assert.equal(Math.max(...z), id === "seat" ? 0 : 0.125);
        assert.deepEqual(surface.outline.map((p) => p.x).sort((a, b) => a - b), [-0.2, -0.2, 0.2, 0.2]);
      }
    }
    const invalid = AutoMovieArchetypePart.leaf({
      ...body, sites: { edge: AutoMovieArchetypeContact.of({ frame, shape: { type: "edge", length: -0.1 } }) },
    });
    const error = readPartProducts(compiler, invalid).errors;
    assert.ok(error.some(({ path }) => path.includes("edge")), JSON.stringify(error));
  } finally {
    compiler.close();
  }
});

test("contact handle and grip differ only in the turn about +X", () => {
  const frame = { xyz: [0.1, 0.2, 0.3], xyzw: [0, 0, 0, 1] } as const;
  const grip = AutoMovieArchetypeContact.of({ frame, shape: { type: "grip", length: 0.2, radius: 0.015 } });
  const handle = AutoMovieArchetypeContact.of({ frame, shape: { type: "handle", length: 0.2, radius: 0.015 } });
  const { holds: gripHolds, ...gripBody } = grip;
  const { holds: handleHolds, ...handleBody } = handle;
  assert.deepEqual(gripBody, handleBody);
  assert.deepEqual(gripHolds, { turnX: { type: "open" } });
  assert.equal(handleHolds, undefined);

  const compiler = new AutoMovieCompiler();
  try {
    const bar = AutoMovieArchetypePart.leaf({
      element: {
        shape: { type: "box", width: 0.3, height: 0.03, depth: 0.03 },
        material: "wood",
        weight: { type: "measured", kg: 1 },
      },
      ports: {
        root: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
      },
      sites: { grip, handle },
    });
    const result = readPartProducts(compiler, bar);
    assert.deepEqual(result.errors, []);
    const site = (id: string) => {
      const found = result.sites?.find((one) => one.id === id);
      assert.ok(found, id);
      return found;
    };
    const gripSite = site("grip");
    const handleSite = site("handle");
    assert.deepEqual(gripSite.surface, handleSite.surface);
    assert.deepEqual(gripSite.frame.translation, { x: 0.1, y: 0.2, z: 0.3 });
    assert.deepEqual(handleSite.frame.translation, { x: 0.1, y: 0.2, z: 0.3 });
    assert.ok(gripSite.surface?.type === "line");
    assert.equal(gripSite.surface.radius, 0.015);
    assert.deepEqual(gripSite.surface.points.map(({ x }) => x), [-0.1, 0.1]);
    assert.deepEqual(gripSite.holds, { turnX: { type: "open" } });
    assert.equal(handleSite.holds, undefined);
  } finally {
    compiler.close();
  }
});

test("contact opening spans the sill and keeps its depth, width and height", () => {
  const sill: IAutoMoviePartFrame = { xyz: [0.2, 0.3, 0.4], xyzw: [0, 0, 0, 1] };
  const plain = AutoMovieArchetypeContact.of({ frame: sill, shape: { type: "opening", width: 0.9, height: 2 } });
  const deep = AutoMovieArchetypeContact.of({
    frame: sill,
    shape: { type: "opening", width: 0.9, height: 2, depth: 0.2 },
  });
  assert.deepEqual(plain, {
    frame: sill,
    width: 0.9,
    height: 2,
    surface: { type: "span", length: 0.9 },
  });
  assert.deepEqual(deep, {
    frame: sill,
    width: 0.9,
    height: 2,
    depth: 0.2,
    surface: { type: "rectangle", width: 0.9, depth: 0.2 },
  });

  const compiler = new AutoMovieCompiler();
  try {
    const leaf = (frame: typeof sill) => AutoMovieArchetypePart.leaf({
      element: {
        shape: { type: "box", width: 1, height: 1, depth: 1 },
        material: "wood",
        weight: { type: "measured", kg: 1 },
      },
      ports: {
        root: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
      },
      sites: {
        plain: AutoMovieArchetypeContact.of({ frame, shape: { type: "opening", width: 0.9, height: 2 } }),
        deep: AutoMovieArchetypeContact.of({
          frame,
          shape: { type: "opening", width: 0.9, height: 2, depth: 0.2 },
        }),
      },
    });
    const place = (frame: typeof sill) => {
      const result = readPartProducts(compiler, leaf(frame));
      assert.deepEqual(result.errors, []);
      const read = (id: string) => {
        const found = result.sites?.find((one) => one.id === id);
        assert.ok(found, id);
        return found;
      };
      return { plain: read("plain"), deep: read("deep") };
    };
    const rest = place(sill);
    const moved = place({ ...sill, xyz: [0.2, 0.4, 0.4] });
    for (const { plain: span, deep: slab } of [rest, moved]) {
      assert.equal(span.width, 0.9);
      assert.equal(span.height, 2);
      assert.equal(span.depth, undefined);
      assert.equal(span.holds, undefined);
      assert.ok(span.surface?.type === "line");
      assert.deepEqual(span.surface.points.map(({ x, y, z }) => [x, y, z]), [
        [-0.45, 0, 0],
        [0.45, 0, 0],
      ]);
      assert.equal(span.surface.radius, 0);
      assert.equal(slab.width, 0.9);
      assert.equal(slab.height, 2);
      assert.equal(slab.depth, 0.2);
      assert.equal(slab.holds, undefined);
      assert.ok(slab.surface?.type === "patch");
      const xs = slab.surface.outline.map(({ x }) => x).sort((left, right) => left - right);
      const zs = slab.surface.outline.map(({ z }) => z).sort((left, right) => left - right);
      assert.deepEqual(xs, [-0.45, -0.45, 0.45, 0.45]);
      assert.deepEqual(zs, [-0.1, -0.1, 0.1, 0.1]);
    }
    assert.deepEqual(rest.plain.frame.translation, { x: 0.2, y: 0.3, z: 0.4 });
    assert.deepEqual(moved.plain.frame.translation, { x: 0.2, y: 0.4, z: 0.4 });
    assert.deepEqual(rest.deep.frame.translation, rest.plain.frame.translation);
    assert.deepEqual(moved.deep.frame.translation, moved.plain.frame.translation);
    assert.deepEqual(moved.plain.surface, rest.plain.surface);
    assert.deepEqual(moved.deep.surface, rest.deep.surface);
  } finally {
    compiler.close();
  }
});

test("contact point stays at its frame with +Y out and no size", () => {
  const frame = { xyz: [0.3, -0.2, 0.5], xyzw: [0, 0, 0, 1] } as const;
  const point = AutoMovieArchetypeContact.of({ frame, shape: { type: "point" } });
  assert.deepEqual(point, { frame, surface: { type: "point" } });

  const compiler = new AutoMovieCompiler();
  try {
    const leaf = AutoMovieArchetypePart.leaf({
      element: {
        shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
        material: "wood",
        weight: { type: "measured", kg: 1 },
      },
      ports: {
        root: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
      },
      sites: { point },
    });
    const result = readPartProducts(compiler, leaf);
    assert.deepEqual(result.errors, []);
    const site = result.sites?.find((one) => one.id === "point");
    assert.ok(site, "point");
    assert.deepEqual(site.frame.translation, { x: 0.3, y: -0.2, z: 0.5 });
    assert.deepEqual(site.surface, { type: "point" });
    assert.equal(site.width, undefined);
    assert.equal(site.depth, undefined);
    assert.equal(site.height, undefined);
    assert.equal(site.holds, undefined);
  } finally {
    compiler.close();
  }
});

test("contact reports two independent faults in order and keeps a connected sound sibling", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const frame = { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } as const;
    const good = AutoMovieArchetypePart.leaf({
      element: {
        shape: { type: "box", width: 0.2, height: 0.1, depth: 0.1 },
        material: "wood",
        weight: { type: "measured", kg: 1 },
      },
      ports: {
        mount: { frame: { xyz: [0, 0.05, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
      },
      sites: {
        held: AutoMovieArchetypeContact.of({ frame, shape: { type: "handle", length: 0.2, radius: 0.015 } }),
      },
    });
    const bad = AutoMovieArchetypePart.leaf({
      element: {
        shape: { type: "box", width: 0.2, height: 0.1, depth: 0.1 },
        material: "wood",
        weight: { type: "measured", kg: -1 },
      },
      ports: {
        mount: { frame: { xyz: [0, -0.05, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
      },
      sites: {
        edge: AutoMovieArchetypeContact.of({ frame, shape: { type: "edge", length: -0.1 } }),
      },
    });
    const result = readPartProducts(
      compiler,
      AutoMovieArchetypePart.assemble({
        base: "good",
        uses: { good: AutoMovieArchetypePart.use(good), bad: AutoMovieArchetypePart.use(bad) },
        joins: { connected: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("good", "mount"), AutoMovieArchetypePart.ref("bad", "mount")) },
      }),
    );
    assert.deepEqual(
      result.errors.map(({ kind, path, value }) => ({ kind, path, value })),
      [
        { kind: "range", path: "$.root.uses.bad.element.weight.kg", value: -1 },
        { kind: "range", path: "$.root.uses.bad.sites.edge.surface", value: null },
      ],
    );
    assert.deepEqual(result.errors.filter(({ kind }) => kind === "reference"), []);
    assert.deepEqual(result.errors.filter(({ path }) => path.startsWith("$.root.uses.good")), []);
    assert.ok(result.weight !== null && Math.abs(result.weight.mass - 1) <= 1e-9);
  } finally {
    compiler.close();
  }
});
