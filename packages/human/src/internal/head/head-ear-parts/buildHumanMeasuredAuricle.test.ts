import { AutoMovieGeometryConstruction } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieHumanBodyLaw } from "../../../generation/anatomy/AutoMovieHumanBodyLaw";
import { F_AVERAGE } from "../../test/people/F_AVERAGE";
import { M_AVERAGE } from "../../test/people/M_AVERAGE";
import { humanHeadEarFrameOf } from "../head-ear-frame/humanHeadEarFrameOf";
import { humanHeadMassPartSideAt } from "../head-mass-part/humanHeadMassPartSideAt";
import { humanHeadTreeLeaf } from "../head-tree/humanHeadTreeLeaf";
import { humanHeadTreeOf } from "../head-tree/humanHeadTreeOf";
import { humanHeadEarPartsOf } from "./humanHeadEarPartsOf";
import { fitHumanAuricleOutline } from "./fitHumanAuricleOutline";

test.each([F_AVERAGE, M_AVERAGE])("the realized antihelix bifurcates while the scapha separates it from the helix", (person) => {
  const params = structuredClone(person.params);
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
  const result = AutoMovieGeometryConstruction.realize(tree, {
    chord: 0.00005, skin: false, sources,
  });
  assert.deepEqual(result.diagnostics, []);
  for (const feature of features) {
    const side = feature.part.name === "auricle.left" ? "left" : "right";
    const sign = side === "left" ? 1 : -1;
    const frame = humanHeadEarFrameOf(plan, part, sign, ears[side], tops?.[side]);
    assert.ok(typeof feature.join === "object");
    const { cuts, seat } = fitHumanAuricleOutline(frame, plan, part, feature.join.count);
    // The attachment should reach the measured upper and lower ends of
    // the concha, projected onto the inclined ear's vertical axis.
    const heights = seat.port().outline.map(([height]) => height);
    const projected: number = frame.conchaLength * 2 * cuts.major / frame.length;
    assert.ok(Math.max(...heights) - Math.min(...heights) >= projected * seat.along[1],
      JSON.stringify({ span: Math.max(...heights) - Math.min(...heights), projected }));
    const surface = result.surfaces.find((s) => s.name === feature.part.name);
    assert.ok(surface?.point);
    const pole = feature.part.stations.at(-1)!;
    const rim = pole - cuts.major;
    // Locate both vertical supports independently of the authored
    // ellipse. Refine the coarse rim probes on the realized two-jet.
    const middle = pole / 2;
    const ends = [1, -1].map((direction) => {
      let best = -Infinity;
      let station = middle;
      let phase = 0;
      for (let i = 0; i < 48; ++i) {
        const angle = i * Math.PI / 24;
        const sample = surface.point!(middle, angle);
        assert.ok(sample.success);
        const ordinate = direction * sample.value[1];
        if (ordinate > best) {
          best = ordinate;
          phase = angle;
        }
      }
      for (let step = 0; step < 8; ++step) {
        const result = surface.jet(station, phase);
        assert.ok(result.success);
        const { u, v, uu, uv, vv } = result.value;
        const det = uu[1] * vv[1] - uv[1] ** 2;
        assert.ok(det > 0 && direction * uu[1] < 0);
        if (Math.hypot(u[1], v[1]) < 1e-8) return result.value.p;
        station -= (vv[1] * u[1] - uv[1] * v[1]) / det;
        phase -= (uu[1] * v[1] - uv[1] * u[1]) / det;
      }
      return assert.fail("No stationary support on " + side);
    });
    const length = Math.hypot(...ends[0]!.map((v, i) => v - ends[1]![i]!));
    assert.ok(Math.abs(length - ears[side].length * plan.scale) < 0.05, side + " length " + length);
    const bottom = ends[1]!;
    const scalp = humanHeadMassPartSideAt(part, bottom[1], bottom[0], sign);
    const gap: number = sign * (bottom[2] - scalp[2]);
    // The unsupported lobule should stay within the inferior helix envelope.
    // Banks and Cheney give 22 mm at the lower rim for at least 16 mm centrally.
    assert.ok(gap > 0 && gap <= frame.protrusion * 22 / 16, side + " lobule gap " + gap);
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
