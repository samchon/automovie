import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieLoftSectionPhase } from "../../../geometry/loft/IAutoMovieLoftSectionPhase";
import { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";
import { listRoundLoftSections } from "../../test/engine/geometry/listRoundLoftSections";
import { readGeometryRefusal } from "../../test/engine/geometry/readGeometryRefusal";
import { requireLoftSample } from "../../test/engine/geometry/requireLoftSample";
import { phase } from "./phase";
import { point } from "./point";

describe("phase and point", () => {
  for (const { name, chain, station, centre: [centre], radius: [radius] } of listRoundLoftSections())
    test(`read the circle of ${name}`, () => {
      for (const phi of [0.3, 2.2, 4.4]) {
        const [c, s] = [radius * AutoMovieGeometryMath.cos(phi), radius * AutoMovieGeometryMath.sin(phi)];
        const read: IAutoMovieLoftSectionPhase = requireLoftSample(phase(chain, station), phi);
        near(read.p, [centre[0] + c, centre[1] + s]);
        near(read.t, [-s, c]);
        near(read.tt, [-c, -s]);
        near(requireLoftSample(point(chain, station), phi), [centre[0] + c, centre[1] + s]);
      }
    });

  test("prepare nothing for a chain without section sources or a station without an owner", () => {
    const { chain } = listRoundLoftSections()[0]!;
    const { nativeSource: _, ...bare } = chain;
    for (const source of [bare, { ...bare, sectionSpans: [{ kind: "basis" as const, from: 0, to: 10 }] }])
      for (const read of [phase, point])
        assert.deepEqual(read(source, 3), { success: true, value: null });
  });

  test("pass on the refusal of a law that shares the station", () => {
    const { chain, station } = listRoundLoftSections().find(({ name }) => name === "a mixed span between a cylinder and a cone")!;
    const span = chain.sectionSpans![0]!;
    assert.ok(span.kind === "mixed" && span.basis.kind === "view");
    const broken: IAutoMovieLoftChain = { ...chain, sectionSpans: [{ ...span, basis: { ...span.basis, domain: [10, 0] } }] };
    for (const read of [phase, point])
      assert.match(readGeometryRefusal(read(broken, station)), /View source at station 6\.25 mm/);
  });
});

function near(actual: readonly number[], expected: readonly number[]): void {
  expected.forEach((x, i) => assert.ok(Math.abs(actual[i]! - x) <= 1e-12, `${i}: ${actual[i]} vs ${x}`));
}
