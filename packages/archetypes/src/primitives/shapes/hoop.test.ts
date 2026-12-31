import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypePart } from "../assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBar } from "./AutoMovieArchetypeBar";
import { AutoMovieArchetypeHoop } from "./AutoMovieArchetypeHoop";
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

function siteVector(
  site: ProductSite,
  axis: { readonly x: number; readonly y: number; readonly z: number },
): IAutoMovieVector3 {
  return AutoMovieGeometryQuaternion.rotateVector(site.frame.rotation, axis);
}

function portDirection(product: IPartProducts, id: string): [number, number, number] {
  const frame = product.ports?.[id];
  assert.ok(frame, id);
  const [x, y, z, w] = frame.xyzw;
  const vector = AutoMovieGeometryQuaternion.rotateVector({ x, y, z, w }, { x: 0, y: 1, z: 0 });
  return [vector.x, vector.y, vector.z];
}

function baseVector(product: IPartProducts, leaf: IAutoMovieVector3): [number, number, number] {
  const frame = product.ports?.base;
  assert.ok(frame, "base port");
  const [x, y, z, w] = frame.xyzw;
  const vector = AutoMovieGeometryQuaternion.rotateVector(
    AutoMovieGeometryQuaternion.inverse({ x, y, z, w }),
    leaf,
  );
  return [vector.x, vector.y, vector.z];
}

function xyzOf(frame: { readonly xyz: readonly [number, number, number] }): IAutoMovieVector3 {
  return { x: frame.xyz[0], y: frame.xyz[1], z: frame.xyz[2] };
}

test("hoop whole spans its radii, has a thick rim and a grip following the ring", (): void => {
  const product = readPartProducts(
    compiler,
    AutoMovieArchetypeHoop.whole({
      matter: MATTER,
      radius: 0.1,
      tube: 0.01,
      grips: { hold: { at: 90, length: 0.06 } },
    }),
  );
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds, "hoop whole has extents");
  assertTriple(
    [product.bounds.size.x, product.bounds.size.z, product.bounds.size.y],
    [0.22, 0.02, 0.22],
    "hoop whole spans in base axes",
    1e-3,
  );
  assertTriple(portDirection(product, "base"), [0, 0, -1], "hoop base looks along leaf -Z");

  const rim = findSite(product, "rim");
  const rimSurface = rim.surface;
  assert.ok(rimSurface?.type === "line", "hoop rim is a round line contact");
  assert.equal(rimSurface.closed, true);
  assertNear(rimSurface.radius, 0.01, "hoop rim tube radius");
  assertNear(rimSurface.radius * 2, 0.02, "hoop rim thickness");
  for (const point of rimSurface.points)
    assert.ok(
      Math.abs(Math.hypot(point.x, point.z) - 0.1) <= 1e-6,
      `rim point radius ${Math.hypot(point.x, point.z)}`,
    );

  const grip = findSite(product, "hold");
  assertTriple(
    baseVector(product, {
      x: grip.frame.translation.x,
      y: grip.frame.translation.y,
      z: grip.frame.translation.z,
    }),
    [0, 0, 0.1],
    "hoop grip middle in base",
    1e-6,
  );
  const gripSurface = grip.surface;
  assert.ok(gripSurface?.type === "line", "hoop grip is a line contact");
  assertNear(gripSurface.radius, 0.01, "hoop grip radius");
  const xs = gripSurface.points.map(({ x }) => x);
  assertNear(Math.max(...xs) - Math.min(...xs), 0.06, "hoop grip length");
  assertTriple(
    baseVector(product, siteVector(grip, { x: 1, y: 0, z: 0 })),
    [-1, 0, 0],
    "hoop grip length along the ring",
    1e-6,
  );
  assertTriple(
    baseVector(product, siteVector(grip, { x: 0, y: 1, z: 0 })),
    [0, 0, 1],
    "hoop grip palm away from the middle",
    1e-6,
  );
});

test("hoop arc places its ends on the arc about its base", (): void => {
  const quarter = readPartProducts(
    compiler,
    AutoMovieArchetypeHoop.arc({ matter: MATTER, radius: 0.1, tube: 0.01, from: 0, to: 90 }),
  );
  assert.deepEqual(quarter.errors, []);
  const quarterStart = quarter.ports!.start!;
  const quarterEnd = quarter.ports!.end!;
  assertTriple(
    baseVector(quarter, xyzOf(quarterStart)),
    [0.1, 0, 0],
    "quarter arc start at base +X",
    1e-6,
  );
  assertTriple(
    baseVector(quarter, xyzOf(quarterEnd)),
    [0, 0, 0.1],
    "quarter arc end at base +Z",
    1e-6,
  );
  assertNear(
    Math.hypot(quarterStart.xyz[0], quarterStart.xyz[1], quarterStart.xyz[2]),
    0.1,
    "quarter arc start radius",
  );
  assertNear(
    Math.hypot(quarterEnd.xyz[0], quarterEnd.xyz[1], quarterEnd.xyz[2]),
    0.1,
    "quarter arc end radius",
  );

  const half = readPartProducts(
    compiler,
    AutoMovieArchetypeHoop.arc({ matter: MATTER, radius: 0.1, tube: 0.01, from: 0, to: 180 }),
  );
  assert.deepEqual(half.errors, []);
  const halfStart = xyzOf(half.ports!.start!);
  const halfEnd = xyzOf(half.ports!.end!);
  assertNear(
    Math.hypot(halfStart.x - halfEnd.x, halfStart.y - halfEnd.y, halfStart.z - halfEnd.z),
    0.2,
    "half arc ends apart",
  );
  assertTriple(baseVector(half, halfStart), [0.1, 0, 0], "half arc start at base +X", 1e-6);
  assertTriple(baseVector(half, halfEnd), [-0.1, 0, 0], "half arc end opposite base +X", 1e-6);

  const clockwise = readPartProducts(
    compiler,
    AutoMovieArchetypeHoop.arc({ matter: MATTER, radius: 0.1, tube: 0.01, from: 0, to: -90 }),
  );
  assert.deepEqual(clockwise.errors, []);
  assertTriple(
    baseVector(clockwise, xyzOf(clockwise.ports!.start!)),
    [0.1, 0, 0],
    "clockwise arc start at base +X",
    1e-6,
  );
  assertTriple(
    baseVector(clockwise, xyzOf(clockwise.ports!.end!)),
    [0, 0, -0.1],
    "clockwise arc end at base -Z",
    1e-6,
  );
});

test("hoop whole sides creates sixteen straight runs with a corner at +X", (): void => {
  const hoop = AutoMovieArchetypeHoop.whole({
    matter: MATTER,
    radius: 0.1,
    tube: 0.01,
    sides: { count: 16, first: 0 },
  });
  const shape = hoop.element.shape;
  assert.ok(shape.type === "path" && shape.closed === true, "sided hoop is a closed path");
  const arc = shape.points[0];
  assert.ok(arc !== undefined && typeof arc === "object" && "center" in arc, "one elliptic arc");
  assert.equal(arc.segments, 16, "sixteen straight runs");
  assert.equal(arc.from, 0, "first corner at +X");
  const product = readPartProducts(compiler, hoop);
  assert.deepEqual(product.errors, []);
  assert.equal(Object.keys(product.solids ?? {}).length, 16, "sixteen compiled runs");
});

test("hoop binds symbolic sizes and follows a rotated parent and mirror", (): void => {
  const literal = readPartProducts(
    compiler,
    AutoMovieArchetypeHoop.whole({ matter: MATTER, radius: 0.1, tube: 0.01 }),
  );
  const symbolic = readPartProducts(
    compiler,
    AutoMovieArchetypePart.use(
      AutoMovieArchetypeHoop.whole({
        matter: MATTER,
        radius: { dimension: "radius" },
        tube: { dimension: "tube" },
      }),
      {
        draw: {
          family: "hoop-symbolic",
          units: { radius: "m", tube: "m" },
          fixed: { radius: 0.1, tube: 0.01 },
        },
      },
    ),
  );
  assert.deepEqual(symbolic.errors, []);
  assert.ok(literal.bounds !== null && symbolic.bounds !== null);
  assertNear(symbolic.bounds.size.x, literal.bounds.size.x, "symbolic hoop x extent");
  assertNear(symbolic.bounds.size.y, literal.bounds.size.y, "symbolic hoop y extent");

  const arc = AutoMovieArchetypeHoop.arc({ matter: MATTER, radius: 0.1, tube: 0.01, from: 0, to: 90 });
  const turned = readPartProducts(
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
        arc: AutoMovieArchetypePart.use(arc),
      },
      joins: { mount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "mount"), AutoMovieArchetypePart.ref("arc", "base")) },
      ports: { start: AutoMovieArchetypePart.ref("arc", "start"), end: AutoMovieArchetypePart.ref("arc", "end") },
    }),
  );
  assert.deepEqual(turned.errors, []);
  assertTriple(turned.ports!.start!.xyz, [0, 0, -0.1], "rotated hoop start follows the parent");
  assertTriple(turned.ports!.end!.xyz, [0.1, 0, 0], "rotated hoop end follows the parent");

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
        arc: AutoMovieArchetypePart.use(arc, { mirror: "x" }),
      },
      joins: { mount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "mount"), AutoMovieArchetypePart.ref("arc", "base")) },
      ports: { start: AutoMovieArchetypePart.ref("arc", "start") },
    }),
  );
  assert.deepEqual(mirrored.errors, []);
  assertTriple(mirrored.ports!.start!.xyz, [-0.1, 0, 0], "mirrored hoop start crosses X");
});

test("hoop reports independent shape and mass faults and keeps its sound sibling", (): void => {
  const good = AutoMovieArchetypeHoop.whole({ matter: MATTER, radius: 0.1, tube: 0.01 });
  const bad = AutoMovieArchetypeHoop.whole({
    matter: { material: "wood", weight: { type: "measured", kg: -1 } },
    radius: -0.1,
    tube: 0.01,
  });
  const result = readPartProducts(
    compiler,
    AutoMovieArchetypePart.assemble({
      base: "good",
      uses: { good: AutoMovieArchetypePart.use(good), bad: AutoMovieArchetypePart.use(bad) },
      joins: { mount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("good", "base"), AutoMovieArchetypePart.ref("bad", "base")) },
    }),
  );
  const faults = result.errors.filter(({ kind, path }) =>
    kind === "range" && (path.includes("element.shape") || path.endsWith("element.weight.kg"))
  );
  assert.ok(faults.length >= 2, "shape and mass faults are reported");
  assert.ok(faults[0]!.path.includes("element.shape"), "shape fault comes first");
  assert.ok(faults.some(({ path }) => path.endsWith("element.weight.kg")), "mass fault is reported");
  assert.ok(
    Object.entries(result.masses ?? {}).some(([id, mass]) =>
      id.includes("good") && mass > 0),
    "valid hoop sibling keeps its mass",
  );
});

test("hoop composes a wall towel ring on a straight standoff", (): void => {
  const plate = AutoMovieArchetypePart.frame({
    wall: {
      frame: { type: "facing", xyz: [0, 0, 0], out: [0, 0, 1], along: [1, 0, 0] },
      accepts: "both",
    },
  });
  const stand = AutoMovieArchetypeBar.straight({ matter: MATTER, length: 0.05, radius: 0.005 });
  const ring = AutoMovieArchetypeHoop.whole({ matter: MATTER, radius: 0.06, tube: 0.004 });
  const assembly = AutoMovieArchetypePart.assemble({
    base: "plate",
    uses: { plate: AutoMovieArchetypePart.use(plate), stand: AutoMovieArchetypePart.use(stand), ring: AutoMovieArchetypePart.use(ring) },
    joins: {
      stand: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("plate", "wall"), AutoMovieArchetypePart.ref("stand", "base")),
      ring: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("stand", "top"), AutoMovieArchetypePart.ref("ring", "base")),
    },
    ports: { base: AutoMovieArchetypePart.ref("plate", "wall") },
    sites: { rim: AutoMovieArchetypePart.ref("ring", "rim") },
  });
  const product = readPartProducts(compiler, assembly);
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds && product.weight !== null);
  assert.ok(product.bounds.size.x > 0.12 && product.bounds.size.y > 0.12, "ring spreads on the wall");
  assert.ok(product.bounds.max.z > 0.05, "ring stands off the wall");
  assert.ok(product.sites?.some(({ id }) => id === "rim"), "ring rim is exported");
  assert.ok(product.weight.mass > 0, "towel ring has mass");
});
