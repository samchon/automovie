import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { assertGarmentFields } from "../../internal/test/archetypes/assertGarmentFields";
import { assertGarmentGirth } from "../../internal/test/archetypes/assertGarmentGirth";
import { cutGarment } from "../../internal/test/archetypes/cutGarment";
import { AutoMovieArchetypeSock } from "./AutoMovieArchetypeSock";

/** A crew sock for an adult's foot. */
const PARAMS: AutoMovieArchetypeSock.IParams = {
  foot: 0.22,
  ankle: 0.2,
  cuff: 0.19,
  length: 0.25,
  ankleHeight: 0.14,
  height: 0.25,
  allowance: { seam: 0.005, cuff: 0.01 },
  density: 0.2,
  segments: 8,
};

function cut(change: Partial<AutoMovieArchetypeSock.IParams> = {}): ReturnType<typeof cutGarment> {
  return cutGarment(AutoMovieArchetypeSock.draft(undefined, { ...PARAMS, ...change }));
}

describe("AutoMovieArchetypeSock", (): void => {
  it("cuts two halves held at the cuff and names where hands take it", (): void => {
    const sock = cut();
    assert.ok(sock.success, sock.success ? "" : JSON.stringify(sock));
    assert.equal(sock.value.outlines.length, 2);
    assertGarmentGirth(sock.value, "cuff", PARAMS.cuff);
    assert.equal(sock.value.holds.length, 1);
    assert.deepEqual(
      sock.value.sites.map(({ id }) => id).sort(),
      ["heel", "leftCuff", "mouth", "rightCuff", "toe"],
    );
  });

  it("turns a heel out behind the leg and keeps the length from heel to toe", (): void => {
    const sock = cut({ pouch: 0.03, heel: 0.04, toe: 0.07 });
    assert.ok(sock.success, sock.success ? "" : JSON.stringify(sock));
    // The right half's chart is not mirrored.
    const { edges } = sock.value.pattern.panels.find(({ id }) => id === "right")!;
    const start = (id: string) => edges.find((edge) => edge.id === id)!.points[0]!;
    assert.deepEqual(start("back"), { x: 0.03, y: PARAMS.height });
    assert.deepEqual(start("pouch"), { x: 0.03, y: PARAMS.ankleHeight });
    assert.deepEqual(start("heel"), { x: 0, y: 0.04 });
    assert.deepEqual(start("sole"), { x: 0.04, y: 0 });
    assert.ok(Math.abs(start("toe").x - (PARAMS.length - 0.07)) < 1e-12);
    const xs = edges.flatMap(({ points }) => points.map(({ x }) => x));
    assert.ok(Math.abs(Math.max(...xs) - Math.min(...xs) - PARAMS.length) < 1e-12);
    // One seam closes the whole profile but the cuff.
    assert.equal(sock.value.topology!.rims.length, 1);
    assert.ok(sock.value.topology!.rims[0]!.names.every((name) => name === "cuff"));
  });

  it("reports the public limits of the foot, leg and allowances", (): void => {
    // Explicit rounds keep the heel and toe independent of the missing foot girth.
    assertGarmentFields(cut({
      foot: 0, ankle: 0, cuff: 0, heel: 0.04, toe: 0.055,
      density: 0, segments: 1, spacing: 0,
    }), ["$.ankle", "$.cuff", "$.density", "$.foot", "$.segments", "$.spacing"]);

    // A 140 mm sole clears both rounds but falls short of the instep.
    assertGarmentFields(cut({
      height: 0, ankleHeight: PARAMS.foot / 2, length: 0.14,
      allowance: { seam: -0.005, cuff: -0.01 },
    }), ["$.allowance.cuff", "$.allowance.seam", "$.ankleHeight", "$.height", "$.length"]);
  });

  it("refuses a foot that its profile cannot have", (): void => {
    const refused: readonly (readonly [string, Partial<AutoMovieArchetypeSock.IParams>])[] = [
      ["$.length", { length: 0.1 }],
      ["$.ankleHeight", { ankleHeight: 0.1 }],
      ["$.ankleHeight", { ankleHeight: 0.26 }],
      ["$.cuff", { cuff: 0 }],
      ["$.heel", { heel: 0.15 }],
      ["$.toe", { toe: 0 }],
      ["$.pouch", { pouch: -0.01 }],
      ["$.length", { pouch: 0.08 }],
      ["$.segments", { segments: 1 }],
    ];
    for (const [path, change] of refused) {
      const sock = cut(change);
      assert.ok(!sock.success, path);
      assert.ok(sock.errors.some((error) => error.path === path), JSON.stringify(sock.errors));
    }
  });

  it("trims a turn into the leg that is tighter than its seam without crossing itself", (): void => {
    // The 8-segment quadratic Bézier turn is 5 mm long and high under a 5 mm seam allowance;
    // its first and last chord normals (1, 15) and (15, 1) intersect at exact offset
    // `seam * (1 + sqrt(226)) / 16` past the corner `(ankle / 2, foot / 2)`.
    const sock = cut({ ankleHeight: 0.115 });
    assert.ok(sock.success, sock.success ? "" : JSON.stringify(sock));
    assert.equal(sock.value.outlines.length, 2);
    for (const outline of sock.value.outlines) assert.ok(outline.cutArea > outline.grossArea);
    const right = sock.value.outlines.find(({ panel }) => panel === "right")!;
    const xs: number[] = right.points.map(({ x }) => x);
    const ys: number[] = right.points.map(({ y }) => y);
    assert.ok(Math.abs(Math.min(...xs) + PARAMS.allowance.seam) < 1e-12);
    assert.ok(Math.abs(Math.min(...ys) + PARAMS.allowance.seam) < 1e-12);
    assert.ok(Math.abs(Math.max(...ys) - (PARAMS.height + PARAMS.allowance.cuff)) < 1e-12);
    const slope: number = 2 * PARAMS.segments - 1;
    const corner: number = (PARAMS.allowance.seam * (1 + Math.sqrt(slope * slope + 1))) / (slope + 1);
    const cornerX: number = PARAMS.ankle / 2 + corner;
    const cornerY: number = PARAMS.foot / 2 + corner;
    assert.ok(
      right.points.some(
        (point) => Math.abs(point.x - cornerX) < 1e-12 && Math.abs(point.y - cornerY) < 1e-12,
      ),
      JSON.stringify(right.points),
    );
  });

  it("carries the author's fabric properties onto the cut", (): void => {
    const fabric: NonNullable<AutoMovieArchetypeSock.IParams["fabric"]> = {
      id: "merino-rib",
      thickness: 0.0018,
      warp: 320,
      weft: 140,
      shear: 45,
      bending: 0.00003,
      damping: 0.02,
      friction: 0.5,
    };
    const plain = cut();
    const knit = cut({ fabric });
    assert.ok(plain.success && knit.success, JSON.stringify([plain, knit]));
    assert.equal(plain.value.fabric, undefined);
    assert.deepEqual(knit.value.fabric, fabric);
  });
});
