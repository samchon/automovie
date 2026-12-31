import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypePart } from "../assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBar } from "./AutoMovieArchetypeBar";
import { AutoMovieArchetypeBlock } from "./AutoMovieArchetypeBlock";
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

function portDirection(
  product: IPartProducts,
  id: string,
  axis: { readonly x: number; readonly y: number; readonly z: number } = { x: 0, y: 1, z: 0 },
): [number, number, number] {
  const frame = product.ports?.[id];
  assert.ok(frame, id);
  const [x, y, z, w] = frame.xyzw;
  const vector = AutoMovieGeometryQuaternion.rotateVector({ x, y, z, w }, axis);
  return [vector.x, vector.y, vector.z];
}

function lineSpan(product: IPartProducts, id: string): number {
  const surface = findSite(product, id).surface;
  assert.ok(surface?.type === "line", id);
  const xs = surface.points.map(({ x }) => x);
  return Math.max(...xs) - Math.min(...xs);
}

test("bar straight grip follows its radius while moving at leaves the solid fixed", (): void => {
  const make = (radius: number, at: number) =>
    AutoMovieArchetypeBar.straight({
      matter: MATTER,
      length: 1.2,
      radius,
      grips: { hold: { at, length: 0.2 } },
    });
  const product = readPartProducts(compiler, make(0.01, 0.9));
  assert.deepEqual(product.errors, []);
  const site = findSite(product, "hold");
  assertTriple(
    [site.frame.translation.x, site.frame.translation.y, site.frame.translation.z],
    [0, 0.9, 0],
    "bar grip middle",
  );
  assertTriple(siteDirection(site, { x: 1, y: 0, z: 0 }), [0, 1, 0], "bar grip along bar");
  assertTriple(siteDirection(site, { x: 0, y: 1, z: 0 }), [0, 0, 1], "bar grip palm");
  assertNear(lineSpan(product, "hold"), 0.2, "bar grip length");
  assert.ok(site.surface?.type === "line", "bar grip is a line");
  assertNear(site.surface.radius, 0.01, "bar grip radius");

  const moved = readPartProducts(compiler, make(0.01, 0.3));
  assert.deepEqual(moved.errors, []);
  assert.deepEqual(moved.solids, product.solids, "moving grip leaves the bar solid unchanged");
  assert.deepEqual(moved.bounds, product.bounds, "moving grip leaves the bar extents unchanged");
  const shifted = findSite(moved, "hold");
  assertTriple(
    [shifted.frame.translation.x, shifted.frame.translation.y, shifted.frame.translation.z],
    [0, 0.3, 0],
    "moved bar grip middle",
  );

  const thicker = readPartProducts(compiler, make(0.02, 0.9));
  assert.deepEqual(thicker.errors, []);
  const thickSite = findSite(thicker, "hold");
  assert.ok(thickSite.surface?.type === "line", "thicker bar grip is a line");
  assertNear(thickSite.surface.radius, 0.02, "thicker bar grip radius");
  assert.ok(product.bounds && thicker.bounds, "bar extents exist");
  assertNear(product.bounds.size.x, 0.02, "bar diameter");
  assertNear(thicker.bounds.size.x, 0.04, "thicker bar diameter");
});

test("bar straight joins its middle square to +Z and mounts by top", (): void => {
  const first = AutoMovieArchetypeBar.straight({ matter: MATTER, length: 1.2, radius: 0.01 });
  const second = AutoMovieArchetypeBar.straight({ matter: MATTER, length: 0.2, radius: 0.01 });
  const joined = readPartProducts(
    compiler,
    AutoMovieArchetypePart.assemble({
      base: "first",
      uses: { first: AutoMovieArchetypePart.use(first), second: AutoMovieArchetypePart.use(second) },
      joins: {
        middle: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("first", "middle"), AutoMovieArchetypePart.ref("second", "base")),
      },
      ports: {
        base: AutoMovieArchetypePart.ref("first", "base"),
        middle: AutoMovieArchetypePart.ref("first", "middle"),
        far: AutoMovieArchetypePart.ref("second", "top"),
      },
    }),
  );
  assert.deepEqual(joined.errors, []);
  assertTriple(joined.ports!.middle!.xyz, [0, 0.6, 0], "first bar middle at half its length");
  assertTriple(portDirection(joined, "middle"), [0, 0, 1], "middle +Y along part +Z");
  assertTriple(
    portDirection(joined, "middle", { x: 1, y: 0, z: 0 }),
    [0, 1, 0],
    "middle +X along the bar",
  );
  assertTriple(joined.ports!.far!.xyz, [0, 0.6, 0.2], "second bar end from the first middle");
  assertTriple(portDirection(joined, "far"), [0, 0, 1], "second bar runs toward +Z");
  assertTriple(joined.ports!.base!.xyz, [0, 0, 0], "first bar base");
  assertTriple(portDirection(joined, "base"), [0, 1, 0], "first bar base faces up");

  const mounted = readPartProducts(
    compiler,
    AutoMovieArchetypeBar.straight({ matter: MATTER, length: 0.3, radius: 0.01, by: "top" }),
  );
  assert.deepEqual(mounted.errors, []);
  assertTriple(mounted.ports!.base!.xyz, [0, 0.3, 0], "top-mounted base at top");
  assertTriple(portDirection(mounted, "base"), [0, -1, 0], "top-mounted base points in");
  assertTriple(mounted.ports!.bottom!.xyz, [0, 0, 0], "bottom at origin");
  assertTriple(portDirection(mounted, "bottom"), [0, -1, 0], "bottom faces out");
  assertTriple(mounted.ports!.top!.xyz, [0, 0.3, 0], "top at the far end");
  assertTriple(portDirection(mounted, "top"), [0, 1, 0], "top faces out");
});

test("bar between measures endpoints, swaps ports and leaves the solid unchanged", (): void => {
  const straight = AutoMovieArchetypeBar.between({
    matter: MATTER,
    from: [0, 0, 0],
    to: [0.3, 0.4, 0],
    radius: 0.01,
  });
  const product = readPartProducts(compiler, straight);
  assert.deepEqual(product.errors, []);
  assertTriple(product.ports!.base!.xyz, [0, 0, 0], "bar between base at frame origin");
  assertTriple(product.ports!.from!.xyz, [0, 0, 0], "bar between from port");
  assertTriple(product.ports!.to!.xyz, [0.3, 0.4, 0], "bar between to port");
  assertTriple(portDirection(product, "from"), [0.6, 0.8, 0], "bar from port faces along the bar");
  assertTriple(portDirection(product, "to"), [0.6, 0.8, 0], "bar to port faces along the bar");
  const from = product.ports!.from!.xyz;
  const to = product.ports!.to!.xyz;
  assertNear(
    Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]),
    0.5,
    "bar between length",
  );
  assert.ok(product.weight !== null, "bar between has weight");
  const exact: number = Math.PI * 0.01 * 0.01 * 0.5;
  assert.ok(product.weight.mass <= 0.00015708, `${product.weight.mass} above the bound`);
  assert.ok(product.weight.mass >= 0.9798 * exact, `${product.weight.mass} below the interval`);

  const swapped = readPartProducts(
    compiler,
    AutoMovieArchetypeBar.between({
      matter: MATTER,
      from: [0.3, 0.4, 0],
      to: [0, 0, 0],
      radius: 0.01,
    }),
  );
  assert.deepEqual(swapped.errors, []);
  assertTriple(swapped.ports!.from!.xyz, [0.3, 0.4, 0], "swapped from port");
  assertTriple(swapped.ports!.to!.xyz, [0, 0, 0], "swapped to port");
  assertTriple(portDirection(swapped, "from"), [-0.6, -0.8, 0], "swapped from faces reversed");
  assertTriple(portDirection(swapped, "to"), [-0.6, -0.8, 0], "swapped to faces reversed");
  assert.ok(product.bounds && swapped.bounds, "bar between extents exist");
  assertNear(swapped.bounds.size.x, product.bounds.size.x, "swapped x span");
  assertNear(swapped.bounds.size.y, product.bounds.size.y, "swapped y span");
  assertNear(swapped.bounds.size.z, product.bounds.size.z, "swapped z span");
  assertNear(swapped.weight!.mass, product.weight!.mass, "bar between swapped solid volume");
});

test("bar between emits endpoint ports for points and plain model-frame offsets", (): void => {
  const offset = readPartProducts(
    compiler,
    AutoMovieArchetypeBar.between({
      matter: MATTER,
      from: { part: null, offset: { x: -0.1, y: 0.2 } },
      to: { part: null, offset: { z: 0.4 } },
      radius: 0.01,
    }),
  );
  assert.deepEqual(offset.errors, []);
  assertTriple(offset.ports!.base!.xyz, [0, 0, 0], "bar between plain offset base");
  assertTriple(offset.ports!.from!.xyz, [-0.1, 0.2, 0], "bar between plain offset from");
  assertTriple(offset.ports!.to!.xyz, [0, 0, 0.4], "bar between plain offset to");

  const vector = readPartProducts(
    compiler,
    AutoMovieArchetypeBar.between({
      matter: MATTER,
      from: { x: 0, y: 0, z: 0 },
      to: { x: 0.3, y: 0.4, z: 0 },
      radius: 0.01,
    }),
  );
  assert.deepEqual(vector.errors, []);
  assertTriple(vector.ports!.from!.xyz, [0, 0, 0], "bar between vector from");
  assertTriple(vector.ports!.to!.xyz, [0.3, 0.4, 0], "bar between vector to");

  const mixed = readPartProducts(
    compiler,
    AutoMovieArchetypeBar.between({
      matter: MATTER,
      from: { part: null, offset: { x: 0.1, y: 0.2, z: 0 } },
      to: { part: null, offset: { x: 0.3, y: 0.4, z: 0 }, reach: { z: 0.1 } },
      radius: 0.01,
    }),
  );
  assert.deepEqual(mixed.errors, []);
  assert.deepEqual(Object.keys(mixed.ports ?? {}).sort(), ["base", "from", "to"]);
  assertTriple(mixed.ports!.from!.xyz, [0.1, 0.2, 0], "plain endpoint keeps its port");

  const reverse = readPartProducts(
    compiler,
    AutoMovieArchetypeBar.between({
      matter: MATTER,
      from: { part: null, offset: { x: 0.3, y: 0.4, z: 0 }, reach: { z: 0.1 } },
      to: { part: null, offset: { x: 0.1, y: 0.2, z: 0 } },
      radius: 0.01,
    }),
  );
  assert.deepEqual(reverse.errors, []);
  assert.deepEqual(Object.keys(reverse.ports ?? {}).sort(), ["base", "from", "to"]);
  assertTriple(reverse.ports!.to!.xyz, [0.1, 0.2, 0], "plain to endpoint keeps its port");
});

test("bar between keeps aligned endpoint ports for complex anchors and preserves the anchors", (): void => {
  const complexAnchors = [
    { part: "other" },
    { part: null, copy: "base" },
    { part: null, align: { x: "min" } },
    { part: null, station: { at: 0.5 } },
    { part: null, limb: { hole: 0, side: "x-min", face: "z-min" } },
    { part: null, contact: "seat" },
    { part: null, touch: { about: { part: null } } },
    { part: null, cast: { from: { part: null } } },
    { part: null, nearest: { part: null } },
    { part: null, farthest: { x: 0, y: 1, z: 0 } },
    { part: null, spread: { index: 0, radius: 0.1 } },
    { part: null, moves: [{ by: "height", slide: { x: 0, y: 1, z: 0 } }] },
    { part: null, turn: { y: 90 } },
    { part: null, facing: { out: { x: 1, y: 0, z: 0 } } },
    {
      part: null,
      until: {
        about: { x: 0, y: 0, z: 1 },
        point: { x: 1, y: 0, z: 0 },
        plane: { part: null },
      },
    },
    { part: null, offset: { x: 0.2 }, reach: { x: 0.1 } },
    { part: null, axes: "model" },
  ] as const;
  for (const anchor of complexAnchors) {
    const leaf = AutoMovieArchetypeBar.between({
      matter: MATTER,
      from: anchor,
      to: anchor,
      radius: 0.01,
    });
    assert.deepEqual(
      Object.keys(leaf.ports),
      ["base", "from", "to"],
      `complex anchor keeps aligned endpoint ports: ${JSON.stringify(anchor)}`,
    );
    const shape = leaf.element.shape;
    assert.ok(shape.type === "strut", "bar between shape is a strut");
    assert.deepEqual(shape.from, anchor, "bar between preserves the from anchor");
    assert.deepEqual(shape.to, anchor, "bar between preserves the to anchor");
  }
});

test("bar between varying radii matches its frustum and differs from a mean-radius bar", (): void => {
  const tapered = readPartProducts(
    compiler,
    AutoMovieArchetypeBar.between({
      matter: MATTER,
      from: [0, 0, 0],
      to: [0.3, 0.4, 0],
      radius: { from: 0.02, to: 0.01 },
    }),
  );
  assert.deepEqual(tapered.errors, []);
  assert.ok(tapered.weight !== null);
  const exact: number = Math.PI * 0.5 / 3 * (0.02 ** 2 + 0.02 * 0.01 + 0.01 ** 2);
  assert.ok(tapered.weight.mass >= 0.9798 * exact, `${tapered.weight.mass} below the frustum interval`);
  assert.ok(tapered.weight.mass <= exact + 1e-12, `${tapered.weight.mass} above the frustum volume`);

  const mean = readPartProducts(
    compiler,
    AutoMovieArchetypeBar.between({
      matter: MATTER,
      from: [0, 0, 0],
      to: [0.3, 0.4, 0],
      radius: 0.015,
    }),
  );
  assert.deepEqual(mean.errors, []);
  assert.ok(mean.weight !== null);
  const meanExact: number = Math.PI * 0.015 * 0.015 * 0.5;
  assert.ok(mean.weight.mass >= 0.9798 * meanExact, `${mean.weight.mass} below the mean-radius interval`);
  assert.ok(mean.weight.mass <= meanExact + 1e-12, `${mean.weight.mass} above the mean-radius volume`);
  assert.ok(mean.weight.mass < 0.9798 * exact, "mean-radius control lies outside the tapered interval");
});

test("bar between rim trims its first end to the anchor height", (): void => {
  const trimmed = readPartProducts(
    compiler,
    AutoMovieArchetypeBar.between({
      matter: MATTER,
      from: [0, 0, 0],
      to: [0.3, 0.4, 0],
      radius: 0.02,
      rim: "from",
    }),
  );
  assert.deepEqual(trimmed.errors, []);
  assert.ok(trimmed.bounds && trimmed.weight !== null);
  assertNear(trimmed.bounds.min.y, 0, "trimmed bar lowest point");
  const exact: number = Math.PI * 0.02 * 0.02 * 0.485;
  assert.ok(trimmed.weight.mass >= 0.9798 * exact, `${trimmed.weight.mass} below the trimmed interval`);
  assert.ok(trimmed.weight.mass <= exact + 1e-12, `${trimmed.weight.mass} above the trimmed volume`);

  const control = readPartProducts(
    compiler,
    AutoMovieArchetypeBar.between({
      matter: MATTER,
      from: [0, 0, 0],
      to: [0.3, 0.4, 0],
      radius: 0.02,
    }),
  );
  assert.deepEqual(control.errors, []);
  assert.ok(control.bounds);
  assertNear(control.bounds.min.y, -0.012, "untrimmed bar lowest point");
});

test("bar bent measures two square runs of a flat section and keeps round ports", (): void => {
  const flat = readPartProducts(
    compiler,
    AutoMovieArchetypeBar.bent({
      matter: MATTER,
      points: [[0, 0, 0], [0.2, 0, 0], [0.2, 0.2, 0]],
      section: { width: 0.02, thickness: 0.005, across: [0, 0, 1] },
    }),
  );
  assert.deepEqual(flat.errors, []);
  assert.ok(flat.weight !== null);
  assertNear(flat.weight.mass, 0.00004, "bar bent flat volume");
  assertTriple(flat.ports!.base!.xyz, [0, 0, 0], "bar bent base at frame origin");
  assertTriple(flat.ports!.start!.xyz, [0, 0, 0], "bar bent start port");
  assertTriple(flat.ports!.end!.xyz, [0.2, 0.2, 0], "bar bent end port");
  assertTriple(portDirection(flat, "start"), [1, 0, 0], "bar bent start aligns to first run");
  assertTriple(portDirection(flat, "end"), [0, 1, 0], "bar bent end aligns to last run");

  const round = readPartProducts(
    compiler,
    AutoMovieArchetypeBar.bent({
      matter: MATTER,
      points: [[0, 0, 0], [0.2, 0, 0]],
      radius: 0.01,
      bore: 0.005,
    }),
  );
  assert.deepEqual(round.errors, []);
  assert.ok(round.weight !== null && round.weight.mass > 0);

  const vector = readPartProducts(
    compiler,
    AutoMovieArchetypeBar.bent({
      matter: MATTER,
      points: [
        { x: 0, y: 0, z: 0 },
        { x: 0.2, y: 0, z: 0 },
        { x: 0.2, y: 0.2, z: 0 },
      ],
      section: {
        width: 0.02,
        thickness: 0.005,
        across: { x: 0, y: 0, z: 1 },
      },
    }),
  );
  assert.deepEqual(vector.errors, []);
  assertTriple(vector.ports!.start!.xyz, [0, 0, 0], "bar bent vector start");
  assertTriple(vector.ports!.end!.xyz, [0.2, 0.2, 0], "bar bent vector end");
});

test("bar composes a garden gate frame from straight, between and bent members", (): void => {
  const post = () => AutoMovieArchetypeBar.straight({ matter: MATTER, length: 0.9, radius: 0.015 });
  const rail = (y: number) =>
    AutoMovieArchetypeBar.between({ matter: MATTER, from: [0, y, 0], to: [0.6, y, 0], radius: 0.01 });
  const brace = AutoMovieArchetypeBar.bent({
    matter: MATTER,
    points: [[0, 0.25, 0], [0.3, 0.35, 0], [0.6, 0.25, 0]],
    radius: 0.008,
  });
  const frame = AutoMovieArchetypePart.frame({
    left: { frame: { type: "turns", xyz: [0, 0, 0], turns: [] }, accepts: "both" },
    right: { frame: { type: "turns", xyz: [0.6, 0, 0], turns: [] }, accepts: "both" },
    lower: { frame: { type: "turns", xyz: [0, 0, 0], turns: [] }, accepts: "both" },
    upper: { frame: { type: "turns", xyz: [0, 0, 0], turns: [] }, accepts: "both" },
    brace: { frame: { type: "turns", xyz: [0, 0, 0], turns: [] }, accepts: "both" },
  });
  const gate = AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: {
      frame: AutoMovieArchetypePart.use(frame),
      left: AutoMovieArchetypePart.use(post()),
      right: AutoMovieArchetypePart.use(post()),
      lower: AutoMovieArchetypePart.use(rail(0.2)),
      upper: AutoMovieArchetypePart.use(rail(0.7)),
      brace: AutoMovieArchetypePart.use(brace),
    },
    joins: {
      left: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "left"), AutoMovieArchetypePart.ref("left", "base")),
      right: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "right"), AutoMovieArchetypePart.ref("right", "base")),
      lower: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "lower"), AutoMovieArchetypePart.ref("lower", "base")),
      upper: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "upper"), AutoMovieArchetypePart.ref("upper", "base")),
      brace: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "brace"), AutoMovieArchetypePart.ref("brace", "base")),
    },
    ports: { base: AutoMovieArchetypePart.ref("frame", "left") },
  });
  const product = readPartProducts(compiler, gate);
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds && product.weight !== null);
  assert.ok(Math.abs(product.bounds.size.x - 0.63) <= 1e-3, `gate width ${product.bounds.size.x}`);
  assertNear(product.bounds.size.y, 0.9, "gate height");
  assert.ok(product.weight.mass > 0, "gate has mass");
});

test("bar bent fillets its corners and passes a positive bend radius unchanged", (): void => {
  const filleted = readPartProducts(
    compiler,
    AutoMovieArchetypeBar.bent({
      matter: MATTER,
      points: [[0, 0, 0], [0.2, 0, 0], [0.2, 0.2, 0]],
      radius: 0.01,
      bendRadius: 0.05,
    }),
  );
  assert.deepEqual(filleted.errors, []);
  assert.ok(filleted.weight !== null && filleted.weight.mass > 0, "filleted bar has mass");
  const leaf = AutoMovieArchetypeBar.bent({
    matter: MATTER,
    points: [[0, 0, 0], [0.2, 0, 0], [0.2, 0.2, 0]],
    radius: 0.01,
    bendRadius: 0.05,
  });
  assert.ok(leaf.element.shape.type === "path");
  assert.equal(leaf.element.shape.bendRadius, 0.05);
});

test("bar spanBetweenSurfaces carries named surface ends and aligned station ports", (): void => {
  const leaf = AutoMovieArchetypeBar.spanBetweenSurfaces({
    matter: MATTER,
    from: [0.1, 0, 0],
    to: [0.1, 0.2, 0],
    radius: 0.01,
    surfaceEnds: { from: "body", to: "body" },
  });
  assert.equal(leaf.element.shape.type, "strut");
  assert.ok(leaf.element.shape.type === "strut");
  assert.deepEqual(leaf.element.shape.surfaceEnds, { from: "body", to: "body" });
  assert.deepEqual(Object.keys(leaf.ports).sort(), ["base", "from", "to"]);
  assert.deepEqual(leaf.ports.from!.project, { type: "along", fraction: 0 });
  assert.deepEqual(leaf.ports.to!.project, { type: "along", fraction: 1 });
});

test("bar spanBetweenSurfaces terminates on a sibling block inside a part assembly", (): void => {
  const wall = AutoMovieArchetypeBlock.part({
    matter: MATTER,
    width: 0.4,
    height: 0.4,
    depth: 0.4,
  });
  const span = AutoMovieArchetypeBar.spanBetweenSurfaces({
    matter: MATTER,
    from: [0.6, 0.2, 0],
    to: [0.1, 0.2, 0],
    radius: 0.02,
    surfaceEnds: { to: "wall" },
  });
  const product = readPartProducts(
    compiler,
    AutoMovieArchetypePart.assemble({
      base: "wall",
      uses: {
        wall: AutoMovieArchetypePart.use(wall),
        span: AutoMovieArchetypePart.use(span),
      },
      joins: {
        mount: AutoMovieArchetypePart.fixed(
          AutoMovieArchetypePart.ref("wall", "base"),
          AutoMovieArchetypePart.ref("span", "base"),
        ),
      },
      ports: {
        from: AutoMovieArchetypePart.ref("span", "from"),
        to: AutoMovieArchetypePart.ref("span", "to"),
      },
    }),
  );
  assert.deepEqual(product.errors, []);
  assertTriple(product.ports!.from!.xyz, [0.6, 0, 0], "span from port keeps its nominal point");
  assertTriple(product.ports!.to!.xyz, [0.2, 0, 0], "span to port ends at the wall surface");
  assert.ok(product.weight !== null && product.weight.mass > 0, "terminated span has mass");
});

test("bar binds symbolic sizes and follows a rotated parent and mirror", (): void => {
  const literal = readPartProducts(
    compiler,
    AutoMovieArchetypeBar.straight({ matter: MATTER, length: 0.6, radius: 0.02 }),
  );
  const symbolic = readPartProducts(
    compiler,
    AutoMovieArchetypePart.use(
      AutoMovieArchetypeBar.straight({
        matter: MATTER,
        length: { dimension: "length" },
        radius: { dimension: "radius" },
      }),
      {
        draw: {
          family: "bar-symbolic",
          units: { length: "m", radius: "m" },
          fixed: { length: 0.6, radius: 0.02 },
        },
      },
    ),
  );
  assert.deepEqual(symbolic.errors, []);
  assert.ok(literal.bounds !== null && symbolic.bounds !== null);
  assertNear(symbolic.bounds.size.y, literal.bounds.size.y, "symbolic bar length");
  assertNear(symbolic.bounds.size.x, literal.bounds.size.x, "symbolic bar diameter");

  const bar = AutoMovieArchetypeBar.between({
    matter: MATTER,
    from: [0, 0, 0],
    to: [0.4, 0, 0],
    radius: 0.01,
  });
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
        bar: AutoMovieArchetypePart.use(bar),
      },
      joins: { mount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "mount"), AutoMovieArchetypePart.ref("bar", "base")) },
      ports: { to: AutoMovieArchetypePart.ref("bar", "to") },
    }),
  );
  assert.deepEqual(turned.errors, []);
  assertTriple(turned.ports!.to!.xyz, [0, 0, -0.4], "rotated bar end follows the parent");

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
        bar: AutoMovieArchetypePart.use(bar, { mirror: "x" }),
      },
      joins: { mount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "mount"), AutoMovieArchetypePart.ref("bar", "base")) },
      ports: { to: AutoMovieArchetypePart.ref("bar", "to") },
    }),
  );
  assert.deepEqual(mirrored.errors, []);
  assertTriple(mirrored.ports!.to!.xyz, [-0.4, 0, 0], "mirrored bar end crosses X");
  assertTriple(portDirection(mirrored, "to"), [-1, 0, 0], "mirrored bar end faces the mirrored span");
});

test("bar reports two independent faults in order and keeps its sound sibling", (): void => {
  const good = AutoMovieArchetypeBar.straight({
    matter: { material: "wood", weight: { type: "measured", kg: 1 } },
    length: 0.4,
    radius: 0.01,
  });
  const bad = AutoMovieArchetypeBar.straight({
    matter: { material: "wood", weight: { type: "measured", kg: -1 } },
    length: -0.4,
    radius: 0.01,
  });
  const assembly = AutoMovieArchetypePart.assemble({
    base: "good",
    uses: { good: AutoMovieArchetypePart.use(good), bad: AutoMovieArchetypePart.use(bad) },
    joins: { stack: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("good", "top"), AutoMovieArchetypePart.ref("bad", "base")) },
    ports: { base: AutoMovieArchetypePart.ref("good", "base") },
  });
  const result = readPartProducts(compiler, assembly);
  const findings = result.errors
    .filter(({ kind, path }) =>
      kind === "range" &&
      (path.endsWith("element.shape.stations[1].y") || path.endsWith("element.weight.kg")))
    .map(({ kind, path, value }) => [
      kind,
      path.endsWith("element.shape.stations[1].y") ? "element.shape.stations[1].y" : "element.weight.kg",
      value,
    ]);
  assert.deepEqual(findings, [
    ["range", "element.shape.stations[1].y", -0.4],
    ["range", "element.weight.kg", -1],
  ]);
  assert.ok(result.weight !== null && Math.abs(result.weight.mass - 1) <= 1e-9);
});
