import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBandRoll } from "./AutoMovieArchetypeBandRoll";

function port(x = 0, y = 0, z = 0) {
  return { frame: { xyz: [x, y, z] as const, xyzw: [0, 0, 0, 1] as const }, accepts: "both" as const };
}

const body: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
  element: {
    shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
    material: "steel",
    weight: { type: "measured", kg: 4 },
  },
  ports: { axle: port() },
});

function wheel(radius = 0.2): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "cylinder", radius, height: 0.1 },
      material: "rubber",
      weight: { type: "measured", kg: 2 },
    },
    ports: {
      hub: port(),
      tread: port(),
      mark: port(radius, 0.05, 0),
    },
  });
}

function vehicle(band: AutoMovieArchetypeBandRoll.IInput): IAutoMoviePartAssembly {
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses: { body: AutoMovieArchetypePart.use(body), tyre: AutoMovieArchetypePart.use(wheel()) },
    joins: {
      spin: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "axle"), AutoMovieArchetypePart.ref("tyre", "hub"), "endless"),
    },
    bands: { road: band },
  });
}

const source = (id: string) => ({ type: "reference", target: "part-model", id }) as const;

test("band roll keeps authored rolling geometry and resolves a port-marked or symbolic radius", () => {
  const band = AutoMovieArchetypeBandRoll.of({
    at: AutoMovieArchetypePart.ref("tyre", "tread"),
    axis: { joint: "spin" },
    coaxialGap: 0.001,
    coaxialAngle: 0.1,
    radius: AutoMovieArchetypePart.ref("tyre", "mark"),
    interval: [-0.05, 0.05],
    material: "rubber",
  });
  assert.deepEqual(AutoMovieArchetypeBandRoll.of(band), band);
  assert.deepEqual(band.at, { use: "tyre", name: "tread" });
  assert.deepEqual(band.axis, { joint: "spin" });

  const compiler = new AutoMovieCompiler();
  try {
    const model = AutoMovieArchetypePart.model("vehicle", AutoMovieArchetypePart.use(vehicle(band)));
    assert.ok(compiler.parts.replace([model]).success);
    const resolved = compiler.model.product(source("vehicle"), { type: "rollingBands" });
    assert.ok(resolved.success, JSON.stringify(resolved));
    const road = resolved.value.road!;
    assert.equal(road.material, "rubber");
    assert.deepEqual(road.interval, [-0.05, 0.05]);
    assert.ok(nclose(road.radius, 0.2, 1e-12));

    const marked = AutoMovieArchetypeBandRoll.of({ ...band, radius: { dimension: "radius" } });
    assert.deepEqual(marked.radius, { dimension: "radius" });
    const drawn = AutoMovieArchetypePart.model("drawn", AutoMovieArchetypePart.use(vehicle(marked), {
      draw: { family: "band", units: { radius: "m" }, fixed: { radius: 0.22 } },
    }));
    assert.ok(compiler.parts.replace([drawn]).success);
    const scaled = compiler.model.product(source("drawn"), { type: "rollingBands" });
    assert.ok(scaled.success, JSON.stringify(scaled));
    assert.ok(nclose(scaled.value.road!.radius, 0.22, 1e-12));

    const mirrored = AutoMovieArchetypePart.model("mirror", AutoMovieArchetypePart.use(vehicle(band), { mirror: "x" }));
    assert.ok(compiler.parts.replace([mirrored]).success);
    const reflected = compiler.model.product(source("mirror"), { type: "rollingBands" });
    assert.ok(reflected.success, JSON.stringify(reflected));
    assert.ok(nclose(reflected.value.road!.radius, 0.2, 1e-12));
  } finally {
    compiler.close();
  }
});

test("band roll passes a negative radius unchanged into the compiler finding", () => {
  const bad = AutoMovieArchetypeBandRoll.of({
    at: AutoMovieArchetypePart.ref("tyre", "tread"),
    axis: { joint: "spin" },
    coaxialGap: 0,
    coaxialAngle: 0,
    radius: -0.2,
    interval: [-0.05, 0.05],
    material: "rubber",
  });
  assert.equal(bad.radius, -0.2);
  const compiler = new AutoMovieCompiler();
  try {
    const model = AutoMovieArchetypePart.model("bad", AutoMovieArchetypePart.use(vehicle(bad)));
    compiler.parts.replace([model]);
    const result = compiler.model.product(source("bad"), { type: "rollingBands" });
    assert.ok(!result.success);
    assert.ok(result.errors.some(({ kind, value }) =>
      kind === "range" && value === -0.2), JSON.stringify(result.errors));
  } finally {
    compiler.close();
  }
});
