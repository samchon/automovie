import { AutoMovieEngineViewSection } from "@automovie/engine";
import type { IAutoMovieHumanTrunkSectionFamily, IAutoMovieHumanTrunkViews } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanTrunkSectionFamilyAt } from "./humanTrunkSectionFamilyAt";

describe("humanTrunkSectionFamilyAt", () => {
  const circle: IAutoMovieHumanTrunkViews.ISite = {
    site: "circle",
    y: 20,
    half: 10,
    front: 14,
    back: -6,
    fullness: { type: "girth", girth: 20 * Math.PI },
  };

  test("solves a girth to the shoulder whose section keeps it, a circle's 2 pi r", () => {
    const plane: IAutoMovieHumanTrunkSectionFamily.IPlane = humanTrunkSectionFamilyAt(circle);
    // Depth (front - back) / 2 = 10 and half 10: the box of a 10 mm circle.
    assert.deepEqual(plane.box.extents, [10, 10, 10, 10]);
    assert.deepEqual(plane.origin, [4, 0]);
    const fullness: IAutoMovieHumanTrunkSectionFamily.IFullness = plane.resolve();
    assert.ok(fullness.fullness !== null && fullness.fullness.type === "shoulder");
    assert.ok(Math.abs(fullness.fullness.shoulder - AutoMovieEngineViewSection.ELLIPSE) < 1e-6);
    const length: number | null = AutoMovieEngineViewSection.length(plane.section(fullness.fullness.shoulder));
    assert.ok(length !== null && Math.abs(length - 20 * Math.PI) < 1e-5);
    // A second read returns the same resolution.
    assert.equal(plane.resolve(), fullness);
  });

  test("keeps an authored shoulder and centres an authored box at its back", () => {
    const plane: IAutoMovieHumanTrunkSectionFamily.IPlane = humanTrunkSectionFamilyAt({
      ...circle,
      sectionBox: { extents: [12, 9, 8, 9] },
      fullness: { type: "shoulder", shoulder: 0.6 },
    });
    assert.deepEqual(plane.origin, [2, 0]);
    assert.deepEqual(plane.resolve(), { fullness: { type: "shoulder", shoulder: 0.6 }, diagnostics: [] });
  });

  test("passes on the engine's clamp to its reach when the tape lies outside it", () => {
    // A 20 by 20 mm box's reach starts above its rhombus, 2 hypot(20, 20) mm, so a 1 mm tape lies below it.
    const fullness: IAutoMovieHumanTrunkSectionFamily.IFullness = humanTrunkSectionFamilyAt({
      ...circle,
      fullness: { type: "girth", girth: 1 },
    }).resolve();
    assert.ok(fullness.fullness !== null && fullness.fullness.type === "shoulder");
    assert.ok(fullness.fullness.shoulder < AutoMovieEngineViewSection.ELLIPSE);
    assert.deepEqual(
      fullness.diagnostics.map((d): [string, number, string] => [d.producer, d.level, d.contract]),
      [["view.trunk circle", 2, "girth in reach"]],
    );
  });

  test("reuses an equivalent previous plane's resolution and range, and only those", () => {
    let resolutions: number = 0;
    let ranges: number = 0;
    const previous: IAutoMovieHumanTrunkSectionFamily.IPlane = humanTrunkSectionFamilyAt(circle);
    const counted: IAutoMovieHumanTrunkSectionFamily.IPlane = {
      ...previous,
      resolve: (): IAutoMovieHumanTrunkSectionFamily.IFullness => {
        resolutions++;
        return previous.resolve();
      },
      range: (): ReturnType<IAutoMovieHumanTrunkSectionFamily.IPlane["range"]> => {
        ranges++;
        return previous.range();
      },
    };
    const same: IAutoMovieHumanTrunkSectionFamily.IPlane = humanTrunkSectionFamilyAt({ ...circle, y: 30 }, counted);
    same.resolve();
    same.resolve();
    same.range();
    assert.deepEqual([resolutions, ranges], [1, 1]);
    assert.equal(same.y, 30);

    // A changed girth keeps the box's range but solves its own fullness.
    const changed: IAutoMovieHumanTrunkSectionFamily.IPlane = humanTrunkSectionFamilyAt(
      { ...circle, fullness: { type: "girth", girth: 21 * Math.PI } },
      counted,
    );
    const fullness: IAutoMovieHumanTrunkSectionFamily.IFullness = changed.resolve();
    changed.range();
    assert.deepEqual([resolutions, ranges], [1, 2]);
    assert.ok(fullness.fullness !== null && fullness.fullness.type === "shoulder");
    assert.ok(fullness.fullness.shoulder > AutoMovieEngineViewSection.ELLIPSE);

    // A changed box or name shares nothing.
    humanTrunkSectionFamilyAt({ ...circle, half: 11 }, counted).range();
    humanTrunkSectionFamilyAt({ ...circle, site: "other" }, counted).resolve();
    assert.deepEqual([resolutions, ranges], [1, 2]);
  });
});
