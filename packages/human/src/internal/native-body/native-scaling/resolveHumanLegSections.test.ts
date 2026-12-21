import type { IAutoMovieHumanConicLoft } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { editNativeSections } from "../../../executable/capture/editNativeSections";
import { humanConicLoftSource } from "../../conic/conic-loft/humanConicLoftSource";
import { humanConicSectionLimb } from "../../conic/conic-section/humanConicSectionLimb";
import { resolveHumanLegSections } from "./resolveHumanLegSections";

test("a leg edit names an exposed bone section and copies its calipers", () => {
  const size = { depth: 12, breadth: 10 };
  const leg = { knee: size, calf: size, ankle: size };
  const section = { bone: "tibia", fraction: 0.4, ...size };
  const edited = editNativeSections({ leg }, { legSections: [section] });
  assert.deepEqual(edited.legSections, [section]);
  assert.notEqual(edited.legSections![0], section);
  for (const legSections of [
    [], [section, section], [{ ...section, fraction: 0 }], [{ ...section, fraction: 1 }],
    [{ ...section, depth: 0 }], [{ ...section, breadth: Infinity }],
    [{ ...section, bone: "thumb.distal" }], [{ ...section, length: 4 }],
  ]) assert.throws(() => editNativeSections({ leg }, { legSections }));
});

test("toe and thigh sections use independent material paths and full supports", () => {
  const knots = [0, 10, 20, 30];
  const leg: IAutoMovieHumanConicLoft.IFamily = {
    name: "leg", centres: [[0, 0, 0], [0, -30, 0]], halves: [], up: [1, 0, 0],
    layout: humanConicSectionLimb(0), knots,
    values: [6, 0, 0, 5, -6, 0, 0, -5, 0.4, 0.4, 0.4, 0.4].map((x) => knots.map(() => x)),
  };
  const toe: IAutoMovieHumanConicLoft.IFamily = {
    ...leg, name: "toe.big", centres: [[10, -40, 0], [25, -40, 0], [40, -40, 0]],
    halves: [2], up: [0, 1, 0],
  };
  const result = resolveHumanLegSections([
    { bone: "femur", fraction: 0.75, depth: 12, breadth: 10 },
    { bone: "bigtoe.distal", fraction: 0.5, depth: 12, breadth: 8 },
    { bone: "bigtoe.proximal", fraction: 0.5, depth: 9, breadth: 10 },
    { bone: "femur", fraction: 0.25, depth: 12, breadth: 15 },
  ], {
    body: { leg }, digits: [{ family: toe }],
    // The path runs four millimetres beyond the anatomical pad.
    point(name: string): [number, number, number] {
      assert.equal(name, "bigtoePad");
      return [36, -40, 0];
    },
  },
  new Map([leg, toe].map((family) => [family.name, humanConicLoftSource(family)])));
  for (const [name, expected] of [
    ["leg", [[7.5, 1, 1.5], [22.5, 1, 1]]],
    ["toe.big", [[7.5, 0.75, 1], [20.5, 1, 0.8]]],
  ] as const) {
    const sites = result.get(name)!;
    assert.equal(sites.length, expected.length);
    for (const [i, [station, depth, breadth]] of expected.entries()) {
      const [s, ratios] = sites[i]!;
      assert.ok(Math.abs(s - station) < 1e-10);
      assert.deepEqual(ratios, [depth, breadth]);
    }
  }
});
