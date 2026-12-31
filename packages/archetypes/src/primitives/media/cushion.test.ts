import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartYield,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypeDraw, AutoMovieArchetypePart } from "../assembly";
import { AutoMovieArchetypeCushion } from "./index";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";

type Quaternion = readonly [number, number, number, number];

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

const MATTER = {
  material: "foam",
  color: "#808080",
  roughness: 0.8,
  weight: { type: "measured" as const, kg: 1.2 },
} as const;

const SQUEEZE: Extract<IAutoMoviePartYield, { readonly type: "squeeze" }> = {
  type: "squeeze",
  area: 0.03,
  readings: [
    { load: 50, depth: 0.02 },
    { load: 120, depth: 0.05 },
  ],
  greatest: 0.08,
  source: "ISO 2439",
};

function nearQuaternion(
  actual: { readonly x: number; readonly y: number; readonly z: number; readonly w: number },
  expected: Quaternion,
  what: string,
): void {
  const dot =
    actual.x * expected[0] +
    actual.y * expected[1] +
    actual.z * expected[2] +
    actual.w * expected[3];
  assert.ok(
    Math.abs(Math.abs(dot) - 1) < 1e-9,
    `${what}: [${actual.x}, ${actual.y}, ${actual.z}, ${actual.w}] is not [${expected.join(", ")}]`,
  );
}

test("cushion compiles its readings, base port, contacts, mass and bounds", () => {
  const cushion = AutoMovieArchetypeCushion.part({
    matter: MATTER,
    width: 0.5,
    height: 0.1,
    depth: 0.4,
    round: 0.2,
    yields: SQUEEZE,
  });
  const result = readPartProducts(compiler, cushion);
  assert.deepEqual(result.errors, []);

  const yields = Object.values(result.yields ?? {});
  assert.equal(yields.length, 1);
  assert.deepEqual(yields[0], SQUEEZE);

  assert.ok(Math.abs((result.weight?.mass ?? 0) - 1.2) < 1e-9, "cushion mass");
  assert.ok(result.bounds, "cushion bounds");
  assertTriple(
    [result.bounds.size.x, result.bounds.size.y, result.bounds.size.z],
    [0.5, 0.1, 0.4],
    "cushion extents",
    1e-6,
  );

  assertTriple(result.ports?.base?.xyz ?? [0, 0, 0], [0, -0.05, 0], "cushion base");
  assert.deepEqual(result.ports?.base?.xyzw, [0, 0, 0, 1]);

  const sites = result.sites ?? [];
  assert.deepEqual(sites.map(({ id }) => id).sort(), ["rest", "top"]);
  const rest = sites.find(({ id }) => id === "rest");
  const top = sites.find(({ id }) => id === "top");
  assert.ok(rest, "rest site");
  assert.ok(top, "top site");
  assertTriple(
    [rest.frame.translation.x, rest.frame.translation.y, rest.frame.translation.z],
    [0, -0.05, 0],
    "rest site",
  );
  nearQuaternion(rest.frame.rotation, [1, 0, 0, 0], "rest site facing down");
  assertTriple(
    [top.frame.translation.x, top.frame.translation.y, top.frame.translation.z],
    [0, 0.05, 0],
    "top site",
  );
  nearQuaternion(top.frame.rotation, [0, 0, 0, 1], "top site facing up");
  assert.equal(rest.surface?.type, "patch");
  assert.equal(top.surface?.type, "patch");
});

test("cushion reports a reading out of order at that reading", () => {
  const cushion = AutoMovieArchetypeCushion.part({
    matter: MATTER,
    width: 0.5,
    height: 0.1,
    depth: 0.4,
    round: 0.2,
    yields: {
      ...SQUEEZE,
      readings: [
        { load: 120, depth: 0.02 },
        { load: 50, depth: 0.05 },
      ],
    },
  });
  const result = readPartProducts(compiler, cushion);
  const fault = result.errors.find(({ path }) => path.endsWith("yields.readings[1].load"));
  assert.ok(fault, JSON.stringify(result.errors));
  assert.equal(result.errors.length, 1);
  assert.equal(fault.kind, "range");
  assert.equal(fault.value, 50);
  assert.ok(
    result.masses !== null && Object.keys(result.masses).length > 0,
    "invalid reading keeps the cushion compiled",
  );
});

test("cushion resolves symbolic sizes and follows mirrored and rotated uses", () => {
  const width: IAutoMovieModelDeclaration.IExpression<string> = { dimension: "width" };
  const cushion = AutoMovieArchetypeCushion.part({
    matter: MATTER,
    width,
    height: 0.1,
    depth: 0.4,
    round: 0.2,
    yields: SQUEEZE,
  });
  const symbolic = readPartProducts(
    compiler,
    AutoMovieArchetypePart.use(cushion, {
      draw: AutoMovieArchetypeDraw.draw<"width">({
        family: "cushion-symbolic",
        units: { width: "m" },
        fixed: { width: 0.5 },
      }),
    }),
  );
  assert.deepEqual(symbolic.errors, []);
  assert.ok(symbolic.bounds);
  assert.ok(Math.abs(symbolic.bounds.size.x - 0.5) < 1e-9);

  const mirrored = readPartProducts(
    compiler,
    AutoMovieArchetypePart.assemble({
      base: "cushion",
      uses: { cushion: AutoMovieArchetypePart.use(AutoMovieArchetypeCushion.part({
        matter: MATTER,
        width: 0.5,
        height: 0.1,
        depth: 0.4,
        round: 0.2,
        yields: SQUEEZE,
      }), { mirror: "y" }) },
      joins: {},
      ports: { base: AutoMovieArchetypePart.ref("cushion", "base") },
    }),
  );
  assert.deepEqual(mirrored.errors, []);
  assertTriple(mirrored.ports?.base?.xyz ?? [0, 0, 0], [0, 0.05, 0], "mirrored cushion base");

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
        cushion: AutoMovieArchetypePart.use(AutoMovieArchetypeCushion.part({
          matter: MATTER,
          width: 0.5,
          height: 0.1,
          depth: 0.4,
          round: 0.2,
          yields: SQUEEZE,
        })),
      },
      joins: { cushion: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "mount"), AutoMovieArchetypePart.ref("cushion", "base")) },
      ports: { base: AutoMovieArchetypePart.ref("cushion", "base") },
    }),
  );
  assert.deepEqual(rotated.errors, []);
  assertTriple(rotated.ports?.base?.xyz ?? [0, 0, 0], [0, 0, 0], "rotated cushion base");
  const baseRotation = rotated.ports?.base?.xyzw;
  assert.ok(baseRotation);
  for (const [actual, expected] of [
    [baseRotation[0], 0],
    [baseRotation[1], 0],
    [baseRotation[2], Math.SQRT1_2],
    [baseRotation[3], Math.SQRT1_2],
  ] as const) {
    assert.ok(Math.abs(actual - expected) < 1e-9, `rotated cushion base: ${baseRotation.join(", ")}`);
  }
});
