import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypeBlock } from "../shapes/AutoMovieArchetypeBlock";
import { AutoMovieArchetypeDraw, AutoMovieArchetypePart } from "../assembly";
import { AutoMovieArchetypePull } from "./index";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import type { IPartProducts } from "../../internal/test/part-changes/IPartProducts";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";

type ProductSite = NonNullable<IPartProducts["sites"]>[number];
type Triple = readonly [number, number, number];

interface ISpan {
  readonly min: Triple;
  readonly max: Triple;
}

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

function solidSpans(product: IPartProducts): ISpan[] {
  return Object.values(product.solids ?? {}).flat().map((shape) => {
    if (shape.kind !== "hull") throw new Error(`expected a hull solid, received ${shape.kind}`);
    const xs = shape.points.map(({ x }) => x);
    const ys = shape.points.map(({ y }) => y);
    const zs = shape.points.map(({ z }) => z);
    return {
      min: [Math.min(...xs), Math.min(...ys), Math.min(...zs)] as Triple,
      max: [Math.max(...xs), Math.max(...ys), Math.max(...zs)] as Triple,
    };
  });
}

function centerX(span: ISpan): number {
  return (span.min[0] + span.max[0]) / 2;
}

function centerY(span: ISpan): number {
  return (span.min[1] + span.max[1]) / 2;
}

function sizeX(span: ISpan): number {
  return span.max[0] - span.min[0];
}

test("pull part sets its bar axis, post spacing and radius-following grip", (): void => {
  for (const [post, distance, gripLength] of [
    [undefined, 0.19, 0.18],
    [0.004, 0.192, 0.184],
  ] as const) {
    const product = readPartProducts(
      compiler,
      AutoMovieArchetypePull.part({
        matter: MATTER,
        length: 0.2,
        radius: 0.005,
        stand: 0.03,
        ...(post === undefined ? {} : { post }),
      }),
    );
    assert.deepEqual(product.errors, [], `pull post ${post}`);
    assertTriple(product.ports!.base!.xyz, [0, 0, 0], "pull base on the face");
    assertTriple(portDirection(product, "base"), [0, 1, 0], "pull base faces out");

    const spans = solidSpans(product).sort((a, b) => sizeX(b) - sizeX(a));
    assert.equal(spans.length, 3, "bar and two posts");
    const bar = spans[0]!;
    const posts = spans.slice(1);
    assertNear(sizeX(bar), 0.2, "pull bar length");
    assertNear(centerY(bar), 0.03, "pull bar axis from the face");
    assertNear(bar.max[1] - bar.min[1], 0.01, "pull bar diameter");
    assert.equal(posts.length, 2, "two posts");
    for (const span of posts) {
      assertNear(span.min[1], 0, "post starts on the face");
      assertNear(span.max[1], 0.03, "post reaches the bar axis");
    }
    const centers = posts.map(centerX).sort((a, b) => a - b);
    assertNear(centers[1]! - centers[0]!, distance, "post centre spacing");

    const grip = findSite(product, "grip");
    assertTriple(
      [grip.frame.translation.x, grip.frame.translation.y, grip.frame.translation.z],
      [0, 0.03, 0],
      "pull grip middle",
    );
    assertTriple(siteDirection(grip, { x: 1, y: 0, z: 0 }), [1, 0, 0], "pull grip along +X");
    assertTriple(siteDirection(grip, { x: 0, y: 1, z: 0 }), [0, 1, 0], "pull grip out of face");
    const surface = grip.surface;
    assert.ok(surface?.type === "line", "pull grip is a line");
    assertNear(surface.radius, 0.005, "pull grip radius follows the bar");
    const xs = surface.points.map(({ x }) => x);
    assertNear(Math.max(...xs) - Math.min(...xs), gripLength, "pull grip length");
  }
});

test("pull composes a drawer front with a block and exports its grip", (): void => {
  const front = AutoMovieArchetypeBlock.part({
    matter: MATTER,
    width: 0.4,
    height: 0.2,
    depth: 0.02,
  });
  const pull = AutoMovieArchetypePull.part({
    matter: MATTER,
    length: 0.2,
    radius: 0.005,
    stand: 0.03,
  });
  const assembly = AutoMovieArchetypePart.assemble({
    base: "front",
    uses: { front: AutoMovieArchetypePart.use(front), pull: AutoMovieArchetypePart.use(pull) },
    joins: { mount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("front", "front"), AutoMovieArchetypePart.ref("pull", "base")) },
    ports: { base: AutoMovieArchetypePart.ref("front", "base") },
    sites: { grip: AutoMovieArchetypePart.ref("pull", "grip") },
  });
  const product = readPartProducts(compiler, assembly);
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds, "drawer assembly has extents");
  assert.ok(product.bounds.max.z > 0.04, "pull stands out of the drawer front");
  const grip = findSite(product, "grip");
  assertNear(grip.frame.translation.z, 0.04, "mounted grip stands off the front");
  assert.ok(grip.surface?.type === "line", "mounted pull grip is a line");
  assertNear(grip.surface.radius, 0.005, "mounted pull grip radius");
  assert.ok(product.weight !== null && product.weight.mass > 0, "drawer assembly has mass");
});

test("pull resolves symbolic sizes and follows mirrored and rotated uses", (): void => {
  const length: IAutoMovieModelDeclaration.IExpression<string> = { dimension: "length" };
  const pull = AutoMovieArchetypePull.part({
    matter: MATTER,
    length,
    radius: 0.005,
    stand: 0.03,
  });
  const symbolic = readPartProducts(
    compiler,
    AutoMovieArchetypePart.use(pull, {
      draw: AutoMovieArchetypeDraw.draw<"length">({
        family: "pull-symbolic",
        units: { length: "m" },
        fixed: { length: 0.2 },
      }),
    }),
  );
  assert.deepEqual(symbolic.errors, []);
  const grip = findSite(symbolic, "grip");
  assertNear(grip.frame.translation.y, 0.03, "symbolic pull grip");
  const gripSurface = grip.surface;
  assert.ok(gripSurface?.type === "line");
  const gripXs = gripSurface.points.map(({ x }) => x);
  assertNear(Math.max(...gripXs) - Math.min(...gripXs), 0.18, "symbolic pull grip length");

  const mirrored = readPartProducts(
    compiler,
    AutoMovieArchetypePart.assemble({
      base: "pull",
      uses: { pull: AutoMovieArchetypePart.use(AutoMovieArchetypePull.part({ matter: MATTER, length: 0.2, radius: 0.005, stand: 0.03 }), { mirror: "y" }) },
      joins: {},
      ports: { base: AutoMovieArchetypePart.ref("pull", "base") },
      sites: { grip: AutoMovieArchetypePart.ref("pull", "grip") },
    }),
  );
  assert.deepEqual(mirrored.errors, []);
  const mirroredGrip = findSite(mirrored, "grip");
  assertNear(mirroredGrip.frame.translation.y, -0.03, "mirrored pull grip");

  const rotated = readPartProducts(
    compiler,
    AutoMovieArchetypePart.assemble({
      base: "root",
      uses: {
        root: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
          mount: {
            frame: { type: "turns", xyz: [0, 0, 0], turns: [{ axis: "z", degrees: 90 }] },
            accepts: "both",
          },
        })),
        pull: AutoMovieArchetypePart.use(AutoMovieArchetypePull.part({ matter: MATTER, length: 0.2, radius: 0.005, stand: 0.03 })),
      },
      joins: { pull: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "mount"), AutoMovieArchetypePart.ref("pull", "base")) },
      ports: { base: AutoMovieArchetypePart.ref("pull", "base") },
      sites: { grip: AutoMovieArchetypePart.ref("pull", "grip") },
    }),
  );
  assert.deepEqual(rotated.errors, []);
  const rotatedGrip = findSite(rotated, "grip");
  assertNear(rotatedGrip.frame.translation.x, -0.03, "rotated pull grip x");
  assertNear(rotatedGrip.frame.translation.y, 0, "rotated pull grip y");
});

test("pull spans a curved wall with surface-terminated ends", (): void => {
  const wall = AutoMovieArchetypeBlock.part({
    matter: MATTER,
    width: 0.2,
    height: 0.4,
    depth: 0.2,
  });
  const handle = AutoMovieArchetypePull.part({
    kind: "wall",
    matter: MATTER,
    points: [
      [-0.05, 0, 0.08],
      [-0.05, 0, 0.15],
      [0.05, 0, 0.15],
      [0.05, 0, 0.08],
    ],
    surfaceEnds: { from: "wall", to: "wall" },
    radius: 0.01,
    grip: {
      frame: {
        type: "facing",
        xyz: [0, 0, 0.15],
        out: [0, 0, 1],
        along: [1, 0, 0],
      },
      length: 0.06,
    },
  });
  const assembly = AutoMovieArchetypePart.assemble({
    base: "wall",
    uses: { wall: AutoMovieArchetypePart.use(wall), handle: AutoMovieArchetypePart.use(handle) },
    joins: {
      mount: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("wall", "base"),
        AutoMovieArchetypePart.ref("handle", "base"),
      ),
    },
    ports: { base: AutoMovieArchetypePart.ref("wall", "base") },
    sites: { grip: AutoMovieArchetypePart.ref("handle", "grip") },
  });
  const product = readPartProducts(compiler, assembly);
  assert.deepEqual(product.errors, []);
  assert.ok(Object.keys(product.solids ?? {}).length >= 2);
  assert.ok(product.bounds);
  assert.ok(product.bounds.max.z > 0.155, "handle stands outside the wall");
  const grip = findSite(product, "grip");
  assertTriple(
    [grip.frame.translation.x, grip.frame.translation.y, grip.frame.translation.z],
    [0, -0.2, 0.15],
    "wall pull grip",
  );
});

test("pull preserves faulty matter values for compiler findings", (): void => {
  const faulty = AutoMovieArchetypePull.part({
    matter: {
      material: "wood",
      weight: { type: "density", kgPerM3: 1 },
      opacity: -1,
      roughness: -0.5,
    },
    length: 0.2,
    radius: 0.005,
    stand: 0.03,
  });
  const result = readPartProducts(compiler, faulty);
  const faults = result.errors
    .filter(({ path }) => path.endsWith("element.opacity") || path.endsWith("element.roughness"))
    .map(({ kind, path, value }) => ({
      kind,
      field: path.endsWith("element.opacity") ? "opacity" : "roughness",
      value,
    }));
  assert.ok(faults.some(({ field, value }) => field === "opacity" && value === -1));
  assert.ok(faults.some(({ field, value }) => field === "roughness" && value === -0.5));
  assert.ok(result.bounds);
});
