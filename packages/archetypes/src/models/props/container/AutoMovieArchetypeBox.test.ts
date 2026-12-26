import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { assertArchetypeDetail } from "../../../internal/test/archetypes/assertArchetypeDetail";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeBox } from "./AutoMovieArchetypeBox";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";
import { requireStatedFaults } from "../../../executable/cases/internal/requireStatedFaults";

function near(got: number, wanted: number, label: string): void {
  assert.ok(Math.abs(got - wanted) <= 1e-12, `${label}: ${got}, ${wanted} expected`);
}

const SIDES = [
  ["left", 1],
  ["right", -1],
] as const;

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function carton(params: Partial<AutoMovieArchetypeBox.IParams>) {
  return compiler.model.compile(AutoMovieArchetypeBox.create({
    width: 0.44, height: 0.4, depth: 0.4, mass: 0.6, ...params,
  }));
}

function build(params: Partial<AutoMovieArchetypeBox.IParams>) {
  const publication = requireArchetypeFixture(carton(params));
  const reader = requireArchetypeFixture(compiler.model.prepare(publication, {
    tables: ["extent", "direction"], sites: ["leftGrip", "rightGrip"],
  }));
  return { model: publication.model, reader };
}

function archetypeExtent(box: ReturnType<typeof build>, axis: string, parts: string[]) {
  const { min, max } = requireArchetypeFixture(box.reader.read({
    type: "extent", state: {}, parts, along: { x: 0, y: 0, z: 0, [axis]: 1 },
  }));
  return { low: min, high: max, size: max - min };
}

test("adds the payload to the carton mass and reports loads outside its maker's rating", (): void => {
  const empty = requireArchetypeFixture(carton({})).model.properties!.mass;
  for (const load of [0, 25, 40])
    near(requireArchetypeFixture(carton({ load })).model.properties!.mass, empty + load, `${load} kg`);
  const rating = AutoMovieArchetypeBox.LOAD;
  requireArchetypeFixture(carton({ load: rating, rating }));
  requireDrawnFaults(carton({ load: rating + 0.5, rating }));
  const negative = carton({ load: -1 });
  const faults = requireStatedFaults(negative);
  assert.deepEqual(faults.map(({ segments, value }) => [segments.at(-1), value]), [["load", -1]]);
});

test("reports a carton that leaves either mount off the side wall", (): void => {
  const result = carton({ depth: 0.22, sideHandles: true });
  const faults = requireDrawnFaults(result);
  assert.ok(faults.some(({ segments }) => segments.at(-1) === "depth"));
});
test("takes a plain carton two-handed at the middle of each side wall, palms facing in", (): void => {
  const box = build({ width: 0.44, height: 0.4, depth: 0.4 });
  const x = archetypeExtent(box, "x", ["box"]);
  const y = archetypeExtent(box, "y", ["box"]);
  const z = archetypeExtent(box, "z", ["box"]);
  for (const [id, sign] of SIDES) {
    const side = box.model.affordances.find((site) => site.id === `${id}Grip`)!;
    near(side.frame.translation.x, sign > 0 ? x.high : x.low, `${id} on its wall`);
    near(side.frame.translation.y, (y.low + y.high) / 2, `${id} halfway up`);
    near(side.frame.translation.z, (z.low + z.high) / 2, `${id} halfway along`);
    const { unit: out } = requireArchetypeFixture(box.reader.read({
      type: "direction", state: {}, from: { site: `${id}Grip`, axis: "y" },
    }));
    near(out.x, sign, `${id} faces out of its wall`);
    near(side.length!, z.size, `${id} spans the wall`);
  }
  assert.equal(box.model.parts.some((part) => part.id.includes("handle")), false);
});

test("mounts a round side handle on each wall when asked, held at its bar's middle", (): void => {
  const box = build({ width: 0.44, height: 0.4, depth: 0.4, sideHandles: true });
  const wall = archetypeExtent(box, "x", ["box"]);
  for (const [id, sign] of SIDES) {
    const side = box.model.affordances.find((site) => site.id === `${id}Grip`)!;
    const bar = (axis: "x" | "y" | "z") => archetypeExtent(box, axis, [`${id}-handle`]);
    near(side.frame.translation.x, (bar("x").low + bar("x").high) / 2, `${id} at the bar`);
    near(side.frame.translation.y, (bar("y").low + bar("y").high) / 2, `${id} at the bar's height`);
    near(side.aperture!, bar("y").size, `${id} closes round the bar`);
    // The hand passes between the bar and the wall.
    assert.ok(sign > 0 ? bar("x").low > wall.high : bar("x").high < wall.low, `${id} clear of the wall`);
    const ends: number[] = [];
    for (const end of ["-1", "1"]) {
      const mount = archetypeExtent(box, "x", [`${id}-handle-mount-${end}`]);
      near(sign > 0 ? mount.low : mount.high, sign > 0 ? wall.high : wall.low, `${id} mount ${end} on the wall`);
      const along = archetypeExtent(box, "z", [`${id}-handle-mount-${end}`]);
      ends.push((along.low + along.high) / 2);
    }
    near(side.length!, Math.abs(ends[1]! - ends[0]!), `${id} grips the bar between its mounts`);
  }
});

test("stacks on its whole top and shows its front face", (): void => {
  const box = build({ width: 0.44, height: 0.4, depth: 0.36 });
  const x = archetypeExtent(box, "x", ["box"]);
  const y = archetypeExtent(box, "y", ["box"]);
  const z = archetypeExtent(box, "z", ["box"]);
  const top = box.model.affordances.find((site) => site.id === "top")!;
  near(top.frame.translation.y, y.high, "top on the lid");
  assert.ok(top.extent !== null && top.extent !== undefined, "the top has an extent");
  near(Math.min(...top.extent.map((p) => p.x)), x.low - top.frame.translation.x, "top -X");
  near(Math.max(...top.extent.map((p) => p.x)), x.high - top.frame.translation.x, "top +X");
  near(Math.min(...top.extent.map((p) => p.z)), z.low - top.frame.translation.z, "top -Z");
  near(Math.max(...top.extent.map((p) => p.z)), z.high - top.frame.translation.z, "top +Z");
  const front = box.model.affordances.find((site) => site.id === "face")!;
  near(front.frame.translation.z, z.high, "front on the face");
  near(front.frame.translation.y, (y.low + y.high) / 2, "front halfway up");
  near(front.depth!, y.size, "front as tall as the box");
});

for (const params of [
  { width: 0.44, height: 0.4, depth: 0.4, mass: 0.6, sideHandles: true },
  { width: 0.62, height: 0.26, depth: 0.3, mass: 0.8, flaps: { board: 0.005, minorReach: 0.12 } },
] as const)
  test(`high detail joins all four folds of a ${params.width} m carton`, () => {
    const create = AutoMovieArchetypeBox.create;
    const low = create({ ...params, detail: "low" }, 5);
    const high = create({ ...params, detail: "high" }, 5);
    assert.deepEqual(create(params, 5), low);
    assertArchetypeDetail(low, high, "flaps" in params
      ? [90, 180].map((angle) => ({
          frontFlap: [angle], backFlap: [angle], leftFlap: [angle], rightFlap: [angle],
        }))
      : []);
    const { model, site } = prepareArchetype(high);
    const seams = new Map<string, number>();
    for (const { geometry } of model.parts.filter(({ name }) => name === "box")) {
      assert.ok(geometry.type === "mesh");
      const p = geometry.mesh.positions;
      const points = new Set<string>();
      for (let i = 0; i < p.length; i += 3)
        if (Math.abs(p[i + 1]!) <= 1e-12)
          points.add(`${p[i]!.toFixed(12)},${p[i + 2]!.toFixed(12)}`);
      for (const key of points) seams.set(key, (seams.get(key) ?? 0) + 1);
    }
    // Each mitre joins its neighbour at an outer and an inner corner.
    assert.equal([...seams.values()].filter((n) => n === 2).length, 8);
    near(site("top").y, params.height, "closed height");
  });
