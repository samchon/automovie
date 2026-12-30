import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { HumanQuadManifoldBuilder } from "./HumanQuadManifoldBuilder";
import { insertHumanNail } from "./insertHumanNail";

test("both nail banks cross the sloped skin between columns in either winding", () => {
  // Ten skin columns give three whole intervals from each bank to the
  // opposite pulp. The two slopes of the bed start at columns 1 and 4.
  const places = [0, 1, 2];
  const skin: IHumanSkinSketch = {
    detail: 0.1, places, start: [2.5, -2, 0], end: [2.5, 3, 0],
    rows: places.map((y) => Array.from({ length: 10 }, (_, i): AutoMovieVector3Tuple =>
      i > 5 ? [10 - i, y, -2] : [i, y, i === 2 || i === 3 ? 1 : 0])),
  };
  const turns = [155, 162, 90, 18, 25];
  const bed = { places: [0, 1], turns: [turns, turns] };
  const plate: IHumanSkinSketch = {
    detail: 0.05, nail: bed, start: [2.5, -1, -1], end: [2.5, 2, -1],
    rows: bed.places.map((y): AutoMovieVector3Tuple[] => [
      [4.25, y, -1.5], [4.5, y, -1], [2.5, y, y === 0 ? 0 : 2.5],
      [0.5, y, -1], [0.75, y, -1.5], [2.5, y, -2],
    ]),
  };
  for (const direction of [1, -1]) {
    const mirror = direction < 0;
    const suffix = mirror ? ".right" : "";
    const builder = new HumanQuadManifoldBuilder(undefined, undefined, 64);
    const root = skin.rows[0]!.map(([x, , z], i) => builder.addVertexXYZ(x, -1, z, 0, -1, i / 10));
    const tip = insertHumanNail(builder, root, direction, skin, plate, bed, mirror, 0, 1, "index");
    const mesh = builder.finalize(["index", "indexNail"], [], true, false);
    assert.equal(tip.length, 8);
    assert.ok(tip.every((v) => mesh.owners[v] === 0));
    assert.ok(mesh.boundaries![`index.bed${suffix}`]!.every((v) => mesh.owners[v] === 0));
    const edge = mesh.boundaries![`index.edge${suffix}`]!;
    assert.deepEqual(Array.from(edge, (v) => mesh.owners[v]), [0, 1, 0]);
    // On the rising side z = x - 1 intersects z = 1.75x - 1.875
    // at x = 7/6. The other side reflects in x = 2.5.
    for (const [v, col] of [[edge[0]!, 23 / 6], [edge[2]!, 7 / 6]] as const) {
      const [x, y, z] = builder.getPosition(v);
      assert.ok(Math.abs(x - direction * col) < 1e-12);
      assert.equal(y, 1);
      assert.ok(Math.abs(z - 1 / 6) < 1e-12);
      assert.ok(Math.abs(mesh.charts[2 * v + 1]! - col / 10) < 1e-12);
    }

    // The same exposed portion with one more buried sample on each
    // side must not move the shared banks back onto the uncut digit.
    const wide = [169, 171, 162, 90, 18, 9, 11];
    const extra = { ...bed, turns: [wide, wide] };
    const buried: IHumanSkinSketch = {
      ...plate, nail: extra,
      rows: plate.rows.map((row, y): AutoMovieVector3Tuple[] => [
        row[0]!, [4.75, y, -1], ...row.slice(1, 4), [0.25, y, -1], ...row.slice(4),
      ]),
    };
    const other = new HumanQuadManifoldBuilder();
    const base = skin.rows[0]!.map(([x, , z], i) => other.addVertexXYZ(x, -1, z, 0, -1, i / 10));
    insertHumanNail(other, base, direction, skin, buried, extra, mirror, 0, 1, "index");
    const cut = other.finalize(["index", "indexNail"], [], true, false);
    const roll = cut.boundaries![`index.edge${suffix}`]!;
    assert.deepEqual(Array.from(roll, (v) => cut.owners[v]), [0, 1, 1, 1, 0]);
    for (const k of [0, 1, 2])
      assert.deepEqual(other.getPosition(roll[2 * k]!), builder.getPosition(edge[k]!));
    assert.equal(roll[0], cut.boundaries![`index.bank.first${suffix}`]!.at(-1));
    assert.equal(roll.at(-1), cut.boundaries![`index.bank.last${suffix}`]!.at(-1));
  }
});
