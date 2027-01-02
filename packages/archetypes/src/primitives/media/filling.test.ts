import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieModel,
  IAutoMovieModelDeclaration,
  IAutoMovieModelProducts,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeBar } from "../shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeBlock } from "../shapes/AutoMovieArchetypeBlock";
import { AutoMovieArchetypeCase } from "../shapes/AutoMovieArchetypeCase";
import { AutoMovieArchetypeHoop } from "../shapes/AutoMovieArchetypeHoop";
import { AutoMovieArchetypeTurned } from "../shapes/AutoMovieArchetypeTurned";
import { AutoMovieArchetypeMatter } from "../physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeDraw, AutoMovieArchetypePart } from "../assembly";
import { AutoMovieArchetypeFilling } from "./index";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";

const LOOK = { color: "#4a90d9", roughness: 0.2 } as const;

function roomBox() {
  return { type: "box", width: 0.1, height: 0.2, depth: 0.1 } as const;
}

function sceneOf(compiler: AutoMovieCompiler): IAutoMovieModel {
  return requireArchetypeFixture(compiler.model.product(
    { type: "reference", target: "part-model", id: "thing" } as const,
    { type: "scene" },
  ));
}

function fillsOf(compiler: AutoMovieCompiler): readonly IAutoMovieModelProducts.IFill[] {
  return requireArchetypeFixture(compiler.model.product(
    { type: "reference", target: "part-model", id: "thing" } as const,
    { type: "fills" },
  ));
}

function massAtShare(fill: IAutoMovieModelProducts.IFill, share: number): number {
  const full = fill.rows.find((row) => row.share === 1)!;
  return full.mass.mass * share;
}


function assertBoxRows(fill: IAutoMovieModelProducts.IFill, density: number): void {
  const volume = 0.1 * 0.2 * 0.1;
  for (const row of fill.rows) {
    if (row.share === 0) {
      assert.equal(row.mass.mass, 0);
      continue;
    }
    assert.ok(Math.abs(row.mass.mass - density * volume * row.share) < 1e-9,
      `share ${row.share}: ${row.mass.mass}`);
    const expectedCentre = -0.1 + 0.1 * row.share;
    assert.ok(Math.abs(row.mass.centerOfMass.y - expectedCentre) < 1e-9,
      `share ${row.share}: ${row.mass.centerOfMass.y}`);
  }
}

test("filling half a 0.1 by 0.2 by 0.1 room at 1000 density weighs 1 and stands 0.1 high", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const filling = AutoMovieArchetypeFilling.part({
      room: roomBox(),
      level: { share: 0.5 },
      density: 1000,
      look: LOOK,
    });
    const result = readPartProducts(compiler, filling);
    assert.deepEqual(result.errors, []);
    assert.equal(Object.keys(result.solids ?? {}).length, 0);
    assert.ok(result.bounds);
    assert.ok(Math.abs(result.bounds.size.x - 0.1) < 1e-12);
    assert.ok(Math.abs(result.bounds.size.y - 0.2) < 1e-12);
    assert.ok(Math.abs(result.bounds.size.z - 0.1) < 1e-12);
    assert.deepEqual(result.ports?.base?.xyz, [0, -0.1, 0]);
    assert.deepEqual(result.ports?.base?.xyzw, [0, 0, 0, 1]);
    assert.deepEqual(result.controls, { filling: 0 });
    const channels = result.rig?.channels ?? [];
    assert.deepEqual(
      channels.map(({ id, unit, range, rest }) => ({ id, unit, range, rest })),
      [{ id: "filling", unit: "share", range: { least: -1, most: 1 }, rest: 0 }],
    );

    const fills = fillsOf(compiler);
    assert.equal(fills.length, 1);
    const fill = fills[0]!;
    assert.equal(fill.share, 0.5);
    assert.deepEqual(fill.channels.map(({ id, factor }) => ({ id, factor })), [
      { id: "filling", factor: 1 },
    ]);
    assertBoxRows(fill, 1000);
    assert.ok(Math.abs(massAtShare(fill, 0.5) - 1) < 1e-9);
    assert.ok(Math.abs(massAtShare(fill, 1) - 2) < 1e-9);
    assert.ok(Math.abs(0.2 * fill.share - 0.1) < 1e-12);
  } finally {
    compiler.close();
  }
});

test("filling converts a rest depth of 0.05 to a quarter share weighing 0.5", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const filling = AutoMovieArchetypeFilling.part({
      room: roomBox(),
      level: { depth: 0.05 },
      density: 1000,
      look: LOOK,
    });
    const result = readPartProducts(compiler, filling);
    assert.deepEqual(result.errors, []);
    const fills = fillsOf(compiler);
    assert.equal(fills.length, 1);
    const fill = fills[0]!;
    assert.ok(Math.abs(fill.share - 0.25) < 1e-12);
    assertBoxRows(fill, 1000);
    assert.ok(Math.abs(massAtShare(fill, fill.share) - 0.5) < 1e-12);
    assert.ok(Math.abs(0.2 * fill.share - 0.05) < 1e-12);
  } finally {
    compiler.close();
  }
});

test("filling states its resting mass instead of a density", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const filling = AutoMovieArchetypeFilling.part({
      room: roomBox(),
      level: { share: 0.5 },
      mass: 1.5,
      look: LOOK,
    });
    const result = readPartProducts(compiler, filling);
    assert.deepEqual(result.errors, []);
    const fills = fillsOf(compiler);
    assert.equal(fills.length, 1);
    const fill = fills[0]!;
    assert.equal(fill.share, 0.5);
    assert.ok(Math.abs(massAtShare(fill, 0.5) - 1.5) < 1e-12);
    assert.ok(Math.abs(massAtShare(fill, 1) - 3) < 1e-12);
  } finally {
    compiler.close();
  }
});

test("filling driven from half share fills at 0.5 and empties at -0.5", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const filling = AutoMovieArchetypeFilling.part({
      room: roomBox(),
      level: { share: 0.5 },
      density: 1000,
      look: LOOK,
    });
    const result = readPartProducts(compiler, filling);
    assert.deepEqual(result.errors, []);
    const scene = sceneOf(compiler);
    const output = scene.outputs?.find(({ to }) => to.type === "fill");
    assert.ok(output && output.to.type === "fill");
    const fillOutput = output.to;
    assert.equal(fillOutput.share, 0.5);
    assert.equal(output.factor, 1);
    assert.equal(output.channel, "filling");
    const channel = result.rig?.channels?.find(({ id }) => id === "filling");
    assert.ok(channel);
    assert.equal(channel.rest, 0);
    assert.deepEqual(channel.range, { least: -1, most: 1 });

    const fills = fillsOf(compiler);
    const fill = fills[0]!;
    assertBoxRows(fill, 1000);
    const shareAt = (control: number) => fillOutput.share + output.factor * control;
    assert.equal(shareAt(0.5), 1);
    assert.equal(shareAt(-0.5), 0);
    assert.ok(Math.abs(massAtShare(fill, shareAt(0.5)) - 2) < 1e-9);
    assert.equal(massAtShare(fill, shareAt(-0.5)), 0);
  } finally {
    compiler.close();
  }
});

test("filling joins by base with its lowest point on the floor of an open case", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const filling = AutoMovieArchetypeFilling.part({
      room: roomBox(),
      level: { share: 0.5 },
      density: 1000,
      look: LOOK,
    });
    const single = readPartProducts(compiler, filling);
    assert.deepEqual(single.errors, []);
    assert.ok(single.bounds && single.ports?.base);
    assert.ok(Math.abs(single.ports.base.xyz[1] - single.bounds.min.y) < 1e-12);

    const container = {
      ...AutoMovieArchetypeCase.open({
        matter: AutoMovieArchetypeMatter.shared("oak"),
        width: 0.3,
        height: 0.2,
        depth: 0.3,
        wall: 0.01,
        floor: 0.02,
      }),
      totalKg: 1,
    };
    const joined = AutoMovieArchetypePart.assemble({
      base: "case",
      uses: { case: AutoMovieArchetypePart.use(container), fill: AutoMovieArchetypePart.use(filling) },
      joins: { seat: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("case", "floor"), AutoMovieArchetypePart.ref("fill", "base")) },
      ports: { caseFloor: AutoMovieArchetypePart.ref("case", "floor"), fillBase: AutoMovieArchetypePart.ref("fill", "base") },
    });
    const result = readPartProducts(compiler, joined);
    assert.deepEqual(result.errors, []);
    const floor = result.ports?.caseFloor;
    const base = result.ports?.fillBase;
    assert.ok(floor && base);
    for (let i = 0; i < 3; ++i)
      assert.ok(Math.abs(base.xyz[i]! - floor.xyz[i]!) < 1e-12, `filling base[${i}]`);
    assert.deepEqual(base.xyzw, [0, 0, 0, 1]);
    assert.ok(Math.abs(floor.xyz[1] - 0.02) < 1e-12);
    assert.equal(Object.keys(result.solids ?? {}).some((id) => id.includes("fill")), false);
  } finally {
    compiler.close();
  }
});

test("filling builds a bird feeder from turned, bar, hoop and filling primitives", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const post = AutoMovieArchetypeBar.straight({
      matter: AutoMovieArchetypeMatter.weighed("steel"),
      length: 0.5,
      radius: 0.012,
    });
    const trough = AutoMovieArchetypeTurned.vessel({
      matter: AutoMovieArchetypeMatter.weighed("steel"),
      stations: [{ y: 0, radius: 0.08 }, { y: 0.12, radius: 0.06 }],
      wall: 0.003,
      floor: 0.005,
    });
    const hoop = AutoMovieArchetypeHoop.arc({
      matter: AutoMovieArchetypeMatter.weighed("steel"),
      radius: 0.09,
      tube: 0.004,
      from: 0,
      to: 180,
    });
    const feed = AutoMovieArchetypeFilling.part({
      room: { type: "box", width: 0.08, height: 0.06, depth: 0.08 },
      level: { share: 0.25 },
      density: 700,
      look: { color: "#c8a24a", roughness: 0.8 },
    });
    const feeder = AutoMovieArchetypePart.assemble({
      base: "post",
      uses: {
        post: AutoMovieArchetypePart.use(post),
        trough: AutoMovieArchetypePart.use(trough),
        hoop: AutoMovieArchetypePart.use(hoop),
        feed: AutoMovieArchetypePart.use(feed),
      },
      joins: {
        troughOnPost: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("post", "top"), AutoMovieArchetypePart.ref("trough", "base")),
        hoopOnTrough: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("trough", "rim"), AutoMovieArchetypePart.ref("hoop", "base")),
        feedInTrough: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("trough", "floor"), AutoMovieArchetypePart.ref("feed", "base")),
      },
    });
    const result = readPartProducts(compiler, feeder);
    assert.deepEqual(result.errors, []);
    const fills = fillsOf(compiler);
    assert.equal(fills.length, 1);
    assert.ok(Math.abs(fills[0]!.share - 0.25) < 1e-12);
  } finally {
    compiler.close();
  }
});

test("filling reports both independent faults in order and keeps its sound sibling", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const faulty = AutoMovieArchetypeFilling.part({
      room: roomBox(),
      level: { share: 0.5 },
      density: 1000,
      look: { ...LOOK, opacity: -1, roughness: -0.5 },
    });
    const sound = AutoMovieArchetypeBlock.part({
      matter: AutoMovieArchetypeMatter.weighed("oak"),
      width: 0.1,
      height: 0.1,
      depth: 0.1,
    });
    const composition = AutoMovieArchetypePart.assemble({
      base: "block",
      uses: { fill: AutoMovieArchetypePart.use(faulty), block: AutoMovieArchetypePart.use(sound) },
      joins: { fillOnBlock: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("block", "top"), AutoMovieArchetypePart.ref("fill", "base")) },
    });
    const result = readPartProducts(compiler, composition);
    const faults = result.errors
      .filter(({ path }) => path.endsWith("element.opacity") || path.endsWith("element.roughness"))
      .map(({ kind, path, value }) => ({
        kind,
        field: path.endsWith("element.opacity") ? "opacity" : "roughness",
        value,
      }));
    assert.deepEqual(faults, [
      { kind: "range", field: "opacity", value: -1 },
      { kind: "range", field: "roughness", value: -0.5 },
    ]);
    assert.ok(Object.entries(result.masses ?? {}).some(([id, mass]) =>
      id.includes("block") && Math.abs(mass - 0.75) < 1e-12));
  } finally {
    compiler.close();
  }
});

test("filling resolves symbolic dimensions and follows mirrored and rotated uses", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const width: IAutoMovieModelDeclaration.IExpression<string> = { dimension: "width" };
    const filling = AutoMovieArchetypeFilling.part({
      room: { type: "box", width, height: 0.2, depth: 0.1 },
      level: { share: 0.5 },
      density: 1000,
      look: LOOK,
    });
    const symbolic = readPartProducts(
      compiler,
      AutoMovieArchetypePart.use(filling, {
        draw: AutoMovieArchetypeDraw.draw<"width">({
          family: "filling-symbolic",
          units: { width: "m" },
          fixed: { width: 0.1 },
        }),
      }),
    );
    assert.deepEqual(symbolic.errors, []);
    assert.ok(symbolic.bounds);
    assert.ok(Math.abs(symbolic.bounds.size.x - 0.1) < 1e-12);

    const mirrored = readPartProducts(
      compiler,
      AutoMovieArchetypePart.assemble({
        base: "fill",
        uses: {
          fill: AutoMovieArchetypePart.use(
            AutoMovieArchetypeFilling.part({
              room: roomBox(),
              level: { share: 0.5 },
              density: 1000,
              look: LOOK,
            }),
            { mirror: "y" },
          ),
        },
        joins: {},
        ports: { base: AutoMovieArchetypePart.ref("fill", "base") },
      }),
    );
    assert.deepEqual(mirrored.errors, []);
    assert.deepEqual(mirrored.ports?.base?.xyz, [0, 0.1, 0]);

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
          fill: AutoMovieArchetypePart.use(AutoMovieArchetypeFilling.part({
            room: roomBox(),
            level: { share: 0.5 },
            density: 1000,
            look: LOOK,
          })),
        },
        joins: { fill: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "mount"), AutoMovieArchetypePart.ref("fill", "base")) },
        ports: { base: AutoMovieArchetypePart.ref("fill", "base") },
      }),
    );
    assert.deepEqual(rotated.errors, []);
    assert.ok(rotated.bounds);
    assert.ok(Math.abs(rotated.bounds.size.x - 0.2) < 1e-12);
    assert.ok(Math.abs(rotated.bounds.size.y - 0.1) < 1e-12);
  } finally {
    compiler.close();
  }
});
