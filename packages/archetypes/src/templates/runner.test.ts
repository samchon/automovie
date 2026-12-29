import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import {
  AutoMovieArchetypeContact as Contact,
  AutoMovieArchetypePart as A,
  AutoMovieArchetypeGurney as Gurney,
  AutoMovieArchetypeRickshaw as Rickshaw,
  AutoMovieArchetypeRunner as Runner,
  AutoMovieArchetypeWheelModule as Wheel,
} from "../index";
import { declareCartPart } from "../internal/part-templates/land/declareCartPart";
import { declareGurneyPart } from "../internal/part-templates/furniture/declareGurneyPart";
import { declarePairedAxlePart } from "../internal/part-templates/declarePairedAxlePart";
import { comparePartProducts } from "../internal/test/part-changes/comparePartProducts";
import { readPartProducts } from "../internal/test/part-changes/readPartProducts";

const frame = { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } as const;

function runner(count: number, mount = "socket") {
  const keys = Array.from({ length: count }, (_, i) => "p" + i);
  const body = A.frame(Object.fromEntries(keys.map((key, i) =>
    [key, { frame: { ...frame, xyz: [i, 0, 0] }, accepts: "support" }])));
  const foot = A.leaf({
    element: {
      shape: { type: "box", width: 0.1, height: 0.2, depth: 0.1 },
      material: "wood", weight: { type: "measured", kg: 0.25 },
    },
    ports: { socket: { frame, accepts: "base" } },
    sites: { sole: Contact.of({ frame, shape: { type: "pad", width: 0.1, depth: 0.1 } }) },
  });
  return Runner.part({
    base: "platform", body,
    gear: { feet: {
      part: A.use(foot, { slot: { names: { ports: { mount }, sites: { step: "sole" } } } }),
      at: { copies: Object.fromEntries(keys.map((key) => [key, A.ref("platform", key)])) },
      demand: { mount: "mount", sites: { step: { surface: "patch" } } },
      publish: { sites: { floor: "step" } },
    } },
  });
}

test("three unrelated fillings keep their own contacts", () => {
  const compiler = new AutoMovieCompiler();
  try {
    for (const [name, shape, ground, kg] of [
      ["ski", { type: "box", width: 0.1, height: 0.02, depth: 1.4 }, -0.01, 1.5],
      ["ball", { type: "sphere", radius: 0.08 }, -0.08, 0.6],
      ["post", { type: "tube", stations: [{ y: -0.4, outer: 0.04 }, { y: 0, outer: 0.04 }] }, -0.4, 3],
    ] as const) {
      const filling = A.leaf({
        element: { shape, material: "wood", weight: { type: "measured", kg } },
        ports: { [name]: { frame, accepts: "base" } },
        sites: { [name]: { frame: { ...frame, xyz: [0, ground, 0] }, surface: { type: "point" } } },
      });
      const product = readPartProducts(compiler, Runner.part({
        base: "deck", body: A.frame({ mount: { frame, accepts: "support" } }),
        gear: { underneath: {
          part: A.use(filling, { slot: { names: { ports: { top: name }, sites: { floor: name } } } }),
          demand: { mount: "top", sites: { floor: { surface: "point" } } },
          at: A.ref("deck", "mount"), publish: { sites: { ground: "floor" } },
        } },
      }));
      assert.deepEqual(product.errors, []);
      assert.equal(product.weight?.mass, kg);
      assert.deepEqual(product.sites?.map(({ id, frame }) => [id, frame.translation.y]),
        [["ground", ground]]);
    }
  } finally {
    compiler.close();
  }
});

test("one gear definition serves four and eight keyed supports", () => {
  const compiler = new AutoMovieCompiler();
  try {
    for (const n of [4, 8]) {
      const subject = runner(n);
      assert.deepEqual(Object.keys(subject.uses), ["platform", "feet"]);
      assert.equal(subject.uses.feet!.copies?.length, n);
      const product = readPartProducts(compiler, subject);
      assert.deepEqual(product.errors, []);
      assert.equal(product.weight?.mass, n / 4);
      assert.deepEqual(product.sites?.map(({ id, frame }) => [id, frame.translation.x]),
        Array.from({ length: n }, (_, i) => ["floor-p" + i, i]));
    }
  } finally {
    compiler.close();
  }
});

test("a filling without the port is reported at the slot", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const { errors } = readPartProducts(compiler, runner(1, "lost"));
    assert.ok(errors.some(({ path }) => path.endsWith("slot.demand.mount")), JSON.stringify(errors));
  } finally {
    compiler.close();
  }
});

for (const height of [0.04, -0.04])
  test(`compares both paired axles at carrier height ${height}`, () => {
    const compiler = new AutoMovieCompiler();
    try {
      const input = { track: 1.2, carrierHeight: height, steerRange: [-15, 15] } as const;
      const before = readPartProducts(compiler, declarePairedAxlePart(input));
      const after = readPartProducts(compiler, Wheel.pairedAxle(input));
      assert.equal(after.errors.length === 0, height > 0);
      if (height > 0) assert.ok(Math.abs(after.ports!.leftMark!.xyz[0] - 0.74) < 1e-9);
      for (const [field, changes] of Object.entries(comparePartProducts(before, after)))
        assert.deepEqual(changes, [], field);
    } finally {
      compiler.close();
    }
  });

test("compares Runner presets for a rickshaw and a gurney including refused dimensions", () => {
  const compiler = new AutoMovieCompiler();
  try {
    for (const valid of [true, false]) {
      const cart = { spokes: valid ? 11 : 3.5 };
      const bed = { build: { lowest: valid ? 0.53 : 0.09 } };
      for (const [id, original, preset] of [
        ["rickshaw", declareCartPart({ kind: "rickshaw", ...cart }), Rickshaw.part(cart)],
        ["gurney", declareGurneyPart(bed), Gurney.part(bed)],
      ] as const) {
        const before = readPartProducts(compiler, original);
        const after = readPartProducts(compiler, preset);
        assert.equal(after.errors.length === 0, valid, id + JSON.stringify(after.errors));
        const nested = preset.uses["drawn"]?.part;
        const vehicle = nested?.type === "assembly" ? nested : preset;
        assert.ok(Object.values(vehicle.uses).some((use) => use.slot?.demand?.mount), id);
        for (const [field, changes] of Object.entries(comparePartProducts(before, after)))
          assert.deepEqual(changes, [], id + " " + field);
      }
    }
  } finally {
    compiler.close();
  }
});
