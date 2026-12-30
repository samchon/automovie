import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeChain as Chain, AutoMovieArchetypePart as A } from "../index";
import { readPart } from "../internal/test/archetypes/readPart";
import { refusePart } from "../internal/test/archetypes/refusePart";

const frame = { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } as const;
const mount = { frame, accepts: "both" } as const;
const link = {
  part: A.leaf({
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

test("each link keeps its own rest turn", () => {
  const limb = Chain.arm({
    base: "root", body: A.frame({ socket: mount }), socket: "socket",
    links: { first: link, second: link, third: link },
  });
  readPart(limb, (part) => {
    const tip = part.port("tip", { first: 30 }).at;
    assert.ok(Math.abs(tip[0] - 0.15) < 1e-9);
    assert.ok(Math.abs(tip[2] - 0.15 * Math.sqrt(3)) < 1e-9);
    part.refuses({ first: -46 }, { second: 46 }, { third: -46 });
    part.port("tip", { first: -45, second: 45 });
  });
  refusePart(Chain.arm({
    base: "root", body: A.frame({ socket: mount }), socket: "socket",
    links: { first: link, second: { ...link, demand: { mount: "missing" } } },
  }), /missing/);
});

test("a branch follows its parent and publishes only the fitted tips", () => {
  const root = { base: "stem", body: A.frame({ socket: mount }) };
  const branch = { ...link, at: A.ref("stem", "socket"), publish: { ports: { fork: "tip" } } };
  const twig = { ...link, at: A.ref("branch", "tip"), publish: { ports: { bud: "tip" } } };
  readPart(Chain.growth(root, { branch, twig }), (tree) => {
    tree.stands("fork", [0, 0, 0.1]);
    tree.stands("bud", [0, 0, 0.2]);
    tree.shifts("bud", { branch: 30 }, [0.1, 0, 0.1 * Math.sqrt(3) - 0.2]);
    tree.shifts("fork", { twig: -45 }, [0, 0, 0]);
    tree.refuses({ twig: 46 });
  });
  const bare = Chain.growth(root, { branch });
  assert.equal(bare.ports?.bud, undefined);
  readPart(bare, (tree) => {
    tree.stands("fork", [0, 0, 0.1]);
    tree.omits("twig");
  });
  refusePart(Chain.growth(root, {
    branch, twig: { ...twig, demand: { mount: "missing" } },
  }), /missing/);
  refusePart(Chain.growth(root, {
    branch, twig: { ...twig, publish: branch.publish },
  }), /fork/);
});

test("eight keyed legs come from one definition", () => {
  for (const count of [4, 8]) {
    const keys = Array.from({ length: count }, (_, i) => "leg[" + i + "]");
    const { part, limbs } = Chain.bodyPlan({
      base: "torso", body: A.frame(Object.fromEntries(keys.map((key) => [key, mount]))),
      limb: link,
      places: Object.fromEntries(keys.map((key, index) => [key, {
        at: A.ref("torso", key), side: index % 2 ? "left" : "right",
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

test("a fixed limb keeps its join and leaves an unoccupied socket free of a copy", () => {
  const plan = {
    base: "torso",
    body: A.frame({ left: mount, right: mount }),
    limb: { part: link.part, demand: link.demand, joinName: "leg", publish: { ports: { foot: "tip" } } },
    places: { left: { at: A.ref("torso", "left"), side: "left" } },
  };
  const { part, limbs } = Chain.bodyPlan(plan);
  assert.equal(limbs.right, undefined);
  assert.ok(part.joins[limbs.left!.joint]);
  readPart(part, (body) => {
    body.stands("foot-left", [0, 0, 0.1]);
    body.omits("leg-left", "leg-right");
    assert.ok(Math.abs(body.weigh().mass - 0.1) < 1e-9);
  });
  refusePart(Chain.bodyPlan({
    ...plan, limb: { ...plan.limb, demand: { mount: "missing" } },
  }).part, /missing/);
});

test("a reordered limb retains its socket, side, control and published tip", () => {
  const body = A.frame({
    left: { ...mount, frame: { ...frame, xyz: [0.2, 0, 0] } },
    right: { ...mount, frame: { ...frame, xyz: [-0.2, 0, 0] } },
  });
  const front = { at: A.ref("torso", "right"), side: "right" };
  const back = { at: A.ref("torso", "left"), side: "left" };
  for (const places of [{ front, back }, { back, front }]) {
    const { part, limbs } = Chain.bodyPlan({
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
