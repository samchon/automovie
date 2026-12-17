import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMovieCoreGarmentLayers as Layers } from "../../garment/AutoMovieCoreGarmentLayers";

const shirt: Layers.ILayer = { id: "shirt", thickness: 0.002, friction: 0.5, count: 6 };
const skirt: Layers.ILayer = { ...shirt, id: "skirt", thickness: 0.003 };
const coat: Layers.ILayer = { ...shirt, id: "coat" };
const overlap: Layers.IContact = {
  inner: "shirt", outer: "skirt", triangles: [0, 1, 2], particles: [0, 1, 2],
};
function sheet(z: number, x: number = 0): number[] {
  return [x, 0, z, x + 1, 0, z, x, 1, z, x + 2, 0, z, x + 3, 0, z, x + 2, 1, z];
}
function sample(z: number, x: number = 0): number[] {
  return [x + 0.2, 0.2, z, x + 0.4, 0.2, z, x + 0.2, 0.4, z, x + 2, 0, z, x + 3, 0, z, x + 2, 1, z];
}
function project(layers: Layers.ILayer[], contacts: Layers.IContact[]): Layers.Project {
  const result: ReturnType<typeof Layers.prepare> = Layers.prepare(layers, contacts);
  assert.ok(result.success);
  return result.value;
}

describe("whole layer paths", () => {
  const indices = [0, 1, 2, 3, 4, 5];
  const base = { timeTolerance: 1e-6, budget: 128 };
  function move(layer: Layers.ILayer, start: number, end: number, x: number = 0) {
    return { ...layer, motion: { start: sheet(start, x), end: sheet(end, x), indices, deviation: 0 } };
  }

  it("detects a crossing between nonadjacent sheets even when both endpoints are clear", () => {
    const fixed = move(shirt, 0, 0);
    const distant = move(skirt, 0.5, 0.5, 5);
    for (const z of [-0.01, 0.01])
      assert.ok(Layers.checkSweep({ ...base, layers: [fixed, distant, move(coat, z, z)] }).success);
    const cross = Layers.checkSweep({ ...base, layers: [fixed, distant, move(coat, 0.01, -0.01)] });
    assert.ok(!cross.success);
    assert.partialDeepStrictEqual(cross.errors[0]!.value, { cloth: "shirt", other: "coat" });
  });

  it("reserves both half-thicknesses and checks the skin even for one sheet", () => {
    const fixed = move(shirt, 0, 0);
    assert.ok(!Layers.checkSweep({ ...base, layers: [fixed, move(skirt, 0.004, 0.004)] }).success);
    assert.ok(Layers.checkSweep({ ...base, layers: [fixed, move(skirt, 0.006, 0.006)] }).success);
    const wearer = move(skirt, -0.003, -0.001).motion;
    assert.ok(!Layers.checkSweep({ ...base, layers: [fixed], wearer }).success);
    assert.ok(!Layers.checkSweep({ ...base, layers: [fixed, fixed] }).success);
  });
});

describe("local layer order", () => {
  it("carries a held material offset in the turning triangle frame", () => {
    const resolve: Layers.Project = project([shirt, skirt], [{ ...overlap, particles: [0], attached: [0] }]);
    const before: Layers.Positions = new Map([["shirt", sheet(0)], ["skirt", sample(0.005)]]);
    const rotation: number[] = sheet(0).map((v: number, i: number, values: number[]): number =>
      i % 3 === 0 ? 0 : i % 3 === 2 ? -values[i - 2]! : v);
    const frame: ReturnType<Layers.Project> = resolve(new Map([
      ["shirt", rotation], ["skirt", sample(0.005)],
    ]), before);
    assert.ok(frame.success);
    const placed: Float64Array = frame.value.positions.get("skirt")!;
    assert.ok(nclose(placed[0]!, 0.005, 1e-12));
    assert.ok(nclose(placed[2]!, -0.2, 1e-12));
  });

  it("refuses contradictory order even when the same rigid layer drives both sides", () => {
    const reverse: Layers.IContact = { ...overlap, outer: "shirt", inner: "skirt" };
    assert.ok(!Layers.prepare([{ ...shirt, rigid: true }, skirt], [overlap, reverse]).success);
  });

  it("moves inside out, measures final gaps and releases a removed coat", () => {
    const resolve: Layers.Project = project([shirt, skirt, coat], [
      { ...overlap, inner: "skirt", outer: "coat" }, overlap,
    ]);
    const initial: Layers.Positions = new Map([
      ["shirt", sheet(0)], ["skirt", sample(0.006)], ["coat", sample(0.012)],
    ]);
    const moved: Map<string, number[]> = new Map([
      ["shirt", sheet(0.02)], ["skirt", sample(0.006)], ["coat", sample(0.012)],
    ]);
    const frame: ReturnType<Layers.Project> = resolve(moved, initial);
    assert.ok(frame.success);
    assert.ok(nclose(frame.value.positions.get("coat")![2]!, 0.03, 1e-12));
    for (const observation of frame.value.observations) assert.ok(nclose(observation.gap!, 0, 1e-12));
    moved.delete("coat");
    const off: ReturnType<Layers.Project> = resolve(moved, frame.value.positions);
    assert.ok(off.success);
    assert.equal(off.value.observations.length, 1);
    assert.ok(!off.value.positions.has("coat"));
    const bare: ReturnType<Layers.Project> = resolve(new Map());
    assert.ok(bare.success && bare.value.positions.size === 0 && !bare.value.observations.length);
  });

  it("permits opposite order on disjoint patches and refuses a local cycle", () => {
    const reverse: Layers.IContact = { ...overlap, outer: "shirt", inner: "skirt" };
    const resolve: Layers.Project = project([shirt, skirt], [
      overlap, { ...reverse, triangles: [3, 4, 5], particles: [3, 4, 5] },
    ]);
    const before: Layers.Positions = new Map([
      ["shirt", [...sheet(0).slice(0, 9), ...sheet(0.01).slice(9)]],
      ["skirt", [...sample(0.01).slice(0, 9), ...sheet(0).slice(9)]],
    ]);
    const result: ReturnType<Layers.Project> = resolve(before);
    assert.ok(result.success);
    for (const report of result.value.observations) assert.ok(nclose(report.gap!, 0.005, 1e-12));
    assert.ok(!Layers.prepare([shirt, skirt], [overlap, reverse]).success);
    assert.ok(!resolve(new Map([["shirt", sheet(0)], ["skirt", sample(-0.02)]])).success);
  });

  it("limits friction by normal compression, holds attachments and leaves open areas free", () => {
    const before: Layers.Positions = new Map([["shirt", sheet(0)], ["skirt", sample(0.005)]]);
    const after: Layers.Positions = new Map([["shirt", sheet(0.01, 0.04)], ["skirt", sample(0.005)]]);
    function move(mu: number): Layers.IFrame {
      const resolve: Layers.Project = project([shirt, { ...skirt, friction: mu }], [
        { ...overlap, particles: [0, 1, 2, 3], attached: [1] },
      ]);
      const result: ReturnType<Layers.Project> = resolve(after, before);
      assert.ok(result.success);
      return result.value;
    }
    const friction: Layers.IFrame = move(0.5);
    const points: Float64Array = friction.positions.get("skirt")!;
    assert.ok(nclose(points[0]!, 0.205, 1e-12));
    assert.ok(nclose(points[3]!, 0.44, 1e-12));
    assert.ok(nclose(points[11]!, 0.005, 1e-12));
    assert.ok(nclose(friction.observations[0]!.slip, 0.035, 1e-12));
    assert.ok(nclose(move(0).positions.get("skirt")![0]!, 0.2, 1e-12));
    assert.ok(nclose(move(0.5).positions.get("skirt")![0]!, points[0]!, 1e-12));
  });

  it("places a lining inside a turning rigid shell", () => {
    const resolve: Layers.Project = project([shirt, { ...coat, rigid: true }], [{ ...overlap, outer: "coat" }]);
    const before: Layers.Positions = new Map([["shirt", sample(-0.005)], ["coat", sheet(0)]]);
    function turn(values: number[]): number[] {
      return values.map((v: number, i: number): number => i % 3 === 0 ? values[i + 2]! : i % 3 === 2 ? -values[i - 2]! : v);
    }
    const frame: ReturnType<Layers.Project> = resolve(new Map([
      ["shirt", turn(sample(-0.005))], ["coat", turn(sheet(-0.01))],
    ]), before);
    assert.ok(frame.success);
    assert.ok(nclose(frame.value.positions.get("shirt")![0]!, -0.014, 1e-12));
    assert.ok(nclose(frame.value.positions.get("coat")![0]!, -0.01, 1e-12));
  });
});
