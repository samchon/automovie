import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { reflectHumanPoint } from "../reflectHumanPoint";
import { borderHumanJaw } from "./borderHumanJaw";
import { closeHumanHead } from "./closeHumanHead";

test("a curved neck and cheek meet their rounds tangentially on each fitted meridian", () => {
  let sections = 0;
  const close = closeHumanHead(
    (p) => [60, 100 * p, 65 + 100 * (p - 1.4) ** 2],
    {
      up: 210, middle: 0, square: 0, hollow: { up: 125, place: 1.25 },
      breadth: () => 70, lean: 0, line: () => -45, close: (point) => point,
      nape: (p, d) => {
        if (d === -45 && p < 1.25) ++sections;
        return [40 + 20 * (p - 1) ** 2, 100 * p, d / 2 + 25 * (p - 1.25)];
      },
    },
    {
      tragion: [70, 200, 0], gonion: [60, 142, 20],
      menton: [0, 129, 75], cervical: [0, 100, 45], throatPlace: 1,
    },
  );
  let reads = 0;
  const fit = (shift: number) => close(([x, y, z]) => {
    ++reads;
    return [x, y, z + shift];
  });
  const skin = fit(0);
  const { place, border } = borderHumanJaw(45);
  const mid = (place + border) / 2;
  const point = skin(mid, 45);
  const prepared = reads;
  assert.ok(prepared > 0);
  for (const count of [8, 16])
    for (let i = 0; i < count; ++i) {
      const p = place + (border - place) * i / count;
      assert.deepEqual(skin(p, 135), reflectHumanPoint(skin(p, 45)));
    }
  assert.equal(reads, prepared);
  assert.ok(skin(mid, 46)[2] !== point[2]);
  assert.equal(reads, 2 * prepared);
  assert.ok(fit(1)(mid, 45)[2] > point[2]);
  assert.equal(reads, 3 * prepared);
  assert.deepEqual(skin(mid, 45), point);

  // The back of this neck moves forward by 25 mm per 100 mm of rise.
  // The first micron above the hollow must have that same inclination.
  const hollow = skin(1.25, -45);
  const earlier = sections;
  const above = skin(1.25001, -45);
  for (let i = 1; i <= 16; ++i) {
    const p = 1.25 + i / 100;
    assert.deepEqual(skin(p, 225), reflectHumanPoint(skin(p, -45)));
  }
  assert.equal(sections - earlier, 1);
  assert.ok(Math.abs((above[2] - hollow[2]) / (above[1] - hollow[1]) - 0.25) < 0.001);

  // At 100 mm per station, these secants span a tenth of a micron.
  // Even at a 1 mm radius their directions differ by under 0.001 radian.
  for (const at of [place, border]) {
    const here = skin(at, 45);
    const a = V.unit(V.sub(here, skin(at - 1e-6, 45)))!;
    const b = V.unit(V.sub(skin(at + 1e-6, 45), here))!;
    assert.ok(V.norm(V.sub(a, b)) < 0.001);
  }
});
