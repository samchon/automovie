import { nclose, ulps } from "@automovie/config";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ILoftComposition } from "../loft-solid/ILoftComposition";
import type { ILoftSolid } from "../loft-solid/ILoftSolid";
import { prepareLoftSolid } from "../loft-solid/prepareLoftSolid";
import type { ILoftPlace } from "./ILoftPlace";
import type { ILoftStand } from "./ILoftStand";
import { listLoftStands } from "./listLoftStands";
import { prepareLoftSlide } from "./prepareLoftSlide";

interface IReads {
  charts: number;
  positions: number;
}

function tube(radius: number, winding: 1 | -1, reads: IReads): ILoftSolid {
  const z: number = winding * radius;
  const solid: ILoftSolid = prepareLoftSolid({
    detail: radius / 2,
    start: [0, -2 * radius, 0],
    end: [0, 2 * radius, 0],
    places: [2, 5, 6],
    rows: [-radius, 0, radius].map((y): AutoMovieVector3Tuple[] => [
      [radius, y, 0], [0, y, z], [-radius, y, 0], [0, y, -z],
    ]),
  });
  return {
    ...solid,
    get charts(): Float64Array {
      ++reads.charts;
      return solid.charts;
    },
    get positions(): Float64Array {
      ++reads.positions;
      return solid.positions;
    },
  };
}

test("shared loft charts are measured once per solid while each placement keeps its own handedness", () => {
  const reads: [IReads, IReads] = [{ charts: 0, positions: 0 }, { charts: 0, positions: 0 }];
  const solids: ILoftSolid[] = [tube(1, 1, reads[0]), tube(2, -1, reads[1])];
  for (const copies of [2, 4]) {
    for (const counter of reads) counter.charts = counter.positions = 0;
    const stands: ILoftStand[] = listLoftStands({
      type: "union", radius: 0,
      children: Array.from({ length: copies }, (_, i): ILoftComposition => ({
        type: "union", radius: 0,
        children: solids.map((solid, j): ILoftComposition.IPart => ({
          type: "part", name: `tube-${j}`, solid, root: 0,
          frame: {
            origin: [12 * i, 0, 6 * j],
            axes: [[i % 2 ? -1 : 1, 0, 0], [0, 1, 0], [0, 0, 1]],
          },
        })),
      })),
    });
    assert.equal(stands.length, 2 * copies);
    for (const counter of reads) {
      assert.equal(counter.charts, 1);
      assert.equal(counter.positions, 1);
    }
    for (const [id, stand] of stands.entries()) {
      const i: number = Math.floor(id / 2);
      const j: number = id % 2;
      const sign: number = i % 2 ? -1 : 1;
      const slide: ReturnType<typeof prepareLoftSlide> = prepareLoftSlide(stand);
      // At the first point +y along and +z around give +x outwards.
      assert.equal(slide.hand, j === 0 ? sign : -sign);
      const middle: ILoftPlace = slide.slide(5, 7 / 8, 0, 1 / 8);
      assert.equal(middle.station, 1);
      assert.equal(middle.turn, 0);
      assert.equal(middle.at[0], 12 * i + sign * (j + 1));
      assert.equal(middle.at[1], 0);
      assert.equal(middle.at[2], 6 * j);
      assert.ok(nclose(middle.normal[0], sign, ulps(1, 4)));

      const counter: IReads = reads[j]!;
      const before: number = counter.positions;
      const [length, share] = slide.between(3.5, 7 / 8, middle);
      assert.ok(length > 0);
      assert.equal(share, 1 / 8);
      // The four chords bound the girth below and the enclosing square bounds it above.
      const girth: number = slide.girth(5);
      assert.ok(girth >= 4 * Math.SQRT2 * (j + 1) && girth <= 8 * (j + 1));
      assert.equal(counter.positions, before);
      const landed: ILoftPlace = slide.slide(3.5, 7 / 8, length, share);
      assert.ok(nclose(landed.station, 1, ulps(6, 8)));
      assert.equal(landed.turn, 0);
    }
    for (const counter of reads) assert.equal(counter.charts, 1);
  }
});
