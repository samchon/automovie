import { AutoMovieCoreConstruction } from "@automovie/core";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieHumanBodyLaw } from "../../../generation/anatomy/AutoMovieHumanBodyLaw";
import { F_AVERAGE } from "../../test/people/F_AVERAGE";
import { humanHeadEarFrameOf } from "../head-ear-frame/humanHeadEarFrameOf";
import { humanHeadTreeLeaf } from "../head-tree/humanHeadTreeLeaf";
import { humanHeadTreeOf } from "../head-tree/humanHeadTreeOf";
import { humanHeadEarPartsOf } from "./humanHeadEarPartsOf";
import { prepareHumanAuricleCuts } from "./prepareHumanAuricleCuts";
import { prepareHumanAuricleSeat } from "./prepareHumanAuricleSeat";

test("the realized antihelix bifurcates while the scapha separates it from the helix", () => {
  const params = structuredClone(F_AVERAGE.params);
  const ears = params.head.earPair;
  for (const [side, length, breadth] of [["left", 50, 22], ["right", 75, 35]] as const) {
    const ear = ears[side];
    ears[side] = { length, breadth, protrusion: ear.protrusion * length / ear.length };
  }
  const head = AutoMovieHumanBodyLaw.prepareSources(params).headSource();
  assert.ok(head.success);
  const { plan, part } = head.value.source.tapeInvariant;
  const tops = head.value.places.ears;
  const features = humanHeadEarPartsOf(plan, part, ears, tops);
  const sources = new Map([[part.name, part]]);
  for (const feature of features) sources.set(feature.part.name, feature.part);
  const tree = humanHeadTreeOf({
    massView: humanHeadTreeLeaf(part),
    parts: features.map((feature) => ({
      feature, view: humanHeadTreeLeaf(feature.part),
      get loft(): never { throw new Error("Unexpected raw loft request"); },
    })),
  });
  const result = AutoMovieCoreConstruction.realize(tree, {
    chord: 0.00005, skin: false, sources,
  });
  assert.deepEqual(result.diagnostics, []);
  for (const feature of features) {
    const side = feature.part.name === "auricle.left" ? "left" : "right";
    const sign = side === "left" ? 1 : -1;
    const frame = humanHeadEarFrameOf(plan, part, sign, ears[side], tops?.[side]);
    assert.ok(typeof feature.join === "object");
    const seat = prepareHumanAuricleSeat(
      frame, plan, part, prepareHumanAuricleCuts(frame), feature.join.count,
    );
    const surface = result.surfaces.find((s) => s.name === feature.part.name);
    assert.ok(surface?.point);
    const pole = feature.part.stations.at(-1)!;
    const rim = pole - frame.length / 2;
    // On the actual surface count components above the tilted bowl rim
    // by ten chord errors (0.5 mm). Follow the same components through
    // adjacent radial sections. Independent floating tubes cannot pass.
    let previous: [number, number][] = [];
    for (let degree = 0; degree <= 90; degree += 3) {
      const ranges: [number, number][] = [];
      let active = false;
      for (let i = 0; i < 100; i++) {
        const point = surface.point(rim + (pole - rim) * i / 100, -sign * degree * Math.PI / 180);
        assert.ok(point.success);
        const dx = point.value[0] - seat.x;
        const dy = point.value[1] - seat.y;
        const u = dx * seat.along[0] + dy * seat.along[1];
        const v = dx * seat.across[0] + dy * seat.across[1];
        const base = seat.floor + frame.conchaDepth + u * seat.slopeU + v * seat.slopeV;
        if (sign * point.value[2] - base <= 0.5) active = false;
        else {
          if (!active) ranges.push([i, i]);
          else ranges.at(-1)![1] = i;
          active = true;
        }
      }
      assert.ok(ranges.length === 2 || ranges.length === 3);
      if (degree === 0) assert.equal(ranges.length, 3);
      if (degree === 90) assert.equal(ranges.length, 2);
      if (previous.length) assert.ok(ranges.length <= previous.length);
      for (const [k, [start, end]] of previous.entries())
        assert.ok(ranges.some(([a, b], j) =>
          (k === 0) === (j === 0) && a <= end && start <= b,
        ), side + " disconnected at " + degree);
      previous = ranges;
    }
  }
});
