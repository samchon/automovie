import assert from "node:assert/strict";

import { nclose } from "@automovie/config";
import type { AutoMovieVector3Tuple, IAutoMovieLoftSectionFrame } from "@automovie/interface";
import { test } from "vitest";

import type { IHumanCage } from "./IHumanCage";
import type { IHumanCageVertex } from "./IHumanCageVertex";
import { applyHumanCageTable } from "./applyHumanCageTable";
import { branchHumanCage } from "./branchHumanCage";
import { bridgeHumanCage } from "./bridgeHumanCage";
import { capHumanCage } from "./capHumanCage";
import { loftHumanCage } from "./loftHumanCage";
import { orientHumanCage } from "./orientHumanCage";
import { prepareHumanCageTable } from "./prepareHumanCageTable";
import { realizeHumanCage } from "./realizeHumanCage";

function empty(): IHumanCage {
  return { vertices: [], faces: [], loops: new Map(), tapes: new Map() };
}

function circle(y: number, angle: number, x: number = 0): IHumanCageVertex {
  const point: AutoMovieVector3Tuple = [x + 10 * Math.cos(angle), y, 10 * Math.sin(angle)];
  return { owner: "tube", point, station: y, phase: angle };
}

function cylinder(): IHumanCage {
  const cage: IHumanCage = empty();
  const rings: number[][] = loftHumanCage(cage, [-20, -10, 0, 10, 20], 8, circle);
  cage.loops.set("waist", rings[2]!);
  capHumanCage(cage, rings[0]!, { ...circle(-20, 0), point: [0, -20, 0] });
  capHumanCage(cage, rings.at(-1)!, { ...circle(20, 0), point: [0, 20, 0] });
  orientHumanCage(cage);
  return cage;
}

test("one prepared table transports an edit and a partial read visits only the requested row", (): void => {
  const cage: IHumanCage = cylinder();
  const { stencils, coordinates } = prepareHumanCageTable(cage);
  const rim: Int32Array = stencils.semanticLoops.waist!;
  const wrap: number = coordinates[3 * rim.at(-1)! + 2]!;
  assert.ok(nclose(Math.sin(wrap), -Math.sin(Math.PI / 8)));
  const controls: number[] = cage.vertices.flatMap((v) => v.point);
  const before: Float64Array = new Float64Array(3 * stencils.refinedVertexCount);
  const after: Float64Array = new Float64Array(before.length);
  applyHumanCageTable(stencils, controls, before);
  for (let i = 0; i < controls.length; i += 3) controls[i] = controls[i]! + 11;
  let reads: number = 0;
  const observed: number[] = new Proxy(controls, {
    get: (values, key) => {
      if (typeof key === "string" && key !== "length") ++reads;
      return Reflect.get(values, key);
    },
  });
  const vertex: number = rim[1]!;
  applyHumanCageTable(stencils, observed, after, new Set([vertex]));
  assert.equal(reads, 3 * (stencils.offsets[vertex + 1]! - stencils.offsets[vertex]!));
  assert.ok(reads < 3 * stencils.indices.length);
  assert.equal(after[3 * rim[0]!], 0);
  assert.ok(nclose(after[3 * vertex]!, before[3 * vertex]! + 11));
  applyHumanCageTable(stencils, controls, after);
  for (let i = 0; i < after.length; ++i)
    assert.ok(nclose(after[i]!, before[i]! + (i % 3 === 0 ? 11 : 0)));
});

test("a taut waist tape on the published limit polygon recovers an edited circumference", (): void => {
  const cage: IHumanCage = cylinder();
  const table = prepareHumanCageTable(cage);
  const frame: IAutoMovieLoftSectionFrame = { origin: [0, 0, 0], u: [1, 0, 0], v: [0, 0, 1] };
  const loop: Int32Array = table.stencils.semanticLoops.waist!;
  for (const target of [65, 56, 65]) {
    cage.tapes.set("waist", { target, controls: cage.loops.get("waist")!, horizontal: true, frame });
    const { positions } = realizeHumanCage(cage, table);
    let length: number = 0;
    for (const [i, vertex] of loop.entries()) {
      const a: number = 3 * vertex;
      const b: number = 3 * loop[(i + 1) % loop.length]!;
      length += Math.hypot(positions[b]! - positions[a]!, positions[b + 2]! - positions[a + 2]!);
    }
    assert.ok(nclose(length * 1000, target, 1));
  }
});

test("a missing panel, a duplicate face and a port extending past a rim are refused", (): void => {
  const cage: IHumanCage = cylinder();
  const last: number[] = cage.faces.pop()!;
  assert.throws(() => orientHumanCage(cage), /Open cage boundary/u);
  cage.faces.push(last, last);
  assert.throws(() => orientHumanCage(cage), /Overused cage edge/u);
  assert.throws(() => loftHumanCage(empty(), [0, 1, 2], 8, circle,
    [{ name: "exit", width: 2, height: 1, row: 1, column: -1 }]), /Unbounded port/u);
});

for (const [branches, edges, panels] of [[2, 16, 8], [4, 8, 6], [5, 8, 8]] as const)
  test(`${branches} branches share one connected quad sheet with oppositely wound seams`, (): void => {
    const cage: IHumanCage = empty();
    const roots: number[][] = [];
    for (let i = 0; i < branches; ++i) {
      const x: number = 25 * i;
      const [root, end] = loftHumanCage(cage, [0, 20], edges, (y, angle) => circle(y, angle, x));
      roots.push(root!);
      capHumanCage(cage, end!, { ...circle(25, 0), point: [x, 25, 0] });
    }
    const initial: number = cage.faces.length;
    const rim: number[] = branchHumanCage(cage, roots, branches === 2);
    assert.equal(cage.faces.length - initial, panels);
    const host: number[] = loftHumanCage(cage, [-20], branches === 2 ? 32 : 20, circle)[0]!;
    bridgeHumanCage(cage, host, rim);
    capHumanCage(cage, host, { ...circle(-25, 0), point: [0, -25, 0] });
    orientHumanCage(cage);
    const { stencils } = prepareHumanCageTable(cage);
    // A closed, connected sphere with quad faces has V = F + 2.
    assert.equal(stencils.refinedVertexCount, stencils.quads.length / 4 + 2);
  });
