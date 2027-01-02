import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePart, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeFinish } from "../../primitives/shapes/AutoMovieArchetypeFinish";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeScenicShip } from "./AutoMovieArchetypeScenicShip";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function read(part: IAutoMoviePart | IAutoMoviePartUse) {
  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
  assert.ok(product.ports?.base, "base port");
  assert.ok(product.bounds !== null, "bounds");
  return product;
}

test("ScenicShip squareSail declares deck sites, helmWheel, rudder and sails", () => {
  const product = read(AutoMovieArchetypeScenicShip.part({ kind: "squareSail" }));
  for (const id of ["top", "boarding", "aftTop", "helm", "helmRim", "head-0-0", "clewPort-0-0", "clewStarboard-0-0"]) {
    assert.ok(product.sites?.some((site) => site.id === id), `site ${id}`);
  }
  assert.ok(product.controls !== null && "helmWheel" in product.controls, "helmWheel");
  assert.ok(product.controls !== null && "rudder" in product.controls, "rudder");
  assert.ok(product.ports?.rudderEdge, "rudderEdge");
  assert.ok((product.weight?.mass ?? 0) > 0, "positive mass");
});

test("ScenicShip oared declares benches, oars and steering oar tiller", () => {
  const product = read(AutoMovieArchetypeScenicShip.part({ kind: "oared", benches: 2 }));
  assert.ok(product.controls !== null && "rudder" in product.controls, "rudder");
  assert.equal(product.controls?.helmWheel, undefined);
  assert.ok(product.sites?.some((site) => site.id === "tiller"), "tiller");
  assert.ok(product.sites?.some((site) => site.id === "rower-port-0"), "rower-port-0");
  assert.ok(product.controls !== null && "oarSweep-starboard-1" in product.controls, "oarSweep-starboard-1");
});

test("ScenicShip wheelhouse declares helmWheel and rudder", () => {
  const product = read(AutoMovieArchetypeScenicShip.part({ kind: "wheelhouse" }));
  assert.ok(product.controls !== null && "helmWheel" in product.controls, "helmWheel");
  assert.ok(product.controls !== null && "rudder" in product.controls, "rudder");
});

test("ScenicShip responds to length and binds symbolic length", () => {
  const base = read(AutoMovieArchetypeScenicShip.part({ kind: "wheelhouse" }));
  const numeric = read(AutoMovieArchetypeScenicShip.part({ kind: "wheelhouse", length: 24 }));
  const symbolic = read(AutoMovieArchetypePart.use(
    AutoMovieArchetypeScenicShip.part({ kind: "wheelhouse", length: { dimension: "outer" } }),
    { draw: { family: "wrapper", units: { outer: "m" }, fixed: { outer: 24 } } },
  ));
  const delta = Math.abs(base.bounds!.size.x - numeric.bounds!.size.x)
    + Math.abs(base.bounds!.size.y - numeric.bounds!.size.y)
    + Math.abs(base.bounds!.size.z - numeric.bounds!.size.z);
  assert.ok(delta > 1e-6, "bounds change");
  for (const axis of ["x", "y", "z"] as const) {
    assert.ok(Math.abs(symbolic.bounds!.size[axis] - numeric.bounds!.size[axis]) < 1e-9, axis);
  }
});

test("rail posts retain both ends at rounded multiples and reject invalid spacings", () => {
  const ship = (postSpacing: number, straight = 3 * 1.1) =>
    AutoMovieArchetypeScenicShip.part({ kind: "squareSail", postSpacing, straight });
  for (const [span, posts] of [[3 * 1.1, 4], [3 * 1.1 + 1e-12, 5]] as const) {
    const hull = ship(1.1, span).uses.drawn!.part;
    assert.ok(hull.type === "assembly");
    assert.equal(Object.keys(hull.uses).filter((id) => /^post-starboard-\d+$/.test(id)).length, posts);
    const helm = hull.uses["helm-spoke"]!.part;
    assert.ok(helm.type === "assembly");
    assert.ok(helm.ports?.origin);
    assert.ok(helm.uses.spoke);
  }
  for (const postSpacing of [0, -1, Infinity, Number.NaN, Number.MIN_VALUE]) {
    const bad = AutoMovieArchetypeScenicShip.part({ kind: "squareSail", postSpacing });
    const errors = readPartProducts(compiler, bad).errors;
    assert.ok(errors.some(({ path }) => /postSpacing|post-starboard|groups/.test(path)), String(postSpacing));
    assert.deepEqual(readPartProducts(compiler, bad).errors, errors);
  }
});

test("eight helm spokes turn the rudder through both ends and back to zero", () => {
  const ship = AutoMovieArchetypeScenicShip.part({ kind: "squareSail", wheelTurn: 540, rudderTurn: 35 });
  const rest = read(ship);
  assert.ok(rest.controls && rest.ports?.rudderEdge);
  const oared = read(AutoMovieArchetypeScenicShip.part({ kind: "oared", benches: 2 }));
  assert.ok(oared.controls);
  assert.equal(Object.hasOwn(oared.controls, "helmWheel"), false);
  assert.ok(Object.hasOwn(oared.controls, "rudder"));
  assert.equal(oared.controls.rudder, 0);
  for (const name of ["helmWheel", "rudder"]) {
    assert.ok(Object.hasOwn(rest.controls, name), name + " missing");
    assert.equal(rest.controls[name], 0, name + " home");
  }
  const inner = ship.uses.drawn!.part;
  assert.ok(inner.type === "assembly");
  const wheel = inner.uses["helm-spoke"]!.part;
  assert.ok(wheel.type === "assembly");
  assert.equal(wheel.uses.spoke!.course?.count, 8);
  for (const helmWheel of [-540, 270, 540, 0]) {
    const product = readPartProducts(compiler, ship, { helmWheel });
    assert.deepEqual(product.errors, []);
    assert.equal(product.controls?.helmWheel, helmWheel);
    assert.ok(Math.abs(product.controls!.rudder! - 35 * helmWheel / 540) < 1e-9);
    const edge = product.ports!.rudderEdge!.xyz;
    if (helmWheel === 0) assert.deepEqual(edge, rest.ports.rudderEdge.xyz);
    else assert.ok(Math.abs(edge[0] - rest.ports.rudderEdge.xyz[0]) > 0.001);
  }
  const broken = AutoMovieArchetypeScenicShip.part({
    kind: "squareSail", build: { helm: { ...AutoMovieArchetypeScenicShip.BUILD.helm, spokes: 2 } },
  });
  assert.ok(readPartProducts(compiler, broken).errors.some(({ value }) => value === 2));
});

test("bound post spacing changes the actual rail copies and returns to the original run", () => {
  const ship = AutoMovieArchetypeScenicShip.part({
    kind: "squareSail", straight: { dimension: "run" }, postSpacing: { dimension: "pitch" },
  });
  const use = (pitch: number) => AutoMovieArchetypePart.use(ship, {
    draw: { family: "deck", units: { run: "m", pitch: "m" }, fixed: { run: 24, pitch } },
  });
  const count = (pitch: number) => Object.keys(read(use(pitch)).solids!)
    .filter((id) => id.split(":").includes("post-starboard")).length;
  assert.equal(count(2), 13);
  assert.equal(count(3), 9);
  const bad = readPartProducts(compiler, use(0)).errors;
  assert.ok(bad.length > 0);
  assert.deepEqual(readPartProducts(compiler, use(0)).errors, bad);
  assert.equal(count(2), 13);
});

test("explicit rail posts retain their drawing and each yard and bench fits its keyed outputs", () => {
  const drawing = AutoMovieArchetypeFinish.eased({ edge: 0.03 });
  const part = AutoMovieArchetypeScenicShip.part({
    kind: "squareSail", drawings: { "post-starboard-1": drawing }, masts: [{ at: 0, height: 12, yards: -1 }],
  }).uses.drawn!.part;
  assert.ok(part.type === "assembly");
  const post = part.uses["post-starboard-1"]!.part;
  assert.ok(post.type === "leaf");
  assert.deepEqual(post.drawing, drawing);
  const yards = part.groups!.find(({ index }) => index === "yard")!.count;
  assert.equal(yards.value, -1);
  assert.ok(yards.most! * 3 <= 0xffff_ffff);
  const oared = AutoMovieArchetypeScenicShip.part({ kind: "oared", benches: -1 }).uses.drawn!.part;
  assert.ok(oared.type === "assembly");
  const benches = oared.groups!.find(({ index }) => index === "bench")!.count;
  assert.equal(benches.value, -1);
  assert.ok(benches.most! * 22 <= 0xffff_ffff);
});
