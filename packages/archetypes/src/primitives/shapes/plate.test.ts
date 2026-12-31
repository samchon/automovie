import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieModelAnchor, IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypePart } from "../assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBlock } from "./AutoMovieArchetypeBlock";
import { AutoMovieArchetypeOutline } from "./AutoMovieArchetypeOutline";
import { AutoMovieArchetypePlate } from "./AutoMovieArchetypePlate";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import type { IPartProducts } from "../../internal/test/part-changes/IPartProducts";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";

const compiler = new AutoMovieCompiler();
afterAll((): void => {
  compiler.close();
});

const MATTER = { material: "wood", weight: { type: "density", kgPerM3: 1 } } as const;

function portDirection(product: IPartProducts, id: string): [number, number, number] {
  const frame = product.ports?.[id];
  assert.ok(frame, id);
  const [x, y, z, w] = frame.xyzw;
  const vector = AutoMovieGeometryQuaternion.rotateVector({ x, y, z, w }, { x: 0, y: 1, z: 0 });
  return [vector.x, vector.y, vector.z];
}

test("plate rectangular holes take their overlapping union and keep apart control", (): void => {
  const make = (centres: readonly number[]) =>
    AutoMovieArchetypePlate.part({
      matter: MATTER,
      outline: AutoMovieArchetypeOutline.rectangle({ width: 0.4, height: 0.2 }),
      rectangularHoles: centres.map((x) => ({ x, y: 0, width: 0.1, height: 0.1 })),
      thickness: 0.01,
    });
  const overlap = readPartProducts(compiler, make([0.04, -0.04]));
  assert.deepEqual(overlap.errors, []);
  assert.ok(overlap.weight !== null);
  assertNear(overlap.weight.mass, 0.00062, "overlapping rectangular holes");

  const apart = readPartProducts(compiler, make([0.06, -0.06]));
  assert.deepEqual(apart.errors, []);
  assert.ok(apart.weight !== null);
  assertNear(apart.weight.mass, 0.0006, "apart rectangular holes");
  assert.ok(overlap.weight.mass > apart.weight.mass, "overlap removes less material");
});

test("plate hole grid with one ring cuts the middle and four beside it", (): void => {
  const product = readPartProducts(
    compiler,
    AutoMovieArchetypePlate.part({
      matter: MATTER,
      outline: AutoMovieArchetypeOutline.rectangle({ width: 0.2, height: 0.2 }),
      holeGrid: { rings: 1, pitch: 0.05, radius: 0.01, segments: 8 },
      thickness: 0.01,
    }),
  );
  assert.deepEqual(product.errors, []);
  assert.ok(product.weight !== null);
  const holeArea = 0.5 * 8 * 0.01 * 0.01 * Math.sin(Math.PI / 4);
  const expected = 0.2 * 0.2 * 0.01 - 5 * holeArea * 0.01;
  assertNear(product.weight.mass, expected, "five-opening grid volume");
  assert.ok(product.weight.mass < 0.2 * 0.2 * 0.01, "grid opens the plate");

  const centre = readPartProducts(
    compiler,
    AutoMovieArchetypePlate.part({
      matter: MATTER,
      outline: AutoMovieArchetypeOutline.rectangle({ width: 0.2, height: 0.2 }),
      holeGrid: { rings: 0, pitch: 0.05, radius: 0.01, segments: 8 },
      thickness: 0.01,
    }),
  );
  assert.deepEqual(centre.errors, []);
  assert.ok(centre.weight !== null);
  assertNear(centre.weight.mass, 0.2 * 0.2 * 0.01 - holeArea * 0.01, "centre hole only");
});

test("plate between spans its endpoints, swaps ports and keeps its volume", (): void => {
  const make = (from: readonly [number, number, number], to: readonly [number, number, number]) =>
    AutoMovieArchetypePlate.between({
      matter: MATTER,
      from,
      to,
      width: 0.1,
      thickness: 0.02,
    });
  const forward = readPartProducts(compiler, make([0, 0, 0], [0.3, 0, 0.4]));
  assert.deepEqual(forward.errors, []);
  assert.ok(forward.weight !== null);
  assertNear(forward.weight.mass, 0.001, "plate between volume");
  assertTriple(forward.ports!.base!.xyz, [0, 0, 0], "plate between base");
  assertTriple(forward.ports!.from!.xyz, [0, 0, 0], "plate between from port");
  assertTriple(forward.ports!.to!.xyz, [0.3, 0, 0.4], "plate between to port");
  assertTriple(portDirection(forward, "from"), [0.6, 0, 0.8], "plate from port faces along the board");
  assertTriple(portDirection(forward, "to"), [0.6, 0, 0.8], "plate to port faces along the board");

  const reversed = readPartProducts(compiler, make([0.3, 0, 0.4], [0, 0, 0]));
  assert.deepEqual(reversed.errors, []);
  assert.ok(reversed.weight !== null);
  assertTriple(reversed.ports!.base!.xyz, [0, 0, 0], "swapped base stays at frame origin");
  assertTriple(reversed.ports!.from!.xyz, [0.3, 0, 0.4], "swapped from port");
  assertTriple(reversed.ports!.to!.xyz, [0, 0, 0], "swapped to port");
  assertNear(reversed.weight.mass, forward.weight.mass, "swapped plate volume");
  assert.ok(forward.bounds !== null && reversed.bounds !== null);
  assertNear(reversed.bounds.size.x, forward.bounds.size.x, "swapped x span");
  assertNear(reversed.bounds.size.y, forward.bounds.size.y, "swapped y span");
  assertNear(reversed.bounds.size.z, forward.bounds.size.z, "swapped z span");
});

test("plate between keeps aligned endpoint ports for points and anchors", (): void => {
  const plainOffset = readPartProducts(
    compiler,
    AutoMovieArchetypePlate.between({
      matter: MATTER,
      from: { part: null, offset: { x: 0.1, y: 0, z: 0 } },
      to: [0.3, 0, 0.4],
      width: 0.1,
      thickness: 0.02,
    }),
  );
  assert.deepEqual(plainOffset.errors, []);
  assertTriple(plainOffset.ports!.from!.xyz, [0.1, 0, 0], "plain offset from port");
  assertTriple(plainOffset.ports!.to!.xyz, [0.3, 0, 0.4], "point to port");

  const complex: readonly IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, string>[] = [
    { part: "post" },
    { part: null, align: { x: "max" }, offset: { x: 0.1 } },
    { part: null, cast: { from: { part: null, offset: { y: 1 } } } },
    { part: null, moves: [{ by: "lift", slide: { x: 1, y: 0, z: 0 } }] },
    { part: null, offset: { x: 0.1 }, reach: { x: 0.05 } },
    { part: null, offset: { x: 0.1 }, turn: { x: 0, y: 90, z: 0 } },
  ];
  for (const anchor of complex) {
    const leaf = AutoMovieArchetypePlate.between({
      matter: MATTER,
      from: anchor,
      to: anchor,
      width: 0.1,
      thickness: 0.02,
    });
    assert.deepEqual(Object.keys(leaf.ports).sort(), ["base", "from", "to"], JSON.stringify(anchor));
    const shape = leaf.element.shape;
    if (shape.type !== "strut") assert.fail(JSON.stringify(anchor));
    assert.deepEqual(shape.from, anchor, JSON.stringify(anchor));
    assert.deepEqual(shape.to, anchor, JSON.stringify(anchor));
  }

  const mixed = AutoMovieArchetypePlate.between({
    matter: MATTER,
    from: { part: null, offset: { x: 0.1 }, reach: { x: 0.05 } },
    to: [0.3, 0, 0.4],
    width: 0.1,
    thickness: 0.02,
  });
  assert.deepEqual(Object.keys(mixed.ports).sort(), ["base", "from", "to"]);

  const reachResult = readPartProducts(compiler, mixed);
  assert.deepEqual(reachResult.errors, []);
  assert.ok(reachResult.ports?.from !== undefined, "complex anchor emits an aligned from port");
  assertTriple(reachResult.ports!.to!.xyz, [0.3, 0, 0.4], "plain endpoint keeps its to port");
  assert.ok(reachResult.weight !== null && reachResult.weight.mass > 0, "complex anchor board has mass");
});

test("plate part mounts by back or front and keeps its back and front ports", (): void => {
  const make = (by: "back" | "front") =>
    AutoMovieArchetypePlate.part({
      matter: MATTER,
      outline: AutoMovieArchetypeOutline.rectangle({ width: 0.2, height: 0.1 }),
      thickness: 0.02,
      by,
    });
  for (const [by, z, out] of [
    ["back", -0.01, [0, 0, 1]],
    ["front", 0.01, [0, 0, -1]],
  ] as const) {
    const product = readPartProducts(compiler, make(by));
    assert.deepEqual(product.errors, [], by);
    assertTriple(product.ports!.base!.xyz, [0, 0, z], `${by} base place`);
    assertTriple(portDirection(product, "base"), out, `${by} base faces into the plate`);
    assertTriple(product.ports!.back!.xyz, [0, 0, -0.01], `${by} back port`);
    assertTriple(product.ports!.front!.xyz, [0, 0, 0.01], `${by} front port`);
    assertTriple(portDirection(product, "back"), [0, 0, -1], `${by} back faces out`);
    assertTriple(portDirection(product, "front"), [0, 0, 1], `${by} front faces out`);
  }
});

test("plate composes a tabletop on four block legs", (): void => {
  const part = (xyz: readonly [number, number, number]) => ({
    frame: { type: "facing" as const, xyz, out: [0, 1, 0] as const, along: [1, 0, 0] as const },
    accepts: "both" as const,
  });
  const rig = AutoMovieArchetypePart.frame({
    top: part([0, 0.5, 0]),
    legLF: part([0.44, 0, 0.24]),
    legRF: part([-0.44, 0, 0.24]),
    legLB: part([0.44, 0, -0.24]),
    legRB: part([-0.44, 0, -0.24]),
  });
  const top = AutoMovieArchetypePlate.part({
    matter: MATTER,
    outline: AutoMovieArchetypeOutline.rectangle({ width: 1, height: 0.6, corner: 0.02 }),
    thickness: 0.04,
  });
  const leg = () => AutoMovieArchetypeBlock.part({ matter: MATTER, width: 0.04, height: 0.5, depth: 0.04 });
  const table = AutoMovieArchetypePart.assemble({
    base: "rig",
    uses: {
      rig: AutoMovieArchetypePart.use(rig),
      top: AutoMovieArchetypePart.use(top),
      legLF: AutoMovieArchetypePart.use(leg()),
      legRF: AutoMovieArchetypePart.use(leg()),
      legLB: AutoMovieArchetypePart.use(leg()),
      legRB: AutoMovieArchetypePart.use(leg()),
    },
    joins: {
      top: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "top"), AutoMovieArchetypePart.ref("top", "base")),
      legLF: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "legLF"), AutoMovieArchetypePart.ref("legLF", "base")),
      legRF: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "legRF"), AutoMovieArchetypePart.ref("legRF", "base")),
      legLB: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "legLB"), AutoMovieArchetypePart.ref("legLB", "base")),
      legRB: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "legRB"), AutoMovieArchetypePart.ref("legRB", "base")),
    },
    ports: { base: AutoMovieArchetypePart.ref("rig", "top") },
  });
  const result = readPartProducts(compiler, table);
  assert.deepEqual(result.errors, []);
  assert.ok(result.bounds !== null && result.weight !== null);
  assertNear(result.bounds.size.x, 1, "table width");
  assertNear(result.bounds.size.y, 0.54, "table height");
  assertNear(result.bounds.size.z, 0.6, "table depth");
  assertNear(result.bounds.min.y, 0, "legs meet the floor");
  assert.ok(result.weight.mass > 0, "table has mass");
});

test("plate binds symbolic thickness and follows a rotated parent and mirror", (): void => {
  const outline = AutoMovieArchetypeOutline.rectangle({ width: 0.3, height: 0.2 });
  const literal = readPartProducts(
    compiler,
    AutoMovieArchetypePlate.part({ matter: MATTER, outline, thickness: 0.02 }),
  );
  const symbolic = readPartProducts(
    compiler,
    AutoMovieArchetypePart.use(
      AutoMovieArchetypePlate.part({ matter: MATTER, outline, thickness: { dimension: "thickness" } }),
      {
        draw: {
          family: "plate-symbolic",
          units: { thickness: "m" },
          fixed: { thickness: 0.02 },
        },
      },
    ),
  );
  assert.deepEqual(symbolic.errors, []);
  assert.ok(literal.weight !== null && symbolic.weight !== null);
  assertNear(symbolic.weight.mass, literal.weight.mass, "symbolic plate volume");

  const board = AutoMovieArchetypePlate.between({
    matter: MATTER,
    from: [0, 0, 0],
    to: [0.4, 0, 0],
    width: 0.1,
    thickness: 0.02,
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
        board: AutoMovieArchetypePart.use(board),
      },
      joins: { mount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "mount"), AutoMovieArchetypePart.ref("board", "base")) },
      ports: { to: AutoMovieArchetypePart.ref("board", "to") },
    }),
  );
  assert.deepEqual(turned.errors, []);
  assertTriple(turned.ports!.to!.xyz, [0, 0, -0.4], "rotated plate end follows the parent");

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
        board: AutoMovieArchetypePart.use(board, { mirror: "x" }),
      },
      joins: { mount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "mount"), AutoMovieArchetypePart.ref("board", "base")) },
      ports: { to: AutoMovieArchetypePart.ref("board", "to") },
    }),
  );
  assert.deepEqual(mirrored.errors, []);
  assertTriple(mirrored.ports!.to!.xyz, [-0.4, 0, 0], "mirrored plate end crosses X");
});

test("plate reports two independent faults in order and keeps its sound sibling", (): void => {
  const good = AutoMovieArchetypeBlock.part({
    matter: { material: "wood", weight: { type: "measured", kg: 1 } },
    width: 0.2,
    height: 0.2,
    depth: 0.2,
  });
  const bad = AutoMovieArchetypePlate.part({
    matter: { material: "wood", weight: { type: "measured", kg: -1 } },
    outline: AutoMovieArchetypeOutline.rectangle({ width: 0.2, height: 0.1 }),
    thickness: -0.01,
  });
  const assembly = AutoMovieArchetypePart.assemble({
    base: "good",
    uses: { good: AutoMovieArchetypePart.use(good), bad: AutoMovieArchetypePart.use(bad) },
    joins: { attach: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("good", "top"), AutoMovieArchetypePart.ref("bad", "base")) },
    ports: { base: AutoMovieArchetypePart.ref("good", "base") },
  });
  const result = readPartProducts(compiler, assembly);
  const faults = result.errors
    .filter(({ kind, path }) =>
      kind === "range" &&
      (path.endsWith("element.shape") || path.endsWith("element.weight.kg")))
    .map(({ kind, path, reason, value }) => ({
      kind,
      field: path.endsWith("element.weight.kg") ? "element.weight.kg" : "element.shape",
      reason,
      value,
    }));
  assert.deepEqual(faults.map(({ kind, field }) => [kind, field]), [
    ["range", "element.shape"],
    ["range", "element.weight.kg"],
  ]);
  assert.match(faults[0]!.reason, /Extrusion depth must be positive/);
  assert.match(faults[1]!.reason, /positive/i);
  assert.equal(faults[1]!.value, -1);
  assert.ok(result.weight !== null && Math.abs(result.weight.mass - 1) <= 1e-9);
});
