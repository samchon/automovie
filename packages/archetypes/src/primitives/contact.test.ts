import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import {
  AutoMovieArchetypeContact as Contact,
  AutoMovieArchetypeHeldTool as Tool,
  AutoMovieArchetypePart as A,
  AutoMovieArchetypeRunner as Runner,
} from "../index";
import { readPartProducts } from "../internal/test/part-changes/readPartProducts";

test("states one grip in two unrelated compositions", () => {
  const frame = { xyz: [-0.1, 0, 0], xyzw: [0, 0, 0, 1] } as const;
  const pin = { xyz: [0, 0.015, 0], xyzw: [0, 0, 0, 1] } as const;
  const edge = { xyz: [0.16, 0, 0], xyzw: [0, 0, 0, 1] } as const;
  const grip = Contact.of({ frame, shape: { type: "grip", length: 0.2, radius: 0.015 } });
  const bar = A.leaf({
    element: {
      shape: { type: "box", width: 0.4, height: 0.03, depth: 0.03 },
      material: "wood", weight: { type: "measured", kg: 1 },
    },
    ports: {
      pin: { frame: pin, accepts: "support" },
      seat: { frame: { ...pin, xyz: [0, -0.015, 0] }, accepts: "base" },
      tip: { frame: edge, accepts: "both" },
    },
    sites: { grip, edge: Contact.of({ frame: edge, shape: { type: "edge", length: 0.08 } }) },
  });
  const cart = Runner.part({
    base: "skid", body: bar,
    gear: { bar: { at: A.ref("skid", "pin"), demand: { mount: "seat" }, part: bar } },
    sites: { grip: A.ref("bar", "grip") },
  });
  const shears = Tool.part({
    base: "bar", handle: bar,
    fittings: { blade: {
      at: A.ref("bar", "pin"), part: bar, demand: { mount: "seat", sites: { edge: { surface: "line" } } },
      joint: { type: "hinge", range: [0, 45] },
    } },
    grips: { grip: A.ref("bar", "grip"), other: A.ref("blade", "grip") },
    ends: { left: A.ref("bar", "edge"), right: A.ref("blade", "edge") },
    ports: { leftTip: A.ref("bar", "tip"), rightTip: A.ref("blade", "tip") },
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

test("places each contact from a frame and preserves the free turn of a grip or rim", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const frame = { xyz: [0, 0.1, 0], xyzw: [0, 0, 0, 1] } as const;
    const mount = { frame: { ...frame, xyz: [0, 0, 0] }, accepts: "both" } as const;
    const body = A.leaf({
      element: {
        shape: { type: "box", width: 0.5, height: 0.2, depth: 0.5 },
        material: "wood", weight: { type: "measured", kg: 1 },
      },
      ports: { root: mount },
    });
    for (const length of [0.25, { operator: "*", left: 2, right: 0.125 }] as const) {
      const contact = (shape: Contact.IInput["shape"]) => Contact.of({ frame, shape });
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
      const contacts = A.frame({ root: mount }, sites);
      assert.deepEqual(contacts, { type: "frame", ports: { root: mount }, sites });
      const assembly = A.assemble({
        base: "body",
        uses: { body: A.use(body), contacts: A.use(contacts) },
        joins: { fixed: A.fixed(A.ref("body", "root"), A.ref("contacts", "root")) },
        sites: Object.fromEntries(Object.keys(sites).map((id) => [id, A.ref("contacts", id)])),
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
    const invalid = A.leaf({
      ...body, sites: { edge: Contact.of({ frame, shape: { type: "edge", length: -0.1 } }) },
    });
    const error = readPartProducts(compiler, invalid).errors;
    assert.ok(error.some(({ path }) => path.includes("edge")), JSON.stringify(error));
  } finally {
    compiler.close();
  }
});
