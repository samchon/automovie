import { readObjects } from "../../internal/test/parts/readObjects";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePart, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeCoasterCar } from "./AutoMovieArchetypeCoasterCar";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function read(part: IAutoMoviePart | IAutoMoviePartUse) {
  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
  assert.ok(product.ports?.base, "base port");
  assert.ok(product.bounds !== null, "bounds");
  return product;
}

test("CoasterCar declares four rolling wheels, boarding, seat and running sites", () => {
  const product = read(AutoMovieArchetypeCoasterCar.part());
  for (const id of ["running", "seat", "boarding"]) {
    assert.ok(product.sites?.some((site) => site.id === id), `site ${id}`);
  }
  for (const id of ["frontLeftSpin", "frontRightSpin", "rearLeftSpin", "rearRightSpin"]) {
    assert.ok(product.controls !== null && id in product.controls, `control ${id}`);
  }
  assert.ok(product.ports?.floorCenter, "floorCenter");
});

test("CoasterCar adds latched lap bar restraint when enabled", () => {
  const product = read(AutoMovieArchetypeCoasterCar.part({ restraint: true, mass: 195 }));
  assert.ok(product.controls !== null && "restraint" in product.controls, "restraint control");
  assert.ok(product.controls !== null && "restraintRelease" in product.controls, "restraintRelease channel");
  assert.ok(product.sites?.some((site) => site.id === "restraintBar"), "restraintBar site");
  assert.ok(Math.abs((product.weight?.mass ?? 0) - 195) < 1e-6);
});

test("CoasterCar responds to length and binds symbolic length", () => {
  const base = read(AutoMovieArchetypeCoasterCar.part());
  const numeric = read(AutoMovieArchetypeCoasterCar.part({ length: 1.85 }));
  const symbolic = read(AutoMovieArchetypePart.use(
    AutoMovieArchetypeCoasterCar.part({ length: { dimension: "outer" } }),
    { draw: { family: "wrapper", units: { outer: "m" }, fixed: { outer: 1.85 } } },
  ));
  const delta = Math.abs(base.bounds!.size.x - numeric.bounds!.size.x)
    + Math.abs(base.bounds!.size.y - numeric.bounds!.size.y)
    + Math.abs(base.bounds!.size.z - numeric.bounds!.size.z);
  assert.ok(delta > 1e-6, "bounds change");
  for (const axis of ["x", "y", "z"] as const) {
    assert.ok(Math.abs(symbolic.bounds!.size[axis] - numeric.bounds!.size[axis]) < 1e-9, axis);
  }
});

test("CoasterCar forwards faulty wheel clearance to the compiler", () => {
  assert.ok(readPartProducts(compiler, AutoMovieArchetypeCoasterCar.part({ wheelDiameter: 0.5, floorHeight: 0.3 })).errors.length > 0);
});

test("AC39 keeps the track origin and carries the bar about its dual-purpose pivot", () => {
  const plain = AutoMovieArchetypeCoasterCar.part();
  const car = AutoMovieArchetypeCoasterCar.part({ restraint: true, mass: 195 });
  assert.equal(plain.uses.restraintBar, undefined);
  const bar = car.uses.restraintBar!.part;
  assert.ok(bar.type === "assembly");
  const frame = bar.uses.frame!.part;
  assert.ok(frame.type === "frame");
  assert.equal(frame.ports.pivot!.accepts, "both");
  readObjects({ plain, car }, ({ port, site, extent }) => {
    assert.deepEqual(port("plain", "base").at, [0, 0, 0]);
    assert.ok(Math.abs(extent("plain").min.y) < 1e-9);
    assert.ok(Math.abs(site("plain", "boarding").at[0] - 0.48) < 1e-9);
    const rest = site("car", "restraintBar").at;
    const raised = site("car", "restraintBar", { restraintRelease: 1, restraint: 60 }).at;
    assert.ok(Math.abs(raised[1] - rest[1]) > 0.01);
    assert.deepEqual(site("car", "restraintBar", { restraintRelease: 1, restraint: 0 }).at, rest);
  });
});

test("coaster wheel and bar controls have zero homes and independent commanded frames", () => {
  const car = AutoMovieArchetypeCoasterCar.part({ restraint: true });
  const rest = read(car);
  assert.ok(rest.controls);
  const wheels = ["frontLeftSpin", "frontRightSpin", "rearLeftSpin", "rearRightSpin"];
  const plain = read(AutoMovieArchetypeCoasterCar.part());
  assert.ok(plain.controls);
  for (const name of ["restraint", "restraintRelease"])
    assert.equal(Object.hasOwn(plain.controls, name), false, name + " on plain car");
  for (const name of [...wheels, "restraint", "restraintRelease"]) {
    assert.ok(Object.hasOwn(rest.controls, name), name + " missing");
    assert.equal(rest.controls[name], 0, name + " home");
  }
  readObjects({ car }, ({ port }) => {
    for (const wheel of wheels) {
      const state = { [wheel]: 90 };
      const product = readPartProducts(compiler, car, state);
      assert.deepEqual(product.errors, []);
      for (const name of wheels) assert.equal(product.controls?.[name], name === wheel ? 90 : 0);
      const home = port("car", "joint:" + wheel);
      const turned = port("car", "joint:" + wheel, state);
      assert.ok(Math.abs(home.along.reduce((sum, x, i) => sum + x * turned.along[i]!, 0)) < 1e-9);
    }
  });
  const released = readPartProducts(compiler, car, { restraintRelease: 1, restraint: 60 });
  assert.deepEqual(released.errors, []);
  assert.equal(released.controls?.restraintRelease, 1);
  assert.equal(released.controls?.restraint, 60);
});

test("the wheel room uses enclosing dimensions through replacement, refusal and undo", () => {
  const car = AutoMovieArchetypeCoasterCar.part({
    floorHeight: { dimension: "deck" }, wheelDiameter: { dimension: "diameter" },
    build: { floor: 0.125, wheelRoom: { above: 0.03125, beside: 0.01 } },
  });
  const use = (diameter: number) => AutoMovieArchetypePart.use(car, {
    draw: { family: "track", units: { deck: "m", diameter: "m" }, fixed: { deck: 0.40625, diameter } },
  });
  const before = read(use(0.25));
  const faults = readPartProducts(compiler, use(0.251)).errors;
  assert.ok(faults.some(({ reason }) => reason.includes("The wheels turn under the floor.")));
  assert.deepEqual(readPartProducts(compiler, use(0.251)).errors, faults);
  assert.deepEqual(read(use(0.25)).solids, before.solids);
  const fresh = new AutoMovieCompiler();
  try {
    assert.deepEqual(readPartProducts(fresh, use(0.25)), before);
  } finally {
    fresh.close();
  }
});

test("AC39 all four wheel colliders touch the rails under the chassis and floor", () => {
  const { model, reader } = prepareArchetype(AutoMovieArchetypeCoasterCar.part(), { tables: ["extent"], sites: [] });
  const bounds = (name: string, axis: "x" | "y" | "z", low: number, high: number) => {
    const ids = model.parts.filter(({ id }) => id.split(":").includes(name)).map(({ id }) => id);
    assert.ok(ids.length, name);
    const extent = archetypeExtent(reader, axis, ids);
    assert.ok(Math.abs(extent.low - low) < 1e-6 && Math.abs(extent.high - high) < 1e-6,
      JSON.stringify({ name, axis, low, high, extent }));
  };
  // prepareArchetype's suiteCompiler owns the reader's session.
  {
    bounds("chassis", "x", -0.52, 0.52);
    bounds("chassis", "y", 0.03, 0.27);
    bounds("floor", "y", 0.27, 0.38);
    bounds("floor", "x", -0.58, 0.58);
    bounds("floor", "z", -0.79, 0.79);
    for (const [end, z] of [["Front", 0.5056], ["Rear", -0.5056]] as const)
      for (const [side, x] of [["Left", 0.555], ["Right", -0.555]] as const) {
        const wheel = "wheel" + end + side;
        bounds(wheel, "x", x - 0.025, x + 0.025);
        bounds(wheel, "y", 0, 0.2);
        bounds(wheel, "z", z - 0.1, z + 0.1);
      }
  }
});
