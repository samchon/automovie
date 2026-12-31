import { nclose } from "@automovie/config";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_TOE_FORMS } from "./HUMAN_TOE_FORMS";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import type { IHumanNail } from "./IHumanNail";
import { drawHumanNail } from "./drawHumanNail";
import { layHumanNail } from "./layHumanNail";

test("both surfaces of the nail use the same samples of a round digit", (): void => {
  const form = HUMAN_TOE_FORMS.bigtoe!;
  for (const radius of [8, 6]) {
    let samples: number = 0;
    const tube: IHumanLimbTube = {
      reach: form.skin.reach, girdle: radius,
      frame: (place) => ({ origin: [0, 20 * place, 0], side: [1, 0, 0], front: [0, 0, 1], along: [0, 1, 0] }),
      at: (place, direction): AutoMovieVector3Tuple => {
        ++samples;
        const turn: number = direction * Math.PI / 180;
        return [radius * AutoMovieGeometryMath.cos(turn), 20 * place, radius * AutoMovieGeometryMath.sin(turn)];
      },
      placeOf: ([, y]) => y / 20,
      bearing: () => ({ direction: 90, out: [0, 0, 1] }),
      over: ([x, , z]) => AutoMovieGeometryMath.hypot(x, z) - radius,
    };
    const nail: IHumanNail = layHumanNail(form, tube);
    samples = 0;
    let normals: number = 0;
    let stations: number = 0;
    const bearings: number[][] = [];
    const sketch = drawHumanNail({
      ...nail,
      placeAt: (share) => {
        ++stations;
        return nail.placeAt(share);
      },
      out: (place, direction) => {
        if (normals % 19 === 0) bearings.push([]);
        bearings.at(-1)!.push(direction);
        ++normals;
        return nail.out(place, direction);
      },
    }, tube);
    const reads: number = samples;
    assert.deepEqual(sketch, drawHumanNail(nail, tube));
    assert.deepEqual(sketch.nail?.turns, bearings);
    assert.equal(sketch.nail!.places.length, sketch.rows.length - 3);
    assert.equal(sketch.nail!.places.at(-1), nail.placeAt(1));
    // One station per section plus the two endpoints and midpoint of the stiff axis.
    assert.ok(stations <= bearings.length + 3);
    // On a cylinder the plate's middle is parallel to the axis with a
    // thickness of 45 percent of its half breadth. Its sides mirror each other.
    for (const row of sketch.rows.slice(0, -3)) {
      assert.ok(nclose(row[9]![2] - row.at(-1)![2], 0.45 * nail.wide, 1e-9));
      for (let i = 0; i < 9; ++i) {
        assert.ok(nclose(row[i]![0], -row[18 - i]![0], 1e-9));
        assert.ok(nclose(row[i]![2], row[18 - i]![2], 1e-9));
      }
    }
    // Eleven sections each sample seventeen outer places and two banks.
    // Only the banks, not the entire section, are needed from either neighbour.
    assert.equal(normals, 209);
    // The stiff centre is common to all eleven sections.
    assert.equal(reads, 1250);
  }
});
