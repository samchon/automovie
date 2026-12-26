import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieLoftSectionJet } from "../../../geometry/loft/IAutoMovieLoftSectionJet";
import { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";
import { listRoundLoftSections } from "../../test/engine/geometry/listRoundLoftSections";
import { readGeometryRefusal } from "../../test/engine/geometry/readGeometryRefusal";
import { requireLoftSample } from "../../test/engine/geometry/requireLoftSample";
import type { ISectionJet1 } from "../engineLoftSectionNative/ISectionJet1";
import { jet } from "./jet";
import { jet1 } from "./jet1";

describe("jet and jet1", () => {
  for (const { name, chain, station, centre, radius } of listRoundLoftSections())
    test(`read the circle of ${name} with its station derivatives`, () => {
      for (const phi of [0.3, 2.2, 4.4]) {
        const [c, s] = [AutoMovieGeometryMath.cos(phi), AutoMovieGeometryMath.sin(phi)];
        // The centre and the radius move with the station, the bearing does not.
        const [p, first, second] = [0, 1, 2].map((order) =>
          [centre[order]![0] + radius[order]! * c, centre[order]![1] + radius[order]! * s]);
        const read: IAutoMovieLoftSectionJet = requireLoftSample(jet(chain, station), phi);
        near(read.p, p!);
        near(read.s, first!);
        near(read.ss, second!);
        near(read.t, [-radius[0] * s, radius[0] * c]);
        near(read.tt, [-radius[0] * c, -radius[0] * s]);
        near(read.st, [-radius[1] * s, radius[1] * c]);
        const less: ISectionJet1 = requireLoftSample(jet1(chain, station), phi);
        near(less.p, p!);
        near(less.s, first!);
        near(less.t, [-radius[0] * s, radius[0] * c]);
      }
    });

  test("prepare nothing for a chain without section sources or a station without an owner", () => {
    const { chain } = listRoundLoftSections()[0]!;
    const { nativeSource: _, ...bare } = chain;
    for (const source of [bare, { ...bare, sectionSpans: [{ kind: "basis" as const, from: 0, to: 10 }] }])
      for (const read of [jet, jet1])
        assert.deepEqual(read(source, 3), { success: true, value: null });
  });

  test("pass on the refusal of a law that shares the station", () => {
    const { chain, station } = listRoundLoftSections().find(({ name }) => name === "a mixed span between a cylinder and a cone")!;
    const span = chain.sectionSpans![0]!;
    assert.ok(span.kind === "mixed" && span.basis.kind === "view");
    const broken: IAutoMovieLoftChain = { ...chain, sectionSpans: [{ ...span, basis: { ...span.basis, domain: [10, 0] } }] };
    for (const read of [jet, jet1])
      assert.match(readGeometryRefusal(read(broken, station)), /View source at station 6\.25 mm/);
  });
});

function near(actual: readonly number[], expected: readonly number[]): void {
  expected.forEach((x, i) => assert.ok(Math.abs(actual[i]! - x) <= 1e-12, `${i}: ${actual[i]} vs ${x}`));
}
