import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { cutGarment } from "../../internal/test/archetypes/cutGarment";
import { listUnnamedMeasures } from "../../internal/test/archetypes/listUnnamedMeasures";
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
    assert.ok(sock.success, JSON.stringify(sock));
    assert.equal(sock.value.outlines.length, 2);
    assert.equal(sock.value.holds.length, 1);
    assert.deepEqual(
      sock.value.sites.map(({ id }) => id).sort(),
      ["heel", "leftCuff", "mouth", "rightCuff", "toe"],
    );
  });

  it("turns a heel out behind the leg and keeps the length from heel to toe", (): void => {
    const sock = cut({ pouch: 0.03, heel: 0.04, toe: 0.07 });
    assert.ok(sock.success, JSON.stringify(sock));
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

  it("names each measure that is no number by its public field", (): void => {
    assert.deepEqual(
      listUnnamedMeasures({ ...PARAMS, spacing: 0.02 }, (changed) =>
        AutoMovieArchetypeSock.draft(undefined, changed),
      ),
      [],
    );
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
    // The turn is 5 mm long and high under a 5 mm seam allowance; its cut line trims cleanly
    // at the intersection of the instep and shin offsets `(0.105, 0.115)`.
    const sock = cut({ ankleHeight: 0.115 });
    assert.ok(sock.success, JSON.stringify(sock));
    assert.equal(sock.value.outlines.length, 2);
    for (const outline of sock.value.outlines) assert.ok(outline.cutArea > outline.grossArea);
    const right = sock.value.outlines.find(({ panel }) => panel === "right")!;
    assert.ok(
      right.points.some(
        (point) => Math.abs(point.x - 0.105) < 1e-12 && Math.abs(point.y - 0.115) < 1e-12,
      ),
      JSON.stringify(right.points),
    );
  });
});
