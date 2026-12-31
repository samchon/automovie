import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartLeaf, IAutoMoviePartPort } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPart } from "../../internal/test/archetypes/readPart";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeTether } from "./AutoMovieArchetypeTether";

const IDENTITY: IAutoMoviePartPort["frame"] = { type: "turns", xyz: [0, 0, 0], turns: [] };

function loadLeaf(name = "load"): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.05, height: 0.05, depth: 0.05 },
      material: "steel",
      weight: { type: "measured", kg: 1 },
    },
    ports: { [name]: { frame: IDENTITY, accepts: "both" } },
  });
}

function carrier(anchor: IAutoMoviePartPort["frame"]): ReturnType<typeof AutoMovieArchetypePart.frame> {
  return AutoMovieArchetypePart.frame({
    base: { frame: IDENTITY, accepts: "both" },
    anchor: { frame: anchor, accepts: "support" },
  });
}

const DOWN: IAutoMoviePartPort["frame"] = {
  type: "facing",
  xyz: [0, 2, 0],
  out: [0, -1, 0],
  along: [1, 0, 0],
};
const ORIGIN: IAutoMoviePartPort["frame"] = {
  type: "facing",
  xyz: [0, 0, 0],
  out: [0, 1, 0],
  along: [1, 0, 0],
};

function tether(at: ReturnType<typeof AutoMovieArchetypePart.ref>, origin: typeof DOWN | typeof ORIGIN, extra: Partial<AutoMovieArchetypeTether.ILoad> = {}) {
  return AutoMovieArchetypeTether.part({
    base: "anchor",
    body: carrier(origin),
    publish: { ports: { base: AutoMovieArchetypePart.ref("anchor", "base") } },
    loads: {
      load: {
        part: loadLeaf(),
        demand: { mount: "load" },
        publish: { ports: { load: "load" } },
        at,
        to: [0, 0.5, 0],
        swing: [-180, 180],
        aim: [-90, 90],
        twist: [-180, 180],
        draw: { range: [0, 0.5], toward: "load" },
        line: { radius: 0.005, material: "steel", color: "#888888" },
        ...extra,
      },
    },
  });
}

test("tether swings aims twists and draws a load from its anchor", () => {
  const part = tether(AutoMovieArchetypePart.ref("anchor", "anchor"), DOWN);
  readPart(part, (view) => {
    const pose = (state: Readonly<Record<string, number>>) => view.port("load", state);
    assertTriple(pose({}).at, [0, 1.5, 0], "rest");
    assertTriple(pose({}).out, [0, -1, 0], "rest mount");
    assertTriple(pose({ loadAim: 90 }).at, [0, 2, -0.5], "aimed");
    assertTriple(pose({ loadAim: 90, loadSwing: 90 }).at, [0.5, 2, 0], "swung");
    assertTriple(pose({ loadDraw: 0.2 }).at, [0, 1.3, 0], "drawn");
    assertTriple(pose({ loadTwist: 90 }).at, [0, 1.5, 0], "twisted");
    view.refuses({ loadAim: 91 }, { loadDraw: 0.6 });
  });
  const reverse = tether(AutoMovieArchetypePart.ref("anchor", "anchor"), DOWN, {
    draw: { range: [0, 0.5], toward: "anchor" },
  });
  readPart(reverse, (view) => {
    assertTriple(view.port("load", { loadDraw: 0.2 }).at, [0, 1.7, 0], "anchor draw");
  });
});

test("tether line with from and through keeps the endpoint direction and length", () => {
  const part = AutoMovieArchetypeTether.part({
    base: "anchor",
    body: carrier(DOWN),
    publish: { ports: { base: AutoMovieArchetypePart.ref("anchor", "base") } },
    loads: {
      load: {
        part: loadLeaf(),
        demand: { mount: "load" },
        publish: { ports: { load: "load" } },
        at: AutoMovieArchetypePart.ref("anchor", "anchor"),
        to: [0, 0.5, 0],
        swing: [-180, 180],
        aim: [-90, 90],
        twist: [-180, 180],
        draw: { range: [0, 0.5], toward: "load" },
        line: {
          radius: 0.005,
          material: "steel",
          color: "#888888",
          from: { at: AutoMovieArchetypePart.ref("anchor", "anchor"), offset: [1, 0, 0] },
          through: [{ at: { at: AutoMovieArchetypePart.ref("anchor", "anchor") } }],
        },
      },
    },
  });
  readPart(part, (view) => {
    assertTriple(view.port("load", {}).at, [0, 1.5, 0], "line rest");
    assertTriple(view.port("load", { loadDraw: 0.2 }).at, [0, 1.3, 0], "line drawn");
    assertTriple(view.port("load", {}).out, [0, -1, 0], "line endpoint direction");
  });
  const compiler = new AutoMovieCompiler();
  try {
    const products = readPartProducts(compiler, part);
    assert.deepEqual(products.errors, []);
    assert.equal(products.lines?.length, 1);
  } finally {
    compiler.close();
  }
});

test("tether about gives a bearing and lift in the anchor frame", () => {
  const withAbout = AutoMovieArchetypeTether.part({
    base: "anchor",
    body: carrier(ORIGIN),
    publish: { ports: { base: AutoMovieArchetypePart.ref("anchor", "base") } },
    loads: {
      load: {
        part: loadLeaf(),
        demand: { mount: "load" },
        publish: { ports: { load: "load" } },
        at: AutoMovieArchetypePart.ref("anchor", "anchor"),
        to: [0, 0, 1],
        about: [0, 1, 0],
        swing: [-180, 180],
        aim: [-90, 90],
        line: { radius: 0.005, material: "steel", color: "#888888" },
      },
    },
  });
  readPart(withAbout, (view) => {
    assertTriple(view.port("load", { loadSwing: 90 }).at, [1, 0, 0], "about swing");
    assertTriple(view.port("load", { loadAim: 90 }).at, [0, 1, 0], "about aim");
  });
  const plain = AutoMovieArchetypeTether.part({
    base: "anchor",
    body: carrier(ORIGIN),
    publish: { ports: { base: AutoMovieArchetypePart.ref("anchor", "base") } },
    loads: {
      load: {
        part: loadLeaf(),
        demand: { mount: "load" },
        publish: { ports: { load: "load" } },
        at: AutoMovieArchetypePart.ref("anchor", "anchor"),
        to: [0, 0, 1],
        swing: [-180, 180],
        aim: [-90, 90],
        line: { radius: 0.005, material: "steel", color: "#888888" },
      },
    },
  });
  readPart(plain, (view) => {
    assertTriple(view.port("load", { loadSwing: 90 }).at, [0, 0, 1], "plain swing");
  });
  const invalid = AutoMovieArchetypeTether.part({
    base: "anchor",
    body: carrier(ORIGIN),
    publish: { ports: { base: AutoMovieArchetypePart.ref("anchor", "base") } },
    loads: {
      load: {
        part: loadLeaf(),
        demand: { mount: "load" },
        at: AutoMovieArchetypePart.ref("anchor", "anchor"),
        to: [0, 0, 1],
        about: [0, 0, 2],
        swing: [-180, 180],
        aim: [-90, 90],
        line: { radius: 0.005, material: "steel", color: "#888888" },
      },
    },
  });
  const compiler = new AutoMovieCompiler();
  try {
    const products = readPartProducts(compiler, invalid);
    assert.ok(products.errors.some((error) =>
      JSON.stringify(error.path).includes("about")), JSON.stringify(products.errors));
  } finally {
    compiler.close();
  }
});

test("tether offsets, names several loads, and reports a to along anchor X", () => {
  const part = AutoMovieArchetypeTether.part({
    base: "anchor",
    body: carrier(ORIGIN),
    publish: { ports: { base: AutoMovieArchetypePart.ref("anchor", "base") } },
    loads: {
      first: {
        part: loadLeaf("socket"),
        demand: { mount: "socket" },
        publish: { ports: { firstLoad: "socket" } },
        at: AutoMovieArchetypePart.ref("anchor", "anchor"),
        to: [0, 0.3, 0.4],
        swing: [-180, 180],
        aim: [-90, 90],
        twist: [-180, 180],
        draw: { range: [0, 0.2], toward: "load" },
        line: { radius: 0.005, material: "steel", color: "#888888" },
      },
      second: {
        part: loadLeaf("socket"),
        demand: { mount: "socket" },
        publish: { ports: { secondLoad: "socket" } },
        at: AutoMovieArchetypePart.ref("anchor", "anchor"),
        to: [0, 0, -0.5],
        swing: [-180, 180],
        aim: [-90, 90],
        twist: [-180, 180],
        draw: { range: [0, 0.2], toward: "load" },
        names: { draw: "stretch" },
        line: { radius: 0.005, material: "steel", color: "#888888" },
      },
    },
  });
  readPart(part, (view) => {
    assertTriple(view.port("firstLoad", {}).at, [0, 0.3, 0.4], "offset load rest");
    assertTriple(view.port("firstLoad", {}).out, [0, 0.6, 0.8], "offset load mount");
  });
  const compiler = new AutoMovieCompiler();
  try {
    const products = readPartProducts(compiler, part);
    assert.deepEqual(products.errors, []);
    assert.deepEqual(Object.keys(products.controls ?? {}).sort(), [
      "firstAim", "firstDraw", "firstSwing", "firstTwist",
      "secondAim", "secondSwing", "secondTwist", "stretch",
    ]);
  } finally {
    compiler.close();
  }
  const invalid = AutoMovieArchetypeTether.part({
    base: "anchor",
    body: carrier(ORIGIN),
    publish: { ports: { base: AutoMovieArchetypePart.ref("anchor", "base") } },
    loads: {
      load: {
        part: loadLeaf(),
        demand: { mount: "load" },
        at: AutoMovieArchetypePart.ref("anchor", "anchor"),
        to: [1, 0, 0],
        swing: [-180, 180],
        aim: [-90, 90],
        line: { radius: 0.005, material: "steel", color: "#888888" },
      },
    },
  });
  const badCompiler = new AutoMovieCompiler();
  try {
    const products = readPartProducts(badCompiler, invalid);
    assert.ok(products.errors.some((error) =>
      JSON.stringify(error.path).includes("to")), JSON.stringify(products.errors));
  } finally {
    badCompiler.close();
  }
});

test("tether reports a missing mount at a slot and keeps the sibling", () => {
  const part = AutoMovieArchetypeTether.part({
    base: "anchor",
    body: carrier(ORIGIN),
    publish: { ports: { base: AutoMovieArchetypePart.ref("anchor", "base") } },
    loads: {
      good: {
        part: loadLeaf("socket"),
        demand: { mount: "socket" },
        publish: { ports: { goodLoad: "socket" } },
        at: AutoMovieArchetypePart.ref("anchor", "anchor"),
        to: [0, 1, 0],
        swing: [-180, 180],
        aim: [-90, 90],
        line: { radius: 0.005, material: "steel", color: "#888888" },
      },
      bad: {
        part: loadLeaf("socket"),
        demand: { mount: "absent" },
        at: AutoMovieArchetypePart.ref("anchor", "anchor"),
        to: [0, -1, 0],
        swing: [-180, 180],
        aim: [-90, 90],
        line: { radius: 0.005, material: "steel", color: "#888888" },
      },
    },
  });
  const compiler = new AutoMovieCompiler();
  try {
    const products = readPartProducts(compiler, part);
    assert.ok(products.errors.some((error) => error.path.includes("slot")), JSON.stringify(products.errors));
    assert.ok(products.ports?.goodLoad);
  } finally {
    compiler.close();
  }
});

test("tether forwards optional draw and ground declarations", () => {
  const draw = { family: "tether-test", units: { len: "m" }, fixed: { len: 0.5 } } as const;
  const ground = { stands: true };
  const part = AutoMovieArchetypeTether.part({
    base: "anchor",
    body: carrier(ORIGIN),
    loads: {},
    publish: { draw, ground },
  });
  assert.deepEqual(part.draw, draw);
  assert.deepEqual(part.ground, ground);
});
