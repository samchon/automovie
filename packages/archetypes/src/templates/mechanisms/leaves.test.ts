import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryModel } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPart } from "../../internal/test/archetypes/readPart";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeLeaves } from "./AutoMovieArchetypeLeaves";

const identity = { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } as const;
const mount = { frame: identity, accepts: "both" } as const;
const mountAt = (x: number, y: number = 0) => ({
  frame: { xyz: [x, y, 0] as const, xyzw: [0, 0, 0, 1] as const },
  accepts: "both" as const,
});

function hingedLeaf(width: number = 0.4) {
  return AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width, height: 0.1, depth: 0.04 },
      material: "wood",
      weight: { type: "measured", kg: 0.5 },
    },
    ports: {
      socket: {
        frame: { xyz: [-width / 2, 0, 0], xyzw: [0, 0, 0, 1] },
        accepts: "base",
      },
      tip: {
        frame: { xyz: [width / 2, 0, 0], xyzw: [0, 0, 0, 1] },
        accepts: "support",
      },
    },
  });
}

test("leaves keep unrelated fillings and their own contacts", () => {
  const frame = identity;
  for (const [name, shape, kg] of [
    ["screen", { type: "box", width: 0.05, height: 0.1, depth: 0.12 }, 0.5],
    ["wardrobe", { type: "sphere", radius: 0.03 }, 0.35],
    ["book", { type: "tube", stations: [{ y: 0, outer: 0.03 }, { y: 0.1, outer: 0.02 }] }, 0.2],
  ] as const) {
    const filling = AutoMovieArchetypePart.leaf({
      element: { shape, material: "wood", weight: { type: "measured", kg } },
      ports: { root: mount },
      sites: { [name]: { frame, surface: { type: "point" } } },
    });
    const slot = {
      part: filling, demand: { mount: "root" }, at: AutoMovieArchetypePart.ref("base", "socket"),
      publish: { sites: { touch: name } },
    };
    const part = AutoMovieArchetypeLeaves.part({
      base: "base", body: AutoMovieArchetypePart.frame({ socket: mount }),
      leaves: { page: { ...slot, swing: [-15, 90] } },
    });
    readPart(part, (product) => {
      assert.equal(product.weigh().mass, kg);
      assert.ok(product.sites().includes("touch"), name);
      product.refuses({ page: 91 });
    });
  }
});

test("leaves follower with ratio -1 mirrors the leader and a posed leaf stays independent", () => {
  const build = (following: boolean) => AutoMovieArchetypeLeaves.part({
    base: "body",
    body: AutoMovieArchetypePart.frame({ left: mountAt(0.4), right: mountAt(-0.4) }),
    leaves: {
      left: {
        part: hingedLeaf(), demand: { mount: "socket" }, at: AutoMovieArchetypePart.ref("body", "left"),
        swing: [-90, 90], publish: { ports: { leaderTip: "tip" } },
      },
      right: {
        part: hingedLeaf(), demand: { mount: "socket" }, at: AutoMovieArchetypePart.ref("body", "right"),
        swing: [-90, 90], publish: { ports: { followerTip: "tip" } },
        ...(following ? { follows: { leader: "left", ratio: -1 } } : {}),
      },
    },
  });
  readPart(build(true), (part) => {
    assertNear(part.follows("right", "left", 30), -30, "right leaf follower");
    const half = 0.4 * Math.cos(Math.PI / 6);
    const side = 0.4 * Math.sin(Math.PI / 6);
    assertTriple(part.port("leaderTip", { left: 30 }).at, [0.4 + half, 0, -side], "leader tip");
    assertTriple(part.port("followerTip", { left: 30 }).at, [-0.4 + half, 0, side], "follower tip");
  });
  readPart(build(false), (part) => {
    assertTriple(part.port("leaderTip", { right: -30 }).at, [0.8, 0, 0], "posed leader");
    assertTriple(part.port("followerTip", { right: -30 }).at, [-0.4 + 0.4 * Math.cos(Math.PI / 6), 0, 0.2], "posed follower");
  });
});

test("leaves follower with true stroke takes half the leader way", () => {
  const pair = AutoMovieArchetypeLeaves.part({
    base: "body",
    body: AutoMovieArchetypePart.frame({ leader: mountAt(0), follower: mountAt(0.5) }),
    leaves: {
      leader: {
        part: hingedLeaf(), demand: { mount: "socket" }, at: AutoMovieArchetypePart.ref("body", "leader"),
        swing: [0, 90], publish: { ports: { leaderTip: "tip" } },
      },
      follower: {
        part: hingedLeaf(), demand: { mount: "socket" }, at: AutoMovieArchetypePart.ref("body", "follower"),
        swing: [0, 45], follows: { leader: "leader", stroke: true },
        publish: { ports: { followerTip: "tip" } },
      },
    },
  });
  readPart(pair, (part) => {
    assertNear(part.follows("follower", "leader", 60), 30, "stroke follower");
  });
});

test("leaves copied followers swing with copy a while only a is free", () => {
  const part = AutoMovieArchetypeLeaves.part({
    base: "body",
    body: AutoMovieArchetypePart.frame({ p0: mountAt(0), p1: mountAt(0.5), p2: mountAt(-0.5) }),
    leaves: {
      pages: {
        part: hingedLeaf(), demand: { mount: "socket" },
        at: { copies: { a: AutoMovieArchetypePart.ref("body", "p0"), b: AutoMovieArchetypePart.ref("body", "p1"), c: AutoMovieArchetypePart.ref("body", "p2") } },
        swing: [-90, 90], follows: { leader: "pages-a", ratio: 1 },
        publish: { ports: { tip: "tip" } },
      },
    },
  });
  readPart(part, (reading) => {
    assertNear(reading.follows("pages-b", "pages-a", 20), 20, "copy b");
    assertNear(reading.follows("pages-c", "pages-a", 20), 20, "copy c");
    const moved = reading.port("tip-a", { "pages-a": 20 }).at;
    const rest = reading.port("tip-a").at;
    assert.ok(Math.hypot(moved[0] - rest[0], moved[2] - rest[2]) > 0.1, "copy a is free");
    reading.rejectsDrive({ "pages-b": 10 }, { "pages-c": 10 });
  });
});

test("leaves locks remove one leaf control and coupling under the fixed option", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const locked = AutoMovieArchetypeLeaves.part({
      base: "body",
      body: AutoMovieArchetypePart.frame({ cover: mountAt(0), sibling: mountAt(0.5) }),
      leaves: {
        cover: {
          part: hingedLeaf(), demand: { mount: "socket" }, at: AutoMovieArchetypePart.ref("body", "cover"),
          joinName: "cover", swing: [0, 90],
          follows: { leader: "sibling", ratio: 1 },
          locks: { axis: "cover", moving: "on", fixed: "off" },
          publish: { ports: { coverTip: "tip" } },
        },
        sibling: {
          part: hingedLeaf(), demand: { mount: "socket" }, at: AutoMovieArchetypePart.ref("body", "sibling"),
          swing: [0, 45], publish: { ports: { siblingTip: "tip" } },
        },
      },
    });
    const use = (option: "on" | "off") => AutoMovieArchetypePart.use(locked, {
      draw: {
        family: "leaves-lock", units: {},
        choices: { cover: { value: option, options: { on: {}, off: {} } } },
      },
    });
    const moving = readPartProducts(compiler, use("on"));
    assert.deepEqual(moving.errors, []);
    assert.equal(moving.controls?.cover, 0);
    assert.equal(moving.controls?.sibling, 0);
    assert.ok((moving.couplings ?? []).some((row) => "id" in row && row.id === "coverFollows"));
    assert.deepEqual(moving.ports?.coverTip?.xyz, [0.4, 0, 0]);

    const fixed = readPartProducts(compiler, use("off"));
    assert.deepEqual(fixed.errors, []);
    assert.equal(fixed.controls?.cover, undefined);
    assert.equal(fixed.controls?.sibling, 0);
    assert.ok(!(fixed.couplings ?? []).some((row) => "id" in row && row.id === "coverFollows"));
    assert.deepEqual(fixed.ports?.coverTip?.xyz, [0.4, 0, 0]);
  } finally {
    compiler.close();
  }
});

test("leaves guide keeps a second bearing on the axis and names a displaced one", () => {
  const leaf = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.2, height: 2, depth: 0.04 },
      material: "wood", weight: { type: "measured", kg: 1 },
    },
    ports: { socket: mount, guide: { frame: { xyz: [0, 1, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" } },
  });
  const build = (guideX: number) => AutoMovieArchetypeLeaves.part({
    base: "body",
    body: AutoMovieArchetypePart.frame({
      hinge: mountAt(0),
      guide: { frame: { xyz: [guideX, 1, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
    }),
    leaves: {
      leaf: {
        part: leaf, demand: { mount: "socket" }, at: AutoMovieArchetypePart.ref("body", "hinge"), swing: [0, 90],
        guide: { on: AutoMovieArchetypePart.ref("body", "guide"), port: "guide", gap: 0.001 },
      },
    },
  });
  const good = AutoMovieGeometryModel.assemblePart({ id: "leaf-guide-good", root: AutoMovieArchetypePart.use(build(0)) });
  assert.equal(good.success, true);
  const badPart = build(0.01);
  assert.equal(badPart.joins.leaf?.type, "hinge");
  const bad = AutoMovieGeometryModel.assemblePart({ id: "leaf-guide-bad", root: AutoMovieArchetypePart.use(badPart) });
  assert.equal(bad.success, false);
  assert.ok(bad.errors.some(({ kind, segments }) =>
    kind === "range" && segments.includes("guides") && segments.includes("gap")), JSON.stringify(bad.errors));
});

test("leaves missing mount reports its slot and keeps the sibling", () => {
  const part = AutoMovieArchetypeLeaves.part({
    base: "body",
    body: AutoMovieArchetypePart.frame({ good: mountAt(0), bad: mountAt(0.5) }),
    leaves: {
      good: {
        part: hingedLeaf(), demand: { mount: "socket" }, at: AutoMovieArchetypePart.ref("body", "good"),
        swing: [-45, 45], publish: { ports: { tip: "tip" } },
      },
      bad: {
        part: hingedLeaf(), demand: { mount: "missing" }, at: AutoMovieArchetypePart.ref("body", "bad"),
        swing: [-45, 45],
      },
    },
  });
  const result = AutoMovieGeometryModel.assemblePart({ id: "leaves-missing", root: AutoMovieArchetypePart.use(part) });
  assert.equal(result.success, false);
  assert.ok(result.errors.some(({ kind, segments, value }) =>
    kind === "reference" && segments.includes("bad") && segments.includes("slot") && value === "missing"));
  assert.ok(result.value?.model.parts.some(({ id }) => id.startsWith("good:")));
});
