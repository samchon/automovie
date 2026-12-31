import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMoviePhysicalShape } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypePart } from "../assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBlock } from "./AutoMovieArchetypeBlock";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import type { IPartProducts } from "../../internal/test/part-changes/IPartProducts";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";

type Triple = readonly [number, number, number];

const compiler = new AutoMovieCompiler();
afterAll((): void => {
  compiler.close();
});

const MATTER = { material: "wood", weight: { type: "density", kgPerM3: 1 } } as const;

function boxSpan(shape: IAutoMoviePhysicalShape): { min: Triple; max: Triple } {
  assert.ok(shape.kind === "box", `expected box, received ${shape.kind}`);
  const xs: number[] = [];
  const ys: number[] = [];
  const zs: number[] = [];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    const point = AutoMovieGeometryQuaternion.rotateVector(shape.transform.rotation, {
      x: sx * shape.halfExtents.x,
      y: sy * shape.halfExtents.y,
      z: sz * shape.halfExtents.z,
    });
    xs.push(shape.transform.position.x + point.x);
    ys.push(shape.transform.position.y + point.y);
    zs.push(shape.transform.position.z + point.z);
  }
  return {
    min: [Math.min(...xs), Math.min(...ys), Math.min(...zs)],
    max: [Math.max(...xs), Math.max(...ys), Math.max(...zs)],
  };
}

function boxSpans(product: IPartProducts): { min: Triple; max: Triple }[] {
  return Object.values(product.solids ?? {}).flat().map(boxSpan);
}

function portDirection(product: IPartProducts, id: string): Triple {
  const frame = product.ports?.[id];
  assert.ok(frame, id);
  const [x, y, z, w] = frame.xyzw;
  const vector = AutoMovieGeometryQuaternion.rotateVector({ x, y, z, w }, { x: 0, y: 1, z: 0 });
  return [vector.x, vector.y, vector.z];
}

function floorRig(): ReturnType<typeof AutoMovieArchetypePart.frame> {
  return AutoMovieArchetypePart.frame({
    floor: {
      frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] },
      accepts: "both",
    },
  });
}

test("block stacks from top to base with middles at 0.1 and 0.35", (): void => {
  const lower = AutoMovieArchetypeBlock.part({ matter: MATTER, width: 0.2, height: 0.2, depth: 0.2 });
  const upper = AutoMovieArchetypeBlock.part({ matter: MATTER, width: 0.2, height: 0.3, depth: 0.2 });
  const assembly = AutoMovieArchetypePart.assemble({
    base: "rig",
    uses: { rig: AutoMovieArchetypePart.use(floorRig()), lower: AutoMovieArchetypePart.use(lower), upper: AutoMovieArchetypePart.use(upper) },
    joins: {
      lowerOnFloor: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "floor"), AutoMovieArchetypePart.ref("lower", "base")),
      stack: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("lower", "top"), AutoMovieArchetypePart.ref("upper", "base")),
    },
    ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
  });
  const result = readPartProducts(compiler, assembly);
  assert.deepEqual(result.errors, []);
  assert.ok(result.bounds !== null);
  assertNear(result.bounds.min.y, 0, "stack starts on the floor");
  assertNear(result.bounds.max.y, 0.5, "stack reaches 0.5");
  assertNear(result.bounds.size.y, 0.5, "stack height");
  const spans = boxSpans(result).sort((a, b) => a.min[1] - b.min[1]);
  assert.equal(spans.length, 2, "two box leaves");
  const first = spans[0]!;
  const second = spans[1]!;
  assertNear((first.min[1] + first.max[1]) / 2, 0.1, "lower middle");
  assertNear((second.min[1] + second.max[1]) / 2, 0.35, "upper middle");
});

test("block mounted by left makes its width the height and puts right on top", (): void => {
  const lower = AutoMovieArchetypeBlock.part({ matter: MATTER, width: 0.2, height: 0.2, depth: 0.2 });
  const upper = AutoMovieArchetypeBlock.part({
    matter: MATTER,
    width: 0.1,
    height: 0.3,
    depth: 0.2,
    by: "left",
  });
  const assembly = AutoMovieArchetypePart.assemble({
    base: "rig",
    uses: { rig: AutoMovieArchetypePart.use(floorRig()), lower: AutoMovieArchetypePart.use(lower), upper: AutoMovieArchetypePart.use(upper) },
    joins: {
      lowerOnFloor: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "floor"), AutoMovieArchetypePart.ref("lower", "base")),
      stack: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("lower", "top"), AutoMovieArchetypePart.ref("upper", "base")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("rig", "floor"),
      right: AutoMovieArchetypePart.ref("upper", "right"),
    },
  });
  const result = readPartProducts(compiler, assembly);
  assert.deepEqual(result.errors, []);
  assert.ok(result.bounds !== null);
  assertNear(result.bounds.size.y, 0.3, "left-mounted block adds its width to the height");
  assertNear(result.bounds.max.y, 0.3, "right port lies on top");
  assertTriple(result.ports!.right!.xyz, [0, 0.3, 0], "right port place");
  assertTriple(portDirection(result, "right"), [0, 1, 0], "right port faces up");
  const upperSpan = boxSpans(result).sort((a, b) => a.min[1] - b.min[1])[1]!;
  assertNear(upperSpan.min[1], 0.2, "left-mounted block starts on the lower top");
  assertNear(upperSpan.max[1], 0.3, "left-mounted block ends on top");
});

test("block mounted by top hangs from a ceiling and reports its lower face", (): void => {
  const ceiling = {
    frame: {
      type: "facing" as const,
      xyz: [0, 2.4, 0] as const,
      out: [0, -1, 0] as const,
      along: [1, 0, 0] as const,
    },
    accepts: "both" as const,
  };
  for (const by of [undefined, "top"] as const) {
    const block = AutoMovieArchetypeBlock.part({
      matter: MATTER,
      width: 0.2,
      height: 0.3,
      depth: 0.2,
      ...(by === undefined ? {} : { by }),
    });
    const assembly = AutoMovieArchetypePart.assemble({
      base: "rig",
      uses: { rig: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({ ceiling })), block: AutoMovieArchetypePart.use(block) },
      joins: { hang: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "ceiling"), AutoMovieArchetypePart.ref("block", "base")) },
      ports: {
        base: AutoMovieArchetypePart.ref("block", "base"),
        top: AutoMovieArchetypePart.ref("block", "top"),
        bottom: AutoMovieArchetypePart.ref("block", "bottom"),
      },
    });
    const result = readPartProducts(compiler, assembly);
    assert.deepEqual(result.errors, [], String(by));
    assert.ok(result.bounds !== null);
    assertNear(result.bounds.min.y, 2.1, "lower reach from the ceiling");
    assertNear(result.bounds.max.y, 2.4, "upper reach at the ceiling");
    if (by === "top") {
      assertTriple(result.ports!.bottom!.xyz, [0, 2.1, 0], "bottom port is lower");
      assertTriple(result.ports!.top!.xyz, [0, 2.4, 0], "top port is at the ceiling");
      assertTriple(portDirection(result, "base"), [0, -1, 0], "top base faces down");
    } else {
      assertTriple(result.ports!.top!.xyz, [0, 2.1, 0], "control top port is lower");
      assertTriple(result.ports!.bottom!.xyz, [0, 2.4, 0], "control bottom port is at the ceiling");
      assertTriple(portDirection(result, "base"), [0, -1, 0], "control base faces down");
    }
  }
});

test("block binds symbolic sizes through its draw like equal literals", (): void => {
  const literal = readPartProducts(
    compiler,
    AutoMovieArchetypeBlock.part({ matter: MATTER, width: 0.24, height: 0.18, depth: 0.12 }),
  );
  const symbolic = readPartProducts(
    compiler,
    AutoMovieArchetypePart.use(
      AutoMovieArchetypeBlock.part({
        matter: MATTER,
        width: { dimension: "width" },
        height: { dimension: "height" },
        depth: { dimension: "depth" },
      }),
      {
        draw: {
          family: "block-symbolic",
          units: { width: "m", height: "m", depth: "m" },
          fixed: { width: 0.24, height: 0.18, depth: 0.12 },
        },
      },
    ),
  );
  assert.deepEqual(symbolic.errors, []);
  assert.ok(literal.bounds !== null && symbolic.bounds !== null);
  assertNear(symbolic.bounds.size.x, literal.bounds.size.x, "symbolic width");
  assertNear(symbolic.bounds.size.y, literal.bounds.size.y, "symbolic height");
  assertNear(symbolic.bounds.size.z, literal.bounds.size.z, "symbolic depth");
});

test("block turns its ports with a rotated parent and mirrors across X", (): void => {
  const block = AutoMovieArchetypeBlock.part({
    matter: MATTER,
    width: 0.4,
    height: 0.2,
    depth: 0.1,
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
        block: AutoMovieArchetypePart.use(block),
      },
      joins: { mount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "mount"), AutoMovieArchetypePart.ref("block", "base")) },
      ports: { front: AutoMovieArchetypePart.ref("block", "front"), top: AutoMovieArchetypePart.ref("block", "top") },
    }),
  );
  assert.deepEqual(turned.errors, []);
  assertTriple(portDirection(turned, "front"), [1, 0, 0], "rotated front faces +X");
  assertTriple(turned.ports!.top!.xyz, [0, 0.2, 0], "rotated top keeps height");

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
        block: AutoMovieArchetypePart.use(block, { mirror: "x" }),
      },
      joins: { mount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "mount"), AutoMovieArchetypePart.ref("block", "base")) },
      ports: { left: AutoMovieArchetypePart.ref("block", "left") },
    }),
  );
  assert.deepEqual(mirrored.errors, []);
  assertTriple(mirrored.ports!.left!.xyz, [-0.2, 0.1, 0], "mirrored left port crosses X");
  assertTriple(portDirection(mirrored, "left"), [-1, 0, 0], "mirrored left faces -X");
});

test("block reports two independent faults in order and keeps its sound sibling", (): void => {
  const good = AutoMovieArchetypeBlock.part({
    matter: { material: "wood", weight: { type: "measured", kg: 1 } },
    width: 0.4,
    height: 0.2,
    depth: 0.1,
  });
  const bad = AutoMovieArchetypeBlock.part({
    matter: { material: "wood", weight: { type: "measured", kg: -1 } },
    width: -0.2,
    height: 0.2,
    depth: 0.1,
  });
  const assembly = AutoMovieArchetypePart.assemble({
    base: "good",
    uses: { good: AutoMovieArchetypePart.use(good), bad: AutoMovieArchetypePart.use(bad) },
    joins: { stack: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("good", "top"), AutoMovieArchetypePart.ref("bad", "base")) },
    ports: { base: AutoMovieArchetypePart.ref("good", "base") },
  });
  const result = readPartProducts(compiler, assembly);
  const faults = result.errors
    .filter(({ kind, path }) =>
      kind === "range" &&
      (path.endsWith("element.shape.width") || path.endsWith("element.weight.kg")))
    .map(({ kind, path, reason, value }) => ({
      kind,
      field: path.endsWith("element.shape.width") ? "element.shape.width" : "element.weight.kg",
      reason,
      value,
    }));
  assert.deepEqual(faults.map(({ kind, field }) => [kind, field]), [
    ["range", "element.shape.width"],
    ["range", "element.weight.kg"],
  ]);
  assert.match(faults[0]!.reason, /Expected a positive width/);
  assert.equal(faults[1]!.value, -1);
  assert.ok(result.weight !== null && Math.abs(result.weight.mass - 1) <= 1e-9);
});
