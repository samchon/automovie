import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartLeaf } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeChain, AutoMovieArchetypePart } from "../../index";
import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";

const frame = { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } as const;
const mount = { frame, accepts: "both" } as const;
const link = {
  part: AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.02, height: 0.02, depth: 0.1 },
      material: "wood", weight: { type: "measured", kg: 0.1 },
    },
    ports: { base: mount, tip: { ...mount, frame: { ...frame, xyz: [0, 0, 0.1] } } },
  }),
  demand: { mount: "base" },
  joint: { type: "hinge", range: [-45, 45] },
  tip: "tip",
} as const;

const slideLeaf: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
  element: {
    shape: { type: "box", width: 0.02, height: 0.02, depth: 0.02 },
    material: "wood", weight: { type: "measured", kg: 0.1 },
  },
  ports: { base: mount, tip: mount },
});

function slideLink(range: readonly [number, number], following?: boolean) {
  return {
    part: slideLeaf,
    demand: { mount: "base" },
    joint: { type: "slide" as const, range },
    ...(following ? { follows: { leader: "first", ratio: 1 } } : {}),
    tip: "tip",
  };
}

test("chain arm keeps each link's own rest turn", () => {
  const limb = AutoMovieArchetypeChain.arm({
    base: "root", body: AutoMovieArchetypePart.frame({ socket: mount }), socket: "socket",
    links: { first: link, second: link, third: link },
  });
  readPart(limb, (part) => {
    const tip = part.port("tip", { first: 30 }).at;
    assert.ok(Math.abs(tip[0] - 0.15) < 1e-9);
    assert.ok(Math.abs(tip[2] - 0.15 * Math.sqrt(3)) < 1e-9);
    part.refuses({ first: -46 }, { second: 46 }, { third: -46 });
    part.port("tip", { first: -45, second: 45 });
  });
  refusePart(AutoMovieArchetypeChain.arm({
    base: "root", body: AutoMovieArchetypePart.frame({ socket: mount }), socket: "socket",
    links: { first: link, second: { ...link, demand: { mount: "missing" } } },
  }), /missing/);
});

test("chain arm follows and strokes slides along its links", () => {
  const arm = AutoMovieArchetypeChain.arm({
    base: "root", body: AutoMovieArchetypePart.frame({ socket: mount }), socket: "socket",
    links: {
      first: slideLink([0, 0.3]),
      second: slideLink([0, 0.3], true),
      third: { ...slideLink([0, 0.3], true), follows: { leader: "second", ratio: 1 } },
    },
  });
  readPart(arm, (part) => {
    const rest = part.port("tip").at;
    const moved = part.port("tip", { first: 0.1 }).at;
    assert.ok(Math.abs(moved[1] - rest[1] - 0.3) < 1e-9);
  });
  const plain = AutoMovieArchetypeChain.arm({
    base: "root", body: AutoMovieArchetypePart.frame({ socket: mount }), socket: "socket",
    links: { first: slideLink([0, 0.3]), second: slideLink([0, 0.3]), third: slideLink([0, 0.3]) },
  });
  readPart(plain, (part) => {
    const rest = part.port("tip").at;
    const moved = part.port("tip", { first: 0.1 }).at;
    assert.ok(Math.abs(moved[1] - rest[1] - 0.1) < 1e-9);
  });

  const strokes = AutoMovieArchetypeChain.arm({
    base: "root", body: AutoMovieArchetypePart.frame({ socket: mount }), socket: "socket",
    links: {
      first: slideLink([0, 0.3]),
      second: { ...slideLink([0, 0.2]), follows: { leader: "first", stroke: true as const } },
      third: { ...slideLink([0, 0.1]), follows: { leader: "first", stroke: true as const } },
    },
  });
  readPart(strokes, (part) => {
    const rest = part.port("tip").at;
    const moved = part.port("tip", { first: 0.15 }).at;
    assert.ok(Math.abs(moved[1] - rest[1] - 0.3) < 1e-9);
  });
});

test("chain link places root and tip hinges on common directions", () => {
  const bar = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.02, height: 0.3, depth: 0.02 },
      material: "wood", weight: { type: "measured", kg: 0.1 },
    },
    ports: {},
  });
  const hinged = (): IAutoMoviePartLeaf => AutoMovieArchetypeChain.link({
    part: bar, root: [0, 0, 0], tip: [0, 0.3, 0], about: [1, 0, 0], along: [0, 1, 0],
  });
  const chain = AutoMovieArchetypePart.assemble({
    base: "first",
    uses: { first: AutoMovieArchetypePart.use(hinged()), second: AutoMovieArchetypePart.use(hinged()) },
    joins: { bend: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("first", "tip"), AutoMovieArchetypePart.ref("second", "root"), [-180, 180]) },
    controls: { bend: { joint: "bend" } },
    ports: { tip: AutoMovieArchetypePart.ref("second", "tip") },
  });
  readPart(chain, (part) => {
    part.stands("tip", [0, 0.6, 0]);
    const at = part.port("tip", { bend: 90 }).at;
    assert.ok(Math.abs(at[0]) < 1e-9);
    assert.ok(Math.abs(at[1] - 0.3) < 1e-9);
    assert.ok(Math.abs(at[2] - 0.3) < 1e-9);
  });

  const axial = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.02, height: 0.3, depth: 0.02 },
      material: "wood", weight: { type: "measured", kg: 0.1 },
    },
    ports: {
      base: mount,
      top: { ...mount, frame: { ...frame, xyz: [0, 0.3, 0] } },
    },
  });
  const turn = AutoMovieArchetypePart.assemble({
    base: "first",
    uses: { first: AutoMovieArchetypePart.use(axial), second: AutoMovieArchetypePart.use(axial) },
    joins: { spin: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("first", "top"), AutoMovieArchetypePart.ref("second", "base"), [-180, 180]) },
    controls: { spin: { joint: "spin" } },
    ports: { tip: AutoMovieArchetypePart.ref("second", "top") },
  });
  readPart(turn, (part) => {
    for (const spin of [0, 90, 180]) {
      const at = part.port("tip", { spin }).at;
      assert.ok(Math.abs(at[0]) < 1e-9);
      assert.ok(Math.abs(at[1] - 0.6) < 1e-9);
      assert.ok(Math.abs(at[2]) < 1e-9);
    }
  });
});

test("chain growth keeps its branches when one mount is missing", () => {
  const root = { base: "stem", body: AutoMovieArchetypePart.frame({ socket: mount }) };
  const branch = { ...link, at: AutoMovieArchetypePart.ref("stem", "socket"), publish: { ports: { fork: "tip" } } };
  const twig = { ...link, at: AutoMovieArchetypePart.ref("branch", "tip"), publish: { ports: { bud: "tip" } } };
  const compiler = new AutoMovieCompiler();
  try {
    const missing = readPartProducts(compiler, AutoMovieArchetypeChain.growth(root, {
      branch, twig: { ...twig, demand: { mount: "missing" } },
    }));
    assert.ok(missing.errors.length >= 1);
    assert.ok(missing.errors.some(({ reason }) => reason.includes("missing")), JSON.stringify(missing.errors));
    assert.ok(missing.ports?.fork);

    const kept = readPartProducts(compiler, AutoMovieArchetypeChain.growth(root, { branch }));
    assert.deepEqual(kept.errors, []);
    assert.ok(kept.ports?.fork);
  } finally {
    compiler.close();
  }
});

test("chain growth follows its parent and publishes only the fitted tips", () => {
  const root = { base: "stem", body: AutoMovieArchetypePart.frame({ socket: mount }) };
  const branch = { ...link, at: AutoMovieArchetypePart.ref("stem", "socket"), publish: { ports: { fork: "tip" } } };
  const twig = { ...link, at: AutoMovieArchetypePart.ref("branch", "tip"), publish: { ports: { bud: "tip" } } };
  readPart(AutoMovieArchetypeChain.growth(root, { branch, twig }), (tree) => {
    tree.stands("fork", [0, 0, 0.1]);
    tree.stands("bud", [0, 0, 0.2]);
    tree.shifts("bud", { branch: 30 }, [0.1, 0, 0.1 * Math.sqrt(3) - 0.2]);
    tree.shifts("fork", { twig: -45 }, [0, 0, 0]);
    tree.refuses({ twig: 46 });
  });
  const bare = AutoMovieArchetypeChain.growth(root, { branch });
  assert.equal(bare.ports?.bud, undefined);
  readPart(bare, (tree) => {
    tree.stands("fork", [0, 0, 0.1]);
    tree.omits("twig");
  });
  refusePart(AutoMovieArchetypeChain.growth(root, {
    branch, twig: { ...twig, demand: { mount: "missing" } },
  }), /missing/);
  refusePart(AutoMovieArchetypeChain.growth(root, {
    branch, twig: { ...twig, publish: branch.publish },
  }), /fork/);
});

test("chain bodyPlan follows one limb by another and locks it by choice", () => {
  const sideMount = (x: number) => ({
    frame: { ...frame, xyz: [x, 0, 0] as const },
    accepts: "both" as const,
  });
  const body = AutoMovieArchetypePart.frame({ left: sideMount(0.2), right: sideMount(-0.2) });
  const plan = AutoMovieArchetypeChain.bodyPlan({
    base: "torso", body,
    limb: {
      part: link.part,
      demand: link.demand,
      joinName: "limb",
      publish: { ports: { foot: "tip" } },
      joint: { type: "hinge", range: [-45, 45] },
      follows: { leader: "limb-left", ratio: -1 },
      locks: { axis: "mode", moving: "moving", fixed: "fixed" },
    },
    places: {
      left: { at: AutoMovieArchetypePart.ref("torso", "left"), side: "left" },
      right: { at: AutoMovieArchetypePart.ref("torso", "right"), side: "right" },
    },
  });
  const draw = (mode: "moving" | "fixed") => ({
    family: "chain-plan",
    units: {},
    choices: { mode: { value: mode, options: { moving: {}, fixed: {} } } },
  });
  const compiler = new AutoMovieCompiler();
  try {
    const moving = readPartProducts(compiler, AutoMovieArchetypePart.use(plan.part, { draw: draw("moving") }));
    assert.deepEqual(moving.errors, []);
    assert.ok(moving.controls?.["limb-left"] !== undefined);
    assert.ok(moving.controls?.["limb-right"] !== undefined);
    const turned = readPartProducts(compiler, AutoMovieArchetypePart.use(plan.part, { draw: draw("moving") }), { "limb-left": 30 });
    assert.deepEqual(turned.errors, []);
    const left = turned.ports?.["foot-left"]?.xyz;
    const right = turned.ports?.["foot-right"]?.xyz;
    assert.ok(left && right);
    assert.ok(Math.abs(left[0] - 0.25) < 1e-9);
    assert.ok(Math.abs(left[2] - 0.1 * Math.sqrt(3) / 2) < 1e-9);
    assert.ok(Math.abs(right[0] + 0.25) < 1e-9);
    assert.ok(Math.abs(right[2] - 0.1 * Math.sqrt(3) / 2) < 1e-9);

    const fixed = readPartProducts(compiler, AutoMovieArchetypePart.use(plan.part, { draw: draw("fixed") }));
    assert.deepEqual(fixed.errors, []);
    assert.equal(fixed.controls?.["limb-left"], undefined);
    assert.equal(fixed.controls?.["limb-right"], undefined);
    assert.deepEqual(fixed.ports?.["foot-left"]?.xyz, [0.2, 0, 0.1]);
    assert.deepEqual(fixed.ports?.["foot-right"]?.xyz, [-0.2, 0, 0.1]);
  } finally {
    compiler.close();
  }
});

test("chain bodyPlan builds eight keyed legs from one definition", () => {
  for (const count of [4, 8]) {
    const keys = Array.from({ length: count }, (_, i) => "leg[" + i + "]");
    const { part, limbs } = AutoMovieArchetypeChain.bodyPlan({
      base: "torso", body: AutoMovieArchetypePart.frame(Object.fromEntries(keys.map((key) => [key, mount]))),
      limb: link,
      places: Object.fromEntries(keys.map((key, index) => [key, {
        at: AutoMovieArchetypePart.ref("torso", key), side: index % 2 ? "left" : "right",
      }])),
    });
    assert.deepEqual(part.uses["limb"]!.copies, keys.map((key) => ({ key })));
    for (const key of keys) {
      const join = part.joins["limb-" + key]!;
      assert.deepEqual(join.from, { use: "torso", name: key });
      assert.deepEqual(join.to, { use: "limb", name: "base", key });
    }
    assert.equal(limbs["leg[3]"]!.side, "left");
    assert.equal(limbs["leg[2]"]!.side, "right");
    assert.ok(part.controls?.[limbs["leg[3]"]!.joint]);
    readPart(part, (body) => assert.ok(Math.abs(body.weigh().mass - 0.1 * count) < 1e-9));
  }
});

test("chain bodyPlan keeps a fixed limb's join and leaves an unoccupied socket free", () => {
  const plan = {
    base: "torso",
    body: AutoMovieArchetypePart.frame({ left: mount, right: mount }),
    limb: { part: link.part, demand: link.demand, joinName: "leg", publish: { ports: { foot: "tip" } } },
    places: { left: { at: AutoMovieArchetypePart.ref("torso", "left"), side: "left" } },
  };
  const { part, limbs } = AutoMovieArchetypeChain.bodyPlan(plan);
  assert.equal(limbs.right, undefined);
  assert.ok(part.joins[limbs.left!.joint]);
  readPart(part, (body) => {
    body.stands("foot-left", [0, 0, 0.1]);
    body.omits("leg-left", "leg-right");
    assert.ok(Math.abs(body.weigh().mass - 0.1) < 1e-9);
  });
  refusePart(AutoMovieArchetypeChain.bodyPlan({
    ...plan, limb: { ...plan.limb, demand: { mount: "missing" } },
  }).part, /missing/);
});

test("chain bodyPlan retains a reordered limb's socket, side, control and published tip", () => {
  const body = AutoMovieArchetypePart.frame({
    left: { ...mount, frame: { ...frame, xyz: [0.2, 0, 0] } },
    right: { ...mount, frame: { ...frame, xyz: [-0.2, 0, 0] } },
  });
  const front = { at: AutoMovieArchetypePart.ref("torso", "right"), side: "right" };
  const back = { at: AutoMovieArchetypePart.ref("torso", "left"), side: "left" };
  for (const places of [{ front, back }, { back, front }]) {
    const { part, limbs } = AutoMovieArchetypeChain.bodyPlan({
      base: "torso", body, places,
      limb: { ...link, joinName: "hip", publish: { ports: { foot: "tip" } } },
    });
    assert.deepEqual(limbs, {
      front: { side: "right", joint: "hip-front" },
      back: { side: "left", joint: "hip-back" },
    });
    readPart(part, (animal) => {
      animal.stands("foot-front", [-0.2, 0, 0.1]);
      animal.stands("foot-back", [0.2, 0, 0.1]);
      animal.shifts("foot-front", { "hip-back": 30 }, [0, 0, 0]);
      animal.shifts("foot-back", { "hip-back": 30 }, [0.05, 0, 0.05 * Math.sqrt(3) - 0.1]);
    });
  }
});
