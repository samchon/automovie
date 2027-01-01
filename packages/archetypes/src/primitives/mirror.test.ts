import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieModelDraw,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
  IAutoMovieRigSymmetry,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import {
  AutoMovieArchetypeLocalFrame,
  AutoMovieArchetypePart,
} from "./index";
import { readPartProducts } from "../internal/test/part-changes/readPartProducts";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function identityPort(
  x: number,
  accepts: IAutoMoviePartPort["accepts"],
): IAutoMoviePartPort {
  return { frame: { xyz: [x, 0, 0], xyzw: [0, 0, 0, 1] }, accepts };
}

function acrossPort(
  x: number,
  accepts: IAutoMoviePartPort["accepts"],
): IAutoMoviePartPort {
  return {
    frame: { type: "turns", xyz: [x, 0, 0], turns: [{ axis: "z", degrees: -90 }] },
    accepts,
  };
}

function hingedPart(
  joints: readonly (readonly [name: string, x: number, axis: "up" | "across"])[],
  symmetry: AutoMovieArchetypeLocalFrame.Symmetry,
): IAutoMoviePartAssembly {
  const mounts: Record<string, IAutoMoviePartPort> = {};
  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAxis> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  for (const [index, [name, x, axis]] of joints.entries()) {
    const mount = axis === "up" ? identityPort : acrossPort;
    mounts[`mount${index}`] = mount(x, "support");
    uses[`part${index}`] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        shape: { type: "sphere", radius: 0.05 },
        material: "wood",
        weight: { type: "measured", kg: 1 },
      },
      ports: { base: mount(0, "base") },
    }));
    joins[name] = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("frame", `mount${index}`), AutoMovieArchetypePart.ref(`part${index}`, "base"), [-360, 360]);
    controls[name] = { joint: name };
  }
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: { frame: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(mounts)), ...uses },
    joins,
    controls,
    rig: { symmetries: [symmetry] },
  });
}

function channelPart(symmetry: AutoMovieArchetypeLocalFrame.Symmetry): IAutoMoviePartAssembly {
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses: {
      body: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
        element: {
          shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 },
          material: "wood",
          weight: { type: "measured", kg: 1 },
        },
        ports: { base: identityPort(0, "base") },
      })),
    },
    joins: {},
    rig: {
      channels: [
        { id: "leftWheel", unit: "deg", range: { least: -360, most: 360 }, rest: 0 },
        { id: "rightWheel", unit: "deg", range: { least: -360, most: 360 }, rest: 0 },
        { id: "leftPedal", unit: "deg", range: { least: -360, most: 360 }, rest: 0 },
        { id: "rightPedal", unit: "deg", range: { least: -360, most: 360 }, rest: 0 },
      ],
      symmetries: [symmetry],
    },
  });
}

function image(symmetry: IAutoMovieRigSymmetry, of: string, value: number): number {
  const law = symmetry.values.find(({ coordinate }) => coordinate.of === of);
  return law === undefined ? value : value * law.factor + law.offset;
}

function lawOf(symmetry: IAutoMovieRigSymmetry, of: string): { factor: number; offset: number } {
  const law = symmetry.values.find(({ coordinate }) => coordinate.of === of);
  assert.ok(law, of);
  return { factor: law.factor, offset: law.offset };
}

function readSymmetry(part: IAutoMoviePartAssembly, draw?: IAutoMovieModelDraw): IAutoMovieRigSymmetry {
  const thing = draw === undefined ? part : AutoMovieArchetypePart.use(part, { draw });
  const result = readPartProducts(compiler, thing);
  assert.deepEqual(result.errors, []);
  const symmetry = result.symmetries?.[0];
  assert.ok(symmetry);
  return symmetry;
}

test("mirror maps opposed wheels both ways across its plane", () => {
  const symmetry = AutoMovieArchetypeLocalFrame.mirrorSides({
    id: "mirror",
    across: "x",
    pairs: [["leftWheel", "rightWheel"]],
    opposed: ["leftWheel"],
  });
  const read = readSymmetry(hingedPart([["leftWheel", 0.5, "up"], ["rightWheel", -0.5, "up"]], symmetry));
  assert.equal(image(read, "leftWheel", 30), -30);
  assert.equal(image(read, "rightWheel", -30), 30);
  assert.deepEqual(lawOf(read, "leftWheel"), { factor: -1, offset: 0 });
  assert.deepEqual(lawOf(read, "rightWheel"), { factor: -1, offset: 0 });
  assert.ok(read.parts.some(({ from, to }) => from === "leftWheel" && to === "rightWheel"));
  assert.ok(read.parts.some(({ from, to }) => from === "rightWheel" && to === "leftWheel"));

  const control = readPartProducts(compiler, hingedPart(
    [["leftWheel", 0.5, "up"], ["rightWheel", -0.5, "up"]],
    AutoMovieArchetypeLocalFrame.mirrorSides({ id: "mirror", across: "x", pairs: [["leftWheel", "rightWheel"]] }),
  ));
  const plain = control.symmetries?.[0];
  assert.ok(plain);
  assert.equal(image(plain, "leftWheel", 30), 30);
  assert.equal(plain.values.length, 0);
});

test("mirror offsets pedals both ways and combines with opposed", () => {
  const pedals = readSymmetry(hingedPart(
    [["leftPedal", 0.2, "across"], ["rightPedal", -0.2, "across"]],
    AutoMovieArchetypeLocalFrame.mirrorSides({
      id: "mirror",
      across: "x",
      pairs: [["leftPedal", "rightPedal"]],
      offsets: { leftPedal: 180 },
    }),
  ));
  assert.deepEqual(lawOf(pedals, "leftPedal"), { factor: 1, offset: 180 });
  assert.deepEqual(lawOf(pedals, "rightPedal"), { factor: 1, offset: -180 });
  assert.equal(image(pedals, "rightPedal", image(pedals, "leftPedal", 30)), 30);

  const both = readSymmetry(hingedPart(
    [["leftWheel", 0.5, "up"], ["rightWheel", -0.5, "up"]],
    AutoMovieArchetypeLocalFrame.mirrorSides({
      id: "mirror",
      across: "x",
      pairs: [["leftWheel", "rightWheel"]],
      opposed: ["leftWheel"],
      offsets: { leftWheel: 10 },
    }),
  ));
  assert.equal(image(both, "leftWheel", 30), -20);
  assert.equal(image(both, "rightWheel", -20), 30);
  assert.deepEqual(lawOf(both, "leftWheel"), { factor: -1, offset: 10 });
  assert.deepEqual(lawOf(both, "rightWheel"), { factor: -1, offset: 10 });
});

test("mirror conditions filter one coordinate pair and keep the other", () => {
  const mirror = AutoMovieArchetypeLocalFrame.mirrorSides({
    id: "mirror",
    across: "x",
    pairs: [["leftWheel", "rightWheel"], ["leftPedal", "rightPedal"]],
    opposed: ["leftWheel", "leftPedal"],
    conditions: {
      leftWheel: { operator: ">", left: { dimension: "show" }, right: 0 },
    },
  });
  const draw = (show: number): IAutoMovieModelDraw => ({
    family: "mirror-condition",
    units: { show: "" },
    fixed: { show },
  });
  const off = readSymmetry(channelPart(mirror), draw(0));
  assert.deepEqual(off.values.map(({ coordinate }) => coordinate.of).sort(), ["leftPedal", "rightPedal"]);
  assert.equal(image(off, "leftPedal", 30), -30);
  assert.equal(image(off, "rightPedal", -30), 30);
  const on = readSymmetry(channelPart(mirror), draw(1));
  assert.deepEqual(on.values.map(({ coordinate }) => coordinate.of).sort(), [
    "leftPedal", "leftWheel", "rightPedal", "rightWheel",
  ]);
  assert.equal(image(on, "leftWheel", 30), -30);
  assert.equal(image(on, "rightWheel", -30), 30);
});

test("mirror reports a missing name and keeps the other pair", () => {
  const result = readPartProducts(compiler, hingedPart(
    [["leftWheel", 0.5, "up"], ["rightWheel", -0.5, "up"]],
    AutoMovieArchetypeLocalFrame.mirrorSides({
      id: "mirror",
      across: "x",
      pairs: [["leftWheel", "rightWheel"], ["leftGhost", "rightGhost"]],
      opposed: ["leftWheel"],
    }),
  ));
  assert.ok(result.errors.length > 0);
  assert.ok(result.errors.every(({ kind }) => kind === "reference"));
  const symmetry = result.symmetries?.[0];
  assert.ok(symmetry);
  assert.ok(symmetry.parts.some(({ from, to }) => from === "leftWheel" && to === "rightWheel"));
  assert.ok(symmetry.parts.some(({ from, to }) => from === "rightWheel" && to === "leftWheel"));
  assert.equal(symmetry.parts.some(({ from }) => from === "leftGhost"), false);
});

test("mirror combines an opposed left coordinate with a shift supplied on the right only", () => {
  const result = readSymmetry(hingedPart(
    [["leftWheel", 0.5, "up"], ["rightWheel", -0.5, "up"]],
    AutoMovieArchetypeLocalFrame.mirrorSides({
      id: "mirror", across: "x", pairs: [["leftWheel", "rightWheel"]],
      opposed: ["leftWheel"], offsets: { rightWheel: 12 },
    }),
  ));
  assert.equal(image(result, "leftWheel", 30), -18);
  assert.equal(image(result, "rightWheel", -18), 30);
  assert.equal(result.values.length, 2);
});
