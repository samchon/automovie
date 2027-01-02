import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartFrameOnly,
  IAutoMoviePartImport,
  IAutoMoviePartLeaf,
  IAutoMoviePartMount,
  IAutoMoviePartPort,
  IAutoMoviePartSeamPolicy,
  IAutoMoviePartUse,
  IAutoMovieSuppliedModel,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeDraw } from "./AutoMovieArchetypeDraw";
import { AutoMovieArchetypePart } from "./AutoMovieArchetypePart";

type Expression = IAutoMovieModelDeclaration.IExpression<string>;

function port(
  x: number,
  y: number,
  z: number,
  accepts: IAutoMoviePartPort["accepts"] = "both",
): IAutoMoviePartPort {
  return { frame: { xyz: [x, y, z], xyzw: [0, 0, 0, 1] }, accepts };
}

function box(
  width: Expression = 0.1,
  ports: Readonly<Record<string, IAutoMoviePartPort>> = { base: port(0, 0, 0, "base") },
): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width, height: 0.1, depth: 0.1 },
      material: "wood",
      weight: { type: "measured", kg: 1 },
    },
    ports,
  });
}

const STILL = { x: 0, y: 0, z: 0, w: 1 } as const;
const SUPPLIED_SOURCE: IAutoMovieSuppliedModel = {
  type: "supplied-model",
  id: "fixture-source",
  source: {
    type: "rig",
    entity: {
      root: { id: "root", frame: { position: { x: 0, y: 0, z: 0 }, rotation: STILL } },
      joints: [],
      bodies: [],
      sites: [],
    },
  },
};

test("part constructors keep ordinary declarations, slots, coats, mounts and grounds unchanged", () => {
  const leaf = box(0.2, {
    base: port(0, 0, 0, "base"),
    tip: port(0.1, 0, 0, "support"),
  });
  assert.equal(leaf.type, "leaf");
  assert.deepEqual(leaf.element.shape, { type: "box", width: 0.2, height: 0.1, depth: 0.1 });

  const sites: NonNullable<IAutoMoviePartFrameOnly["sites"]> = {
    grip: {
      frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
      surface: { type: "point" },
    },
  };
  assert.deepEqual(AutoMovieArchetypePart.frame(leaf.ports, sites), {
    type: "frame",
    ports: leaf.ports,
    sites,
  });
  assert.deepEqual(AutoMovieArchetypePart.frame(leaf.ports), { type: "frame", ports: leaf.ports });

  const supplied: IAutoMoviePartImport = AutoMovieArchetypePart.supplied({
    source: SUPPLIED_SOURCE,
    ports: { base: { ...port(0, 0, 0, "base"), link: "root" } },
  });
  assert.equal(supplied.type, "import");
  assert.deepEqual(supplied.source, SUPPLIED_SOURCE);

  const use = AutoMovieArchetypePart.use(leaf, {
    seed: 7,
    detail: "high",
    coats: { ".": AutoMovieArchetypePart.coat("#112233"), child: AutoMovieArchetypePart.coat({ color: "#445566", roughness: 0.4 }) },
  });
  assert.deepEqual(use.part, leaf);
  assert.equal(use.seed, 7);
  assert.equal(use.detail, "high");
  assert.deepEqual(use.coats, {
    ".": { color: "#112233" },
    child: { color: "#445566", roughness: 0.4 },
  });
  assert.deepEqual(AutoMovieArchetypePart.coat("#abcdef"), { color: "#abcdef" });
  assert.deepEqual(AutoMovieArchetypePart.coat({ opacity: 0.5, metallic: 0.25 }), {
    opacity: 0.5,
    metallic: 0.25,
  });
  assert.deepEqual(AutoMovieArchetypePart.coat(""), { color: "" });

  const slot = AutoMovieArchetypePart.slot({
    demand: {
      mount: "base",
      sites: { grip: { surface: "line" } },
      maxSize: { x: 0.4 },
    },
    names: { ports: { base: "root" }, sites: { grip: "handle" } },
  });
  assert.deepEqual(slot.names, { ports: { base: "root" }, sites: { grip: "handle" } });
  assert.deepEqual(AutoMovieArchetypePart.slot(), {});

  const mountInput: IAutoMoviePartMount = {
    wearer: { type: "reference", target: "part-model", id: "carrier" },
    target: "site",
    id: "back",
    frame: { type: "turns", xyz: [0, 0, 0], turns: [] },
    clear: { parts: ["body"], toward: [0, 1, 0], gap: 0.002 },
  };
  assert.deepEqual(AutoMovieArchetypePart.attach(mountInput), mountInput);
  const badGap: IAutoMoviePartMount = {
    ...mountInput,
    clear: { parts: ["body"], toward: [0, 1, 0], gap: -0.002 },
  };
  assert.deepEqual(AutoMovieArchetypePart.attach(badGap), badGap);

  assert.deepEqual(
    AutoMovieArchetypePart.ground({ stands: true, origin: { part: null, align: { y: "min" } } }),
    { stands: true, origin: { part: null, align: { y: "min" } } },
  );
  assert.deepEqual(AutoMovieArchetypePart.ground(), {});
  assert.deepEqual(AutoMovieArchetypePart.ground({ stands: ["missing"] }), { stands: ["missing"] });

  const sourcePorts = { base: port(0, 0, 0, "base") };
  const hinge = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("rail", "pivot"), AutoMovieArchetypePart.ref("arm", "base"), [-90, 90], {
    home: 0,
    drive: "passive",
    when: { axis: "mode", option: "moving" },
  });
  assert.deepEqual(hinge, {
    type: "hinge",
    from: { use: "rail", name: "pivot" },
    to: { use: "arm", name: "base" },
    range: [-90, 90],
    home: 0,
    drive: "passive",
    when: { axis: "mode", option: "moving" },
  });
  const slide = AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("rail", "track"), AutoMovieArchetypePart.ref("arm", "base"), [0, 0.5], {
    home: 0.2,
  });
  assert.deepEqual(slide, {
    type: "slide",
    from: { use: "rail", name: "track" },
    to: { use: "arm", name: "base" },
    range: [0, 0.5],
    home: 0.2,
  });

  const ball = AutoMovieArchetypePart.ball(AutoMovieArchetypePart.ref("rail", "socket"), AutoMovieArchetypePart.ref("arm", "base"), {
    axis: { x: 0, y: 1, z: 0 },
    side: { x: 1, y: 0, z: 0 },
    x: { range: { least: -45, most: 45 }, rest: 0 },
    y: { range: { least: -45, most: 45 }, rest: 0 },
    twist: { range: { least: -90, most: 90 }, rest: 0 },
  });
  assert.equal(ball.type, "ball");
  assert.deepEqual(ball.from, { use: "rail", name: "socket" });
  assert.deepEqual(ball.axis, { x: 0, y: 1, z: 0 });
  assert.deepEqual(ball.twist.range, { least: -90, most: 90 });

  const policy: IAutoMoviePartSeamPolicy = { continuity: "G1", distance: 0, angle: 1 };
  const seam = AutoMovieArchetypePart.seam(AutoMovieArchetypePart.ref("lower", "join"), AutoMovieArchetypePart.ref("upper", "join"), policy, {
    when: { axis: "joint", option: "sealed" },
  });
  assert.deepEqual(seam, {
    a: { use: "lower", name: "join" },
    b: { use: "upper", name: "join" },
    policy,
    when: { axis: "joint", option: "sealed" },
  });

  const fixed = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("base", "root"), AutoMovieArchetypePart.ref("child", "base"), {
    when: { axis: "kind", option: "solid" },
  });
  assert.deepEqual(fixed, {
    type: "fixed",
    from: { use: "base", name: "root" },
    to: { use: "child", name: "base" },
    when: { axis: "kind", option: "solid" },
  });

  const root = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({ root: sourcePorts.base }));
  assert.equal(root.part.type, "frame");
  const location = { file: "fixture.ts", line: 1, column: 2 };
  assert.deepEqual(AutoMovieArchetypePart.model("fixture", root, location), {
    type: "part-model",
    id: "fixture",
    root,
    location,
  });
  assert.deepEqual(AutoMovieArchetypePart.model("plain", root), { type: "part-model", id: "plain", root });
});

test("part declarations compile symbolic sizes, rotated joints, mirrored uses and repeated courses", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const width: Expression = { dimension: "half" };
    const block = AutoMovieArchetypePart.leaf({
      element: {
        shape: {
          type: "box",
          width: { operator: "*", left: 2, right: width },
          height: 0.2,
          depth: 0.1,
        },
        material: "wood",
        weight: { type: "measured", kg: 1 },
      },
      ports: {
        base: port(0, 0, 0, "base"),
        tip: port(0.1, 0.1, 0, "support"),
      },
    });
    const fixedAssembly = AutoMovieArchetypePart.assemble({
      base: "frame",
      uses: {
        frame: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({ mount: port(0, 0, 0, "support") })),
        block: AutoMovieArchetypePart.use(block),
      },
      joins: { mount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "mount"), AutoMovieArchetypePart.ref("block", "base")) },
      ports: { tip: AutoMovieArchetypePart.ref("block", "tip") },
    });
    const symbolic = readPartProducts(compiler, AutoMovieArchetypePart.use(fixedAssembly, {
      draw: AutoMovieArchetypeDraw.draw<"half">({
        family: "symbolic-assembly",
        units: { half: "m" },
        fixed: { half: 0.15 },
      }),
    }));
    assert.deepEqual(symbolic.errors, []);
    assert.ok(symbolic.bounds !== null);
    assert.ok(nclose(symbolic.bounds.size.x, 0.3, 1e-12));
    assert.ok(nclose(symbolic.weight?.mass ?? Number.NaN, 1, 1e-12));
    assert.ok(nclose(symbolic.ports?.tip?.xyz[0] ?? Number.NaN, 0.1, 1e-12));

    const arm = box(0.1, {
      base: port(0, 0, 0, "base"),
      tip: port(0.2, 0, 0, "support"),
    });
    const rail = box(0.1, {
      pivot: port(0, 0, 0, "support"),
      track: port(0, 0, 0, "support"),
      socket: port(0, 0, 0, "support"),
    });
    const hinged = AutoMovieArchetypePart.assemble({
      base: "rail",
      uses: { rail: AutoMovieArchetypePart.use(rail), arm: AutoMovieArchetypePart.use(arm) },
      joins: { turn: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("rail", "pivot"), AutoMovieArchetypePart.ref("arm", "base"), [-180, 180]) },
      ports: { tip: AutoMovieArchetypePart.ref("arm", "tip") },
      controls: { turn: { joint: "turn" } },
    });
    const rest = readPartProducts(compiler, hinged);
    assert.deepEqual(rest.errors, []);
    assert.deepEqual(rest.ports?.tip?.xyz, [0.2, 0, 0]);
    const turned = readPartProducts(compiler, hinged, { turn: 90 });
    assert.deepEqual(turned.errors, []);
    assert.ok(nclose(turned.ports?.tip?.xyz[0] ?? Number.NaN, 0, 1e-9));
    assert.ok(nclose(turned.ports?.tip?.xyz[2] ?? Number.NaN, -0.2, 1e-9));

    const sliding = AutoMovieArchetypePart.assemble({
      base: "rail",
      uses: { rail: AutoMovieArchetypePart.use(rail), arm: AutoMovieArchetypePart.use(arm) },
      joins: { lift: AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("rail", "track"), AutoMovieArchetypePart.ref("arm", "base"), [0, 0.5]) },
      ports: { tip: AutoMovieArchetypePart.ref("arm", "tip") },
      controls: { lift: { joint: "lift" } },
    });
    const lifted = readPartProducts(compiler, sliding, { lift: 0.3 });
    assert.deepEqual(lifted.errors, []);
    assert.ok(nclose(lifted.ports?.tip?.xyz[1] ?? Number.NaN, 0.3, 1e-9));

    const swivelled = AutoMovieArchetypePart.assemble({
      base: "rail",
      uses: { rail: AutoMovieArchetypePart.use(rail), arm: AutoMovieArchetypePart.use(arm) },
      joins: {
        swivel: AutoMovieArchetypePart.ball(AutoMovieArchetypePart.ref("rail", "socket"), AutoMovieArchetypePart.ref("arm", "base"), {
          axis: { x: 0, y: 1, z: 0 },
          side: { x: 1, y: 0, z: 0 },
          x: { range: { least: -45, most: 45 }, rest: 0 },
          y: { range: { least: -45, most: 45 }, rest: 0 },
          twist: { range: { least: -90, most: 90 }, rest: 0 },
        }),
      },
      ports: { tip: AutoMovieArchetypePart.ref("arm", "tip") },
      controls: { swivelX: { joint: "swivel", axis: "x" } },
    });
    const swivelRest = readPartProducts(compiler, swivelled);
    assert.deepEqual(swivelRest.errors, []);
    assert.equal(swivelRest.controls?.swivelX, 0);

    const marked = box(0.1, {
      base: port(0, 0, 0, "base"),
      tip: port(0.2, 0, 0, "support"),
    });
    const mirrored = AutoMovieArchetypePart.assemble({
      base: "root",
      uses: {
        root: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({ root: port(0, 0, 0, "support") })),
        flipped: AutoMovieArchetypePart.use(marked, { mirror: "x" }),
      },
      joins: { mount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "root"), AutoMovieArchetypePart.ref("flipped", "base")) },
      ports: { tip: AutoMovieArchetypePart.ref("flipped", "tip") },
    });
    const reflected = readPartProducts(compiler, mirrored);
    assert.deepEqual(reflected.errors, []);
    assert.ok(nclose(reflected.ports?.tip?.xyz[0] ?? Number.NaN, -0.2, 1e-12));
    assert.ok(nclose(reflected.ports?.tip?.xyz[1] ?? Number.NaN, 0, 1e-12));

    const repeatedAssembly = AutoMovieArchetypePart.assemble({
      base: "root",
      uses: {
        root: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({ root: port(0, 0, 0, "support") })),
        markers: AutoMovieArchetypePart.repeat(AutoMovieArchetypePart.use(marked), [
          {
            key: "turned",
            frame: { type: "turns", xyz: [0, 0, 0], turns: [{ axis: "y", degrees: 90 }] },
          },
          { key: "west", frame: { xyz: [-0.5, 0, 0], xyzw: [0, 0, 0, 1] } },
        ]),
      },
      joins: {},
      ports: {
        turned: AutoMovieArchetypePart.ref("markers", "tip", "turned"),
        west: AutoMovieArchetypePart.ref("markers", "tip", "west"),
      },
    });
    const repeated = readPartProducts(compiler, repeatedAssembly);
    assert.deepEqual(repeated.errors, []);
    assert.ok(nclose(repeated.ports?.turned?.xyz[2] ?? Number.NaN, -0.2, 1e-9));
    assert.ok(nclose(repeated.ports?.west?.xyz[0] ?? Number.NaN, -0.3, 1e-12));

    const coursed = AutoMovieArchetypePart.assemble({
      base: "root",
      uses: {
        root: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({ root: port(0, 0, 0, "base") })),
        posts: AutoMovieArchetypePart.course(AutoMovieArchetypePart.use(marked), {
          shape: { type: "line", along: "x", align: "center" },
          count: 2,
          spacing: 0.4,
          keys: ["west", "east"],
        }),
      },
      joins: {},
    });
    const line = readPartProducts(compiler, coursed);
    assert.deepEqual(line.errors, []);
    assert.ok(line.bounds !== null);
    assert.ok(nclose(line.bounds.size.x, 0.5, 1e-12));
  } finally {
    compiler.close();
  }
});

test("part operations pass faulty authored values unchanged for compiler findings", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const negative = box(-0.1);
    assert.deepEqual(negative.element.shape, {
      type: "box",
      width: -0.1,
      height: 0.1,
      depth: 0.1,
    });
    const negativeResult = readPartProducts(compiler, negative);
    assert.ok(negativeResult.errors.some(({ kind, path, value }) =>
      kind === "range" && path.includes("width") && value === -0.1), JSON.stringify(negativeResult.errors));

    const post = box(0.04, { base: port(0, 0, 0, "base") });
    const fractional = AutoMovieArchetypePart.assemble({
      base: "root",
      uses: {
        root: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({ root: port(0, 0, 0, "base") })),
        posts: AutoMovieArchetypePart.course(AutoMovieArchetypePart.use(post), {
          shape: { type: "line", along: "x", align: "center" },
          count: 2.5,
          least: 1,
          spacing: 0.4,
        }),
      },
      joins: {},
    });
    const fractionalResult = readPartProducts(compiler, fractional);
    assert.ok(fractionalResult.errors.some(({ kind, path, value, reason }) =>
      kind === "range" && path.endsWith("uses.posts.course") && value === 2.5 && reason.includes("whole number")), JSON.stringify(fractionalResult.errors));

    const lineCourse: NonNullable<IAutoMoviePartUse["course"]> = {
      shape: { type: "line", along: "x", align: "center" },
      count: 2,
      spacing: 0.4,
      keys: ["west", "east"],
    };
    for (const copies of [[], [{ key: "third" }]]) {
      const both = AutoMovieArchetypePart.repeat(AutoMovieArchetypePart.course(AutoMovieArchetypePart.use(post), lineCourse), copies);
      assert.deepEqual(both.course, lineCourse);
      assert.deepEqual(both.copies, copies);
      const rack = AutoMovieArchetypePart.assemble({
        base: "rail",
        uses: {
          rail: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({ root: port(0, 0, 0, "base") })),
          posts: both,
        },
        joins: {},
      });
      const result = compiler.model.compile(AutoMovieArchetypePart.model("rack", AutoMovieArchetypePart.use(rack)));
      assert.ok(!result.success);
      assert.ok(result.errors.some((error) =>
        error.domain === "compiler" &&
        error.kind === "conflict" &&
        error.segments.slice(-3).join(".") === "uses.posts.course" &&
        error.value === "posts"), JSON.stringify(result.errors));
    }
  } finally {
    compiler.close();
  }
});

test("a reused filling retains ordered maps and aligns only at its receiving port", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const filling = box(0.2, { old: port(2, 0, 0), current: port(0.25, 0, 0) });
    const original = AutoMovieArchetypePart.slot({
      demand: { mount: "plug", maxSize: { x: { dimension: "limit" } } },
      names: { ports: { plug: "old" } },
    });
    const retained = AutoMovieArchetypePart.slot(original, { mount: "current" });
    assert.deepEqual(retained.prior, [original]);
    const reused = AutoMovieArchetypePart.slot(retained, { mount: "current" });
    assert.deepEqual(reused.prior, [original, { demand: retained.demand, names: original.names }]);
    const load = (limit: number, previous = "old", chain = false) => AutoMovieArchetypePart.assemble({
      base: "frame",
      draw: { family: "receiver", units: { limit: "m" }, fixed: { limit } },
      uses: {
        frame: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({ support: port(1, 0, 0, "support") })),
        block: AutoMovieArchetypePart.use(filling, {
          draw: { family: "shadow", units: { limit: "m" }, fixed: { limit: 10 } },
          slot: chain ? reused : {
            ...retained,
            prior: [{ demand: original.demand!, names: { ports: { plug: previous } } }],
            names: { ports: { plug: "current" } },
          },
        }),
      },
      joins: { placed: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "support"), AutoMovieArchetypePart.ref("block", "current")) },
    });
    const before = readPartProducts(compiler, load(0.21));
    assert.deepEqual(before.errors, []);
    assert.ok(Math.abs(before.bounds!.min.x - 0.65) < 1e-9);
    const chained = readPartProducts(compiler, load(0.21, "old", true));
    assert.deepEqual(chained.errors, []);
    assert.deepEqual(chained.bounds, before.bounds);
    const narrow = readPartProducts(compiler, load(0.19, "old", true));
    assert.ok(narrow.errors.some(({ path }) => path.includes("maxSize")));
    assert.ok(narrow.errors.every(({ kind }) => kind !== "reference"));
    assert.deepEqual(readPartProducts(compiler, load(0.21, "old", true)), chained);
    assert.deepEqual(readPartProducts(compiler, load(0.21)), before);
    const bad = readPartProducts(compiler, load(0.19, "lost"));
    assert.ok(bad.errors.some(({ kind }) => kind === "reference"));
    assert.ok(bad.errors.some(({ path }) => path.includes("maxSize")));
    assert.deepEqual(readPartProducts(compiler, load(0.19, "lost")).errors, bad.errors);
    assert.deepEqual(readPartProducts(compiler, load(0.21)).bounds, before.bounds);
    assert.equal(original.prior, undefined);
    assert.deepEqual(original.names, { ports: { plug: "old" } });
  } finally {
    compiler.close();
  }
});

test("a use draw replaces the assembly draw and its bindings together", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const part = AutoMovieArchetypePart.assemble({
      base: "block",
      uses: { block: AutoMovieArchetypePart.use(box({ dimension: "width" })) },
      joins: {},
      draw: { family: "stock", units: { width: "m" }, fixed: { width: 0.1 } },
      bindings: { width: 0.3 },
    });
    for (const [thing, expected] of [
      [part, 0.3],
      [AutoMovieArchetypePart.use(part, { bindings: { width: 0.4 } }), 0.4],
      [AutoMovieArchetypePart.use(part, { draw: { family: "replacement", units: { width: "m" }, fixed: { width: 0.5 } } }), 0.5],
      [part, 0.3],
    ] as const) {
      const product = readPartProducts(compiler, thing);
      assert.deepEqual(product.errors, []);
      assert.ok(Math.abs(product.bounds!.size.x - expected) < 1e-12);
    }
  } finally {
    compiler.close();
  }
});
