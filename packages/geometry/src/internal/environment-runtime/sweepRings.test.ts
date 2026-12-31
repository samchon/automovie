import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { cross, dot, normalize, subtract } from "../vectors/vector3";
import { buildEnclosedRegion } from "./buildEnclosedRegion";
import { environmentFrame } from "./environmentFrame";
import { sweepRings } from "./sweepRings";

const at = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });
const section = [{ x: -0.25, y: 0 }, { x: 0.25, y: 0 }, { x: 0.25, y: 0.5 }, { x: -0.25, y: 0.5 }];
const UP = at(0, 1, 0);

describe("sweepRings", () => {
  test.each([
    { name: "an uneven right angle", path: [at(0, 0, 0), at(3, 0, 0), at(3, 0, 8)] },
    { name: "a turn of more than ninety degrees", path: [at(0, 0, 0), at(0, 0, 10), at(5, 0, -5)] },
    { name: "a turn that almost goes back", path: [at(0, 0, 0), at(0, 0, 10), at(1, 0, 0)] },
    { name: "turns to both sides", path: [at(1, 2, 0), at(5, 2, 0), at(5, 2, 3), at(9, 2, 6)] },
  ])("keeps the section upright across each stretch of $name", ({ path }) => {
    const rings = sweepRings(path, section);
    assert.equal(rings.length, path.length);
    // A level way leaves up alone, so each stretch has its own right hand in closed form.
    for (let i = 1; i < path.length; ++i) {
      const right = cross(normalize(subtract(path[i]!, path[i - 1]!)), UP);
      for (const { points } of [rings[i - 1]!, rings[i]!])
        for (const [k, corner] of points.entries()) {
          const offset = subtract(corner, path[i - 1]!);
          assert.ok(Math.abs(dot(offset, right) - section[k]!.x) < 1e-12);
          assert.ok(Math.abs(offset.y - section[k]!.y) < 1e-12);
        }
    }
  });

  test("leans the section back where the way turns up", () => {
    const [, , last] = sweepRings([at(0, 0, 0), at(4, 0, 0), at(4, 4, 0)], [{ x: 1, y: 0 }, { x: 0, y: 1 }]);
    for (const [i, expected] of [at(4, 4, 1), at(3, 4, 0)].entries())
      for (const axis of ["x", "y", "z"] as const)
        assert.ok(Math.abs(last!.points[i]![axis] - expected[axis]) < 1e-12);
  });

  test.each([4, 8])("uses the wall corners for every cut of a %i-station passage", (count) => {
    let reads: number = 0;
    const path: IAutoMovieVector3[] = Array.from({ length: count }, (_, i) => ({
      get x() {
        ++reads;
        return i * 3;
      },
      y: i * 4,
      z: 0,
    }));
    const { record, faults, cutSweep } = buildEnclosedRegion({
      spaceId: "duct", path: ["duct"], declarationIndex: 0, frame: environmentFrame(at(2, 3, 4), 30),
      spec: { sweep: { path, section: [...section].reverse() } },
    });
    assert.deepEqual(faults, []);
    // The centre of each section runs five metres per stretch.
    assert.ok(Math.abs(record.volumeCubicMeters - (count - 1) * 1.25) < 1e-12);
    assert.ok(cutSweep);
    const walls = new Set(record.faces.flatMap((face) => face.outline));
    reads = 0;
    const cells = cutSweep();
    assert.equal(new Set(cells.flat()).size, count * section.length);
    for (const cell of cells) for (const corner of cell) assert.ok(walls.has(corner));
    assert.equal(cutSweep(), cells);
    assert.equal(reads, 0);
    assert.equal(sweepRings(path, section).length, count);
    assert.ok(reads >= count);
  });

  test("keeps the two triangular walls when the inner mitres meet exactly", () => {
    const { record, faults, cutSweep } = buildEnclosedRegion({
      spaceId: "duct", path: ["duct"], declarationIndex: 0,
      spec: { sweep: { path: [at(0, 0, 0), at(3, 0, 0), at(3, 0, 0.5), at(0, 0, 0.5)], section } },
    });
    assert.deepEqual(faults, []);
    const middle = record.faces.filter(({ id }) => id.startsWith("duct/sweep/1/"));
    assert.deepEqual(middle.map(({ outline }) => outline.length), [3, 3, 4]);
    for (const { normal } of middle) assert.equal(dot(normal, normal), 1);
    // The centre line is 6.5 m long. The section area is 0.25 m² and its perimeter is 2 m.
    assert.equal(record.volumeCubicMeters, 1.625);
    assert.equal(record.surfaceSquareMeters, 13.5);
    assert.ok(cutSweep);
    let volume: number = 0;
    for (const [a, b, c, d] of cutSweep()) {
      const six = Math.abs(dot(cross(subtract(b!, a!), subtract(c!, a!)), subtract(d!, a!)));
      assert.ok(six > 0);
      volume += six;
    }
    assert.equal(volume / 6, 1.625);
  });

  test("a region tells a corner too sharp for its section and stations that fall together", () => {
    const region = (path: readonly IAutoMovieVector3[]) => buildEnclosedRegion({
      spaceId: "duct", path: ["duct"], declarationIndex: 0, spec: { sweep: { path, section } },
    });
    const sharp = region([at(0, 0, 0), at(5, 0, 0), at(1, 0, 0)]);
    assert.deepEqual(sharp.faults.map(({ segments }) => segments),
      [["entries", "duct", "content", "sweep", "path", 1]]);
    // Each corner takes 0.25 m of the inner edge, so a cross piece of 0.3 m folds and one of 0.6 m does not.
    const back = (gap: number) => region([at(0, 0, 0), at(3, 0, 0), at(3, 0, gap), at(0, 0, gap)]);
    assert.deepEqual(back(0.3).faults.map(({ segments }) => segments),
      [["entries", "duct", "content", "sweep", "path", 2]]);
    assert.deepEqual(back(0.6).faults, []);
    const folded = region([at(0, 0, 0), at(3, 0, 0), at(3, 0, 0.3), at(0, 0, 0.3), at(1, 0, 0.3)]);
    assert.deepEqual(folded.faults.map(({ segments }) => segments), [
      ["entries", "duct", "content", "sweep", "path", 2],
      ["entries", "duct", "content", "sweep", "path", 3],
    ]);
    // Turns to opposite sides shift both ends of an edge alike.
    assert.deepEqual(region([at(0, 0, 0), at(3, 0, 0), at(3, 0, 0.3), at(6, 0, 0.3)]).faults, []);
    // Distinct in binary64, but nearer than a weld, so they give no direction.
    const together = region([at(0, 0, 0), at(5, 0, 0), at(5, 0, 2 ** -48)]);
    assert.deepEqual(together.faults.map(({ segments }) => segments), [["entries", "duct", "content", "sweep"]]);
    assert.deepEqual(together.record.faces, []);
    assert.deepEqual(region([at(0, 0, 0), at(5, 0, 0), at(5, 0, 2)]).faults, []);
  });
});
