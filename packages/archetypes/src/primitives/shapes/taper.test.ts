import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMoviePartLeaf } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypePart } from "../assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeTaper } from "./AutoMovieArchetypeTaper";
import { AutoMovieArchetypeTurned } from "./AutoMovieArchetypeTurned";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import type { IPartProducts } from "../../internal/test/part-changes/IPartProducts";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";

type ProductSite = NonNullable<IPartProducts["sites"]>[number];

const compiler = new AutoMovieCompiler();

afterAll((): void => {
  compiler.close();
});

const MATTER = { material: "wood", weight: { type: "density", kgPerM3: 1 } } as const;

function findSite(product: IPartProducts, id: string): ProductSite {
  const site = product.sites?.find((one) => one.id === id);
  assert.ok(site, id);
  return site;
}

function siteDirection(
  site: ProductSite,
  axis: { readonly x: number; readonly y: number; readonly z: number },
): [number, number, number] {
  const vector = AutoMovieGeometryQuaternion.rotateVector(site.frame.rotation, axis);
  return [vector.x, vector.y, vector.z];
}

function portDirection(product: IPartProducts, id: string): [number, number, number] {
  const frame = product.ports?.[id];
  assert.ok(frame, id);
  const [x, y, z, w] = frame.xyzw;
  const vector = AutoMovieGeometryQuaternion.rotateVector({ x, y, z, w }, { x: 0, y: 1, z: 0 });
  return [vector.x, vector.y, vector.z];
}

function volumeOf(part: IAutoMoviePartLeaf, label: string): IPartProducts {
  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, [], label);
  assert.ok(product.weight !== null, `${label} has no mass`);
  return product;
}

test("taper square volumes without and with cut corners", (): void => {
  const plain = volumeOf(
    AutoMovieArchetypeTaper.square({
      matter: MATTER,
      stations: [
        { y: 0, width: 0.1, depth: 0.1 },
        { y: 0.3, width: 0.05, depth: 0.05 },
      ],
    }),
    "taper square plain",
  );
  assertNear(plain.weight!.mass, 0.00175, "taper square frustum volume");
  assert.ok(Math.abs(plain.weight!.mass - 0.001875) > 1e-6, "not mean-area volume");

  const cut = volumeOf(
    AutoMovieArchetypeTaper.square({
      matter: MATTER,
      stations: [
        { y: 0, width: 0.1, depth: 0.1, cut: 0.01 },
        { y: 0.3, width: 0.05, depth: 0.05, cut: 0.01 },
      ],
    }),
    "taper square cut",
  );
  assertNear(cut.weight!.mass, 0.00169, "taper square cut volume");
});

test("taper square middle moves sections and top port", (): void => {
  const product = volumeOf(
    AutoMovieArchetypeTaper.square({
      matter: MATTER,
      stations: [
        { y: 0, width: 0.1, depth: 0.1 },
        { y: 0.3, width: 0.1, depth: 0.1, middle: [0.05, 0] },
      ],
    }),
    "taper square middle",
  );
  assertNear(product.weight!.mass, 0.003, "sheared taper volume");
  assertTriple(product.ports!.top!.xyz, [0.05, 0.3, 0], "top at shifted middle");
  assertTriple(product.ports!.bottom!.xyz, [0, 0, 0], "bottom at axis");
});

test("taper oval volume and non-turning handle", (): void => {
  const exact: number = Math.PI * 0.05 * 0.03 * 0.3;
  const product = readPartProducts(
    compiler,
    AutoMovieArchetypeTaper.oval({
      matter: MATTER,
      stations: [
        { y: 0, width: 0.1, depth: 0.06 },
        { y: 0.3, width: 0.1, depth: 0.06 },
      ],
      handles: { hold: { at: 0.15, length: 0.1, radius: 0.02, palm: [0, 0, 1] } },
    }),
  );
  assert.deepEqual(product.errors, []);
  assert.ok(product.weight !== null);
  assert.ok(
    product.weight.mass >= 0.9798 * exact && product.weight.mass <= exact + 1e-12,
    `taper oval volume ${product.weight.mass} outside [${0.9798 * exact}, ${exact}]`,
  );
  const hold = findSite(product, "hold");
  assertTriple(
    [hold.frame.translation.x, hold.frame.translation.y, hold.frame.translation.z],
    [0, 0.15, 0],
    "oval handle middle",
  );
  assert.ok(hold.surface?.type === "line", "handle is a line contact");
  assertNear(hold.surface.radius, 0.02, "handle radius");
  assert.equal(hold.holds, undefined, "handle does not turn");
  assertTriple(siteDirection(hold, { x: 0, y: 1, z: 0 }), [0, 0, 1], "handle palm");
  assertTriple(siteDirection(hold, { x: 1, y: 0, z: 0 }), [0, 1, 0], "handle along its length");
});

test("taper square handles carry middle and palm", (): void => {
  const product = volumeOf(
    AutoMovieArchetypeTaper.square({
      matter: MATTER,
      stations: [
        { y: 0, width: 0.1, depth: 0.1 },
        { y: 0.3, width: 0.1, depth: 0.1 },
      ],
      handles: {
        hold: {
          at: 0.15,
          length: 0.1,
          radius: 0.02,
          palm: [0, 0, -1],
          middle: [0.02, 0.03],
        },
      },
    }),
    "taper square handle",
  );
  const hold = findSite(product, "hold");
  assertTriple(
    [hold.frame.translation.x, hold.frame.translation.y, hold.frame.translation.z],
    [0.02, 0.15, 0.03],
    "handled middle",
  );
  assertTriple(siteDirection(hold, { x: 0, y: 1, z: 0 }), [0, 0, -1], "square handle palm");
  assertTriple(siteDirection(hold, { x: 1, y: 0, z: 0 }), [0, 1, 0], "square handle along");
});

test("taper mounts at top and exposes bottom port", (): void => {
  const product = volumeOf(
    AutoMovieArchetypeTaper.oval({
      matter: MATTER,
      by: "top",
      stations: [
        { y: 0, width: 0.1, depth: 0.06 },
        { y: 0.3, width: 0.05, depth: 0.03 },
      ],
    }),
    "taper oval top mount",
  );
  assertTriple(product.ports!.base!.xyz, [0, 0.3, 0], "top mount at top");
  assertTriple(portDirection(product, "base"), [0, -1, 0], "top mount faces in");
  assertTriple(product.ports!.bottom!.xyz, [0, 0, 0], "bottom at foot");
  assertTriple(portDirection(product, "bottom"), [0, -1, 0], "bottom faces down");
  assertTriple(product.ports!.top!.xyz, [0, 0.3, 0], "top at rim");
  assertTriple(portDirection(product, "top"), [0, 1, 0], "top faces up");

  const square = volumeOf(
    AutoMovieArchetypeTaper.square({
      matter: MATTER,
      by: "top",
      stations: [
        { y: 0, width: 0.1, depth: 0.1 },
        { y: 0.3, width: 0.05, depth: 0.05 },
      ],
    }),
    "taper square top mount",
  );
  assertTriple(square.ports!.base!.xyz, [0, 0.3, 0], "square top mount at top");
  assertTriple(portDirection(square, "base"), [0, -1, 0], "square top mount faces in");
});

test("taper oval composes with a turned vessel stopper", (): void => {
  const vessel = AutoMovieArchetypeTurned.vessel({
    matter: MATTER,
    stations: [
      { y: 0, radius: 0.04 },
      { y: 0.1, radius: 0.04 },
    ],
    wall: 0.003,
    floor: 0.005,
  });
  const stopper = AutoMovieArchetypeTaper.oval({
    matter: MATTER,
    stations: [
      { y: 0, width: 0.08, depth: 0.08 },
      { y: 0.03, width: 0.06, depth: 0.06 },
    ],
  });
  const assembly = AutoMovieArchetypePart.assemble({
    base: "vessel",
    uses: { vessel: AutoMovieArchetypePart.use(vessel), stopper: AutoMovieArchetypePart.use(stopper) },
    joins: {
      stop: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("vessel", "rim"), AutoMovieArchetypePart.ref("stopper", "base")),
    },
    ports: { base: AutoMovieArchetypePart.ref("vessel", "base") },
    sites: { mouth: AutoMovieArchetypePart.ref("vessel", "mouth") },
  });
  const product = readPartProducts(compiler, assembly);
  assert.deepEqual(product.errors, []);
  assert.ok(product.weight !== null && product.weight.mass > 0);
});

test("taper oval passes off-axis middles to stations, ports and handles", (): void => {
  const product = volumeOf(
    AutoMovieArchetypeTaper.oval({
      matter: MATTER,
      stations: [
        { y: 0, width: 0.1, depth: 0.06 },
        { y: 0.3, width: 0.1, depth: 0.06, middle: [0.05, 0] },
      ],
      handles: {
        hold: {
          at: 0.15,
          length: 0.1,
          radius: 0.02,
          palm: [0, 0, 1],
          middle: [0.05, 0],
        },
      },
    }),
    "taper oval middle",
  );
  const plain = volumeOf(
    AutoMovieArchetypeTaper.oval({
      matter: MATTER,
      stations: [
        { y: 0, width: 0.1, depth: 0.06 },
        { y: 0.3, width: 0.1, depth: 0.06 },
      ],
    }),
    "taper oval plain",
  );
  assertNear(product.weight!.mass, plain.weight!.mass, "middle keeps oval volume");
  assertTriple(product.ports!.bottom!.xyz, [0, 0, 0], "oval bottom stays on axis");
  assertTriple(product.ports!.top!.xyz, [0.05, 0.3, 0], "oval top follows its middle");
  const hold = findSite(product, "hold");
  assertTriple(
    [hold.frame.translation.x, hold.frame.translation.y, hold.frame.translation.z],
    [0.05, 0.15, 0],
    "oval handle middle follows its station",
  );
});

test("taper convex hull declares corners, bounds-aligned ports and handles", (): void => {
  const product = volumeOf(
    AutoMovieArchetypeTaper.convex({
      matter: MATTER,
      points: [
        [0.1, 0, 0.1],
        [-0.1, 0, 0.1],
        [-0.1, 0, -0.1],
        [0.1, 0, -0.1],
        [0, 0.1, 0],
      ],
      handles: {
        hold: {
          at: 0.04,
          length: 0.05,
          radius: 0.01,
          palm: [0, 0, 1],
          middle: [0, 0],
        },
      },
    }),
    "taper convex",
  );
  assertNear(product.weight!.mass, 0.0013333333333333333, "convex pyramid volume");
  assert.ok(product.bounds !== null);
  assertNear(product.bounds.size.x, 0.2, "convex width");
  assertNear(product.bounds.size.y, 0.1, "convex height");
  assertNear(product.bounds.size.z, 0.2, "convex depth");
  assertTriple(product.ports!.bottom!.xyz, [0, 0, 0], "convex bottom center");
  assertTriple(product.ports!.top!.xyz, [0, 0.1, 0], "convex top center");
  assertTriple(portDirection(product, "bottom"), [0, -1, 0], "convex bottom faces down");
  assertTriple(portDirection(product, "top"), [0, 1, 0], "convex top faces up");
  const hold = findSite(product, "hold");
  assertTriple(
    [hold.frame.translation.x, hold.frame.translation.y, hold.frame.translation.z],
    [0, 0.04, 0],
    "convex handle middle",
  );
  const top = readPartProducts(
    compiler,
    AutoMovieArchetypeTaper.convex({
      matter: MATTER,
      by: "top",
      points: [
        [0.1, 0, 0.1],
        [-0.1, 0, 0.1],
        [-0.1, 0, -0.1],
        [0.1, 0, -0.1],
        [0, 0.1, 0],
      ],
    }),
  );
  assert.deepEqual(top.errors, []);
  assertTriple(top.ports!.base!.xyz, [0, 0.1, 0], "convex top mount place");
  assertTriple(portDirection(top, "base"), [0, -1, 0], "convex top mount faces into the body");
});

test("taper binds symbolic sizes and follows rotated and mirrored uses", (): void => {
  const literal = volumeOf(
    AutoMovieArchetypeTaper.square({
      matter: MATTER,
      stations: [
        { y: 0, width: 0.1, depth: 0.1 },
        { y: 0.3, width: 0.05, depth: 0.05 },
      ],
    }),
    "taper symbolic literal",
  );
  const symbolic = readPartProducts(
    compiler,
    AutoMovieArchetypePart.use(
      AutoMovieArchetypeTaper.square({
        matter: MATTER,
        stations: [
          { y: 0, width: { dimension: "width" }, depth: { dimension: "width" } },
          { y: 0.3, width: 0.05, depth: 0.05 },
        ],
      }),
      {
        draw: {
          family: "taper-symbolic",
          units: { width: "m" },
          fixed: { width: 0.1 },
        },
      },
    ),
  );
  assert.deepEqual(symbolic.errors, []);
  assert.ok(symbolic.weight !== null && literal.weight !== null);
  assertNear(symbolic.weight.mass, literal.weight.mass, "symbolic taper volume");

  const oval = AutoMovieArchetypeTaper.oval({
    matter: MATTER,
    stations: [
      { y: 0, width: 0.1, depth: 0.06 },
      { y: 0.3, width: 0.1, depth: 0.06, middle: [0.05, 0] },
    ],
  });
  const returned = readPartProducts(
    compiler,
    AutoMovieArchetypePart.assemble({
      base: "rig",
      uses: {
        rig: AutoMovieArchetypePart.use(
          AutoMovieArchetypePart.frame({
            mount: {
              frame: { type: "turns", xyz: [0, 0, 0], turns: [{ axis: "y", degrees: 90 }] },
              accepts: "both",
            },
          }),
        ),
        oval: AutoMovieArchetypePart.use(oval),
      },
      joins: { mount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "mount"), AutoMovieArchetypePart.ref("oval", "base")) },
      ports: { top: AutoMovieArchetypePart.ref("oval", "top") },
    }),
  );
  assert.deepEqual(returned.errors, []);
  assertTriple(returned.ports!.top!.xyz, [0, 0.3, -0.05], "rotated oval middle follows parent");

  const mirrored = readPartProducts(
    compiler,
    AutoMovieArchetypePart.assemble({
      base: "rig",
      uses: {
        rig: AutoMovieArchetypePart.use(
          AutoMovieArchetypePart.frame({
            mount: {
              frame: { type: "turns", xyz: [0, 0, 0], turns: [] },
              accepts: "both",
            },
          }),
        ),
        oval: AutoMovieArchetypePart.use(oval, { mirror: "x" }),
      },
      joins: { mount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "mount"), AutoMovieArchetypePart.ref("oval", "base")) },
      ports: { top: AutoMovieArchetypePart.ref("oval", "top") },
    }),
  );
  assert.deepEqual(mirrored.errors, []);
  assertTriple(mirrored.ports!.top!.xyz, [-0.05, 0.3, 0], "mirrored oval middle crosses X");
});

test("taper oval reports its source station out of order and keeps a valid square sibling", (): void => {
  const bad = AutoMovieArchetypeTaper.oval({
    matter: MATTER,
    stations: [
      { y: 0.2, width: 0.1, depth: 0.06 },
      { y: 0.1, width: 0.08, depth: 0.05 },
    ],
  });
  const good = AutoMovieArchetypeTaper.square({
    matter: { material: "wood", weight: { type: "measured", kg: 1 } },
    stations: [
      { y: 0, width: 0.1, depth: 0.1 },
      { y: 0.3, width: 0.05, depth: 0.05 },
    ],
  });
  const result = readPartProducts(compiler, AutoMovieArchetypePart.assemble({
    base: "good",
    uses: { good: AutoMovieArchetypePart.use(good), bad: AutoMovieArchetypePart.use(bad) },
    joins: { mount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("good", "top"), AutoMovieArchetypePart.ref("bad", "base")) },
  }));
  const faults = result.errors
    .filter(({ kind, path }) =>
      kind === "range" && /^\$\.root\.uses\.bad\.(?:stations\[\d+\]\.y|floor)$/.test(path))
    .map(({ path, value }) => [path, value]);
  assert.deepEqual(faults, [["$.root.uses.bad.stations[1].y", 0.1]]);
  assert.deepEqual(result.errors.filter(({ kind }) => kind === "reference"), []);
  assert.deepEqual(result.errors.filter(({ path }) => path.startsWith("$.root.uses.good")), []);
  assert.ok(
    Object.entries(result.masses ?? {}).some(([id, mass]) =>
      id.includes("good") && Math.abs(mass - 1) <= 1e-9),
    "valid square sibling is compiled",
  );
});

test("taper square reports its source station out of order and keeps a valid oval sibling", (): void => {
  const bad = AutoMovieArchetypeTaper.square({
    matter: MATTER,
    stations: [
      { y: 0.2, width: 0.1, depth: 0.1 },
      { y: 0.1, width: 0.08, depth: 0.08 },
    ],
  });
  const good = AutoMovieArchetypeTaper.oval({
    matter: { material: "wood", weight: { type: "measured", kg: 1 } },
    stations: [
      { y: 0, width: 0.1, depth: 0.06 },
      { y: 0.3, width: 0.05, depth: 0.03 },
    ],
  });
  const result = readPartProducts(compiler, AutoMovieArchetypePart.assemble({
    base: "good",
    uses: { good: AutoMovieArchetypePart.use(good), bad: AutoMovieArchetypePart.use(bad) },
    joins: { mount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("good", "top"), AutoMovieArchetypePart.ref("bad", "base")) },
  }));
  const faults = result.errors
    .filter(({ kind, path }) =>
      kind === "range" && /^\$\.root\.uses\.bad\.(?:stations\[\d+\]\.y|floor)$/.test(path))
    .map(({ path, value }) => [path, value]);
  assert.deepEqual(faults, [["$.root.uses.bad.stations[1].y", 0.1]]);
  assert.deepEqual(result.errors.filter(({ kind }) => kind === "reference"), []);
  assert.deepEqual(result.errors.filter(({ path }) => path.startsWith("$.root.uses.good")), []);
  assert.ok(
    Object.entries(result.masses ?? {}).some(([id, mass]) =>
      id.includes("good") && Math.abs(mass - 1) <= 1e-9),
    "valid oval sibling is compiled",
  );
});
