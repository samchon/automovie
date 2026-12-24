import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { cutGarment } from "../../internal/test/archetypes/cutGarment";
import { listUnnamedMeasures } from "../../internal/test/archetypes/listUnnamedMeasures";
import { AutoMovieArchetypeTrousers } from "./AutoMovieArchetypeTrousers";

function even(value: number): AutoMovieArchetypeTrousers.IQuarters {
  return {
    frontLeft: value,
    frontRight: value,
    backLeft: value,
    backRight: value,
  };
}

const leg: AutoMovieArchetypeTrousers.ILeg = {
  thigh: 0.5,
  ease: 0.04,
  knee: 0.34,
  kneeGirth: 0.38,
  hem: 0.4,
  passage: 0.33,
  inseam: 0.72,
};

/** A plain pair of trousers cut for a 0.76 m waist and a 0.92 m seat. */
const params: AutoMovieArchetypeTrousers.IParams = {
  density: 0.2,
  pockets: { front: true, back: true },
  waist: even(0.19),
  waistEase: even(0),
  seat: even(0.23),
  seatEase: even(0.01),
  crotch: { front: 0.335, back: 0.355 },
  crotchEase: { front: 0, back: 0.01 },
  centre: { front: 0.01, back: 0.03 },
  rise: 0.32,
  depth: 0.17,
  band: 0.035,
  left: leg,
  right: leg,
  segments: 12,
  levels: [],
  darts: [
    { quarter: "backLeft", intake: 0.02, depth: 0.1, centre: 0.08 },
    { quarter: "backRight", intake: 0.02, depth: 0.1, centre: 0.08 },
  ],
  allowance: { seam: 0.01, waist: 0.01, hem: 0.03 },
};

describe("AutoMovieArchetypeTrousers", (): void => {
  it("cuts a pair from a wearer's measures", (): void => {
    assert.equal(cutGarment(AutoMovieArchetypeTrousers.draft({ file: "src/models/garment/AutoMovieArchetypeTrousers.test.ts", line: 52, column: 29 }, params)).success, true);
  });

  it("cuts the same pair whichever leg is longer, one quarter changed apart", (): void => {
    const longer = { ...leg, inseam: 0.78 };
    assert.equal(
      cutGarment(AutoMovieArchetypeTrousers.draft({ file: "src/models/garment/AutoMovieArchetypeTrousers.test.ts", line: 58, column: 18 }, { ...params, left: longer })).success,
      true,
    );
    assert.equal(
      cutGarment(AutoMovieArchetypeTrousers.draft({ file: "src/models/garment/AutoMovieArchetypeTrousers.test.ts", line: 62, column: 18 }, { ...params, right: longer })).success,
      true,
    );
  });

  it("cuts the outseam above the seat as long as the wearer's side", (): void => {
    for (const side of [0.175, 0.185]) {
      const cut = cutGarment(AutoMovieArchetypeTrousers.draft({ file: "src/models/garment/AutoMovieArchetypeTrousers.test.ts", line: 70, column: 30 }, { ...params, side }));
      assert.ok(cut.success, JSON.stringify(cut));
      for (const id of ["leftBack", "rightBack"]) {
        const { points } = cut.value.pattern.panels.find((panel) => panel.id === id)!.edges.find((edge) => edge.id === "outseam.hip")!;
        const length = points.slice(1).reduce((sum, b, i) => sum + Math.hypot(b.x - points[i]!.x, b.y - points[i]!.y), 0);
        assert.ok(Math.abs(length - side) < 1e-9, `${id}: ${length} for ${side}`);
      }
    }
  });

  it("refuses a leg whose inseam is shorter than the rise below the fork", (): void => {
    assert.equal(
      cutGarment(AutoMovieArchetypeTrousers.draft({ file: "src/models/garment/AutoMovieArchetypeTrousers.test.ts", line: 69, column: 18 }, {
        ...params,
        left: { ...leg, inseam: -0.1 },
      })).success,
      false,
    );
  });

  it("names each measure that is no number by its public field", (): void => {
    assert.deepEqual(
      listUnnamedMeasures(
        {
          ...params,
          spacing: 0.05,
          levels: [{ drop: 0.1, arcs: even(0.21), ease: even(0.01) }],
        },
        (changed) => AutoMovieArchetypeTrousers.draft({ file: "src/models/garment/AutoMovieArchetypeTrousers.test.ts", line: 86, column: 22 }, changed),
      ),
      [],
    );
  });

  it("refuses a dart below the full seat with the depth it was given", (): void => {
    const cut = cutGarment(AutoMovieArchetypeTrousers.draft({ file: "src/models/garment/AutoMovieArchetypeTrousers.test.ts", line: 93, column: 28 }, {
      ...params,
      darts: [{ quarter: "backLeft", intake: 0.02, depth: 0.2, centre: 0.08 }],
    }));
    assert.ok(!cut.success);
    assert.deepEqual(
      cut.errors.map((error) => [error.path, error.value]),
      [["$.darts[0].depth", 0.2]],
    );
  });

  it("refuses a seat ease that takes the seat narrower than the waist", (): void => {
    assert.equal(
      cutGarment(AutoMovieArchetypeTrousers.draft({ file: "src/models/garment/AutoMovieArchetypeTrousers.test.ts", line: 106, column: 18 }, { ...params, seatEase: even(-0.2) }))
        .success,
      false,
    );
  });

  it("opens the front's centre seam by a fly whose teeth meet", (): void => {
    const draft = (fly?: readonly number[]) => cutGarment(AutoMovieArchetypeTrousers.draft({ file: "src/models/garment/AutoMovieArchetypeTrousers.test.ts", line: 126, column: 70 }, { ...params, fly }));
    const [sewn, cut] = [draft(), draft([0.3, 0.65])];
    assert.ok(sewn.success && cut.success, JSON.stringify([sewn, cut]));
    const { closures, seams, topology } = cut.value;
    assert.deepEqual(closures.map(({ id }) => id), ["fly.0", "fly.1", "fly.waist"]);
    for (const { left, right } of closures) {
      assert.ok(Math.abs(left.point.x + right.point.x) < 1e-9 && Math.abs(left.point.y - right.point.y) < 1e-9);
    }
    const heights = closures.map(({ left }) => left.point.y);
    assert.ok(heights[0]! < heights[1]! && heights[1]! < heights[2]!, `${heights}`);
    assert.deepEqual(seams.find(({ id }) => id === "FrontRise")!.a.map(({ edge }) => edge), ["crotch"]);
    // The fly and the waist bound one opening, and each hem its own.
    assert.deepEqual(topology!.rims.map(({ names }) => [...new Set(names)].sort()).sort(),
      [["fly", "waist"], ["left.cuff"], ["right.cuff"]]);
    // It takes nothing from the cut.
    assert.equal(cut.value.solution["left.front.turn"], sewn.value.solution["left.front.turn"]);
    const refused = draft([0.5, 0.5]);
    assert.ok(!refused.success);
    assert.deepEqual(refused.errors.map(({ path }) => path), ["$.fly[1]"]);
  });

  it("names where hands take the waistband, the hems and the pockets it has", (): void => {
    const plain: string[] = ["hemLeft", "hemRight", "waistbandFront"];
    const sites = (pockets: AutoMovieArchetypeTrousers.IPockets): string[] => {
      const cut = cutGarment(AutoMovieArchetypeTrousers.draft({ file: "src/models/garment/AutoMovieArchetypeTrousers.test.ts", line: 115, column: 30 }, { ...params, pockets }));
      assert.ok(cut.success, JSON.stringify(cut));
      return cut.value.sites.map(({ id }) => id).sort();
    };
    assert.deepEqual(sites({ front: true, back: true }), [...plain, "pocketBackLeft", "pocketBackRight", "pocketFrontLeft", "pocketFrontRight"].sort());
    assert.deepEqual(sites({ front: false, back: true }), [...plain, "pocketBackLeft", "pocketBackRight"].sort());
    assert.deepEqual(sites({ front: false, back: false }), plain);
  });
});
