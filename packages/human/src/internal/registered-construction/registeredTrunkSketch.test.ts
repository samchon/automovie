import assert from "node:assert/strict";

import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieHumanTrunkViews,
} from "@automovie/interface";
import { test } from "vitest";

import { humanTrunkSectionFamilyDefine } from "../trunk/trunk-section-family/humanTrunkSectionFamilyDefine";
import { prepareTrunkSectionFrame } from "./prepareTrunkSectionFrame";
import { registeredTrunkSketch } from "./registeredTrunkSketch";

const neutral: Parameters<typeof registeredTrunkSketch>[1] = [
  [10, 100, 0], [10, 200, 0], [10, 300, 0], [10, 400, 0],
];
const column: Parameters<typeof registeredTrunkSketch>[0] = [
  { bone: "hips", position: neutral[0] },
  { bone: "spine", position: neutral[1] },
  { bone: "chest", position: neutral[2] },
  { bone: "neck", position: neutral[3] },
];
const views: IAutoMovieHumanTrunkViews = {
  perineum: { x: 0, y: 0 },
  sites: [75, 150, 200, 250, 300, 350, 425].map((y: number): IAutoMovieHumanTrunkViews.ISite => ({
    site: String(y), y, half: 125, front: 110, back: -90,
    fullness: { type: "shoulder", shoulder: 0.5 },
  })),
  backProfile: [{ site: "back", y: 325, back: -95 }],
};

// All comparisons below use mm or unit directions on a 3-4-5 triangle.
// Allow binary64 rounding through projection and basis multiplication.
function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-12, actual + " != " + expected);
}

test("bone length changes station distance while direction rotates the transverse tissue frame", (): void => {
  const frame: IAutoMovieHumanSegmentFrame = prepareTrunkSectionFrame(
    [0, 0, 0], [0, 100, 0], [0, 0, 0], [120, 160, 0],
  )([10, 50, 7]);
  // Midpoint (60,80) + 10 mm normal to the segment, 7 mm left.
  near(frame.origin[0], 68);
  near(frame.origin[1], 74);
  near(frame.origin[2], 7);
  near(frame.axes[0][0], 0.8);
  near(frame.axes[0][1], -0.6);
  near(frame.axes[1][1], 0.8);
});

test("editing only thoracic direction transports the section centres but preserves tape dimensions", (): void => {
  const result: ReturnType<typeof registeredTrunkSketch> = registeredTrunkSketch(
    column.map((row) => row.bone === "chest" ? { ...row, position: [70, 280, 0] } : row),
    neutral, views, "human.skin",
  );
  assert.ok(result.success);
  const planes: ReturnType<typeof humanTrunkSectionFamilyDefine> =
    humanTrunkSectionFamilyDefine(result.value);
  const mid = planes.get("250")!;
  near(mid.origin[0], 40);
  near(mid.y, 240);
  near(mid.box.extents[0], 100);
  near(mid.box.extents[1], 125);
  near(planes.get("150")!.origin[0], 10);
  near(views.sites[3]!.back, -90);
});

test("a length edit carries the pelvic and neck extensions with their nearest joints", (): void => {
  const result: ReturnType<typeof registeredTrunkSketch> = registeredTrunkSketch(
    column.map((row, i) => ({ ...row, position: [10, 50 + 150 * i, 0] })),
    neutral, views, "human.skin",
  );
  assert.ok(result.success);
  near(result.value.perineum.y, -50);
  near(result.value.sites.at(-1)!.y, 525);
  near(result.value.backProfile![0]!.y, 387.5);
  near(result.value.sites[3]!.y, 275);
  near(result.value.sites[3]!.front, 110);
});

test("off-axis tapes stay ordered across both ends of a bent thoracic segment", () => {
  const bent = column.map((row) => row.bone === "chest"
    ? { ...row, position: [70, 280, 0] as AutoMovieVector3Tuple } : row);
  for (const offset of [-10, 10]) {
    const result = registeredTrunkSketch(bent, neutral, {
      ...views,
      sites: [100, 199.9, 200, 200.1, 250, 299.9, 300, 300.1, 400].map((y) => ({
        ...views.sites[0]!, site: String(y), y, front: 110 + offset, back: -90 + offset,
      })),
    }, "human.skin");
    assert.ok(result.success);
    const sites = result.value.sites;
    for (const [i, site] of sites.entries()) {
      if (i) assert.ok(site.y > sites[i - 1]!.y);
      near(site.front - site.back, 200);
    }
    // At the spine, average the vertical and 3-4-5 transverse axes.
    near(sites[2]!.y, 200 - 0.3 * offset);
    near(sites[2]!.front, 110 + 0.9 * offset);
    near(sites[4]!.y, 240 - 0.6 * offset);
    near(sites[4]!.front, 140 + 0.8 * offset);
    near(sites[0]!.front, 110 + offset);
    near(sites.at(-1)!.front, 110 + offset);
  }
});

test("matching stations need no re-fit and incomplete or inverted columns cannot drive a sketch", (): void => {
  const aligned: ReturnType<typeof registeredTrunkSketch> =
    registeredTrunkSketch(column, neutral, views, "human.skin");
  assert.ok(aligned.success);
  assert.equal(aligned.value, views);
  for (const invalid of [column.slice(1), [...column.slice(0, 1), {
    bone: "spine", position: column[2]!.position,
  }, ...column.slice(2)]]) {
    const result: ReturnType<typeof registeredTrunkSketch> =
      registeredTrunkSketch(invalid, neutral, views, "human.skin");
    assert.ok(!result.success);
    assert.equal(result.errors[0]!.segments[0], "bind");
  }
});
