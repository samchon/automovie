import { nclose, vclose } from "@automovie/config";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IModelSkinSection } from "./IModelSkinSection";
import { joinModelBars } from "./joinModelBars";
import { sectionModelChain } from "./sectionModelChain";

const O: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const UP: IAutoMovieVector3 = { x: 0, y: 2, z: 0 };
const OVER: IAutoMovieVector3 = { x: 0, y: 2, z: 4 };

function hold(section: IModelSkinSection, part: string): number {
  return (
    section.influences.find((influence) => influence.part === part)?.weight ?? 0
  );
}

describe("joinModelBars", () => {
  test("orders the joints whichever way each bar runs", () => {
    for (const first of [[O, UP], [UP, O]] as const)
      for (const second of [[UP, OVER], [OVER, UP]] as const)
        assert.deepEqual(joinModelBars([first, second]), [O, UP, OVER]);
    assert.deepEqual(joinModelBars([[UP, O]]), [UP, O]);
  });

  test("refuses bars that share no end", () => {
    assert.throws(() => joinModelBars([[O, UP], [OVER, { x: 1, y: 0, z: 0 }]]));
    assert.throws(() => joinModelBars([]));
  });
});

describe("sectionModelChain", () => {
  const thin = { part: "thin", across: 0.1, along: 0.2 } as const;
  const thick = { part: "thick", across: 0.3, along: 0.4 } as const;
  const joint = { across: 0.3, along: 0.4, reach: 0.5, steps: 2 } as const;
  /** The bars' lengths: the trunk outside the chain is 1.25 m long. */
  const measure = (part: string): number =>
    ({ thin: 2, thick: 4, trunk: 1.25 })[part] ?? assert.fail(part);

  test("passes section and hold from one bar to the next over the reach", () => {
    const sections: IModelSkinSection[] = sectionModelChain(
      { bars: [thin, thick], joints: [joint] },
      [O, UP, OVER],
      null,
      measure,
    );
    assert.equal(sections.length, 7);
    const expected: readonly (readonly [number, number, number, number])[] = [
      // y, z, across, hold of the first bar
      [0, 0, 0.1, 1],
      [1.5, 0, 0.1, 1],
      [1.75, 0, 0.2, 0.75],
      [2, 0, 0.3, 0.5],
      [2, 0.25, 0.3, 0.25],
      [2, 0.5, 0.3, 0],
      [2, 4, 0.3, 0],
    ];
    for (const [i, [y, z, across, weight]] of expected.entries()) {
      const section: IModelSkinSection = sections[i]!;
      assert.ok(vclose(section.centre, { x: 0, y, z }));
      assert.ok(nclose(section.across, across));
      assert.ok(nclose(hold(section, "thin"), weight));
      assert.ok(nclose(hold(section, "thick"), 1 - weight));
    }
  });

  test("passes half into the parts before and after it", () => {
    const sections: IModelSkinSection[] = sectionModelChain(
      {
        bars: [thin],
        before: { part: "trunk", reach: 0.5, steps: 1 },
        after: { part: "head", reach: 0.5, steps: 1 },
      },
      [O, UP],
      null,
      measure,
    );
    assert.deepEqual(
      sections.map(({ centre }) => centre.y),
      [0, 0.5, 1.5, 2],
    );
    assert.ok(nclose(hold(sections[0]!, "trunk"), 0.5));
    assert.ok(nclose(hold(sections[3]!, "head"), 0.5));
    assert.ok(nclose(hold(sections[1]!, "thin"), 1));
  });

  test("reaches a share of a named bar's length", () => {
    const shared: IModelSkinSection[] = sectionModelChain(
      {
        bars: [thin, thick],
        joints: [{ ...joint, reach: { share: 0.2, part: "trunk" } }],
        before: { part: "trunk", reach: { share: 0.4, part: "trunk" }, steps: 1 },
      },
      [O, UP, OVER],
      null,
      measure,
    );
    const stated: IModelSkinSection[] = sectionModelChain(
      {
        bars: [thin, thick],
        joints: [{ ...joint, reach: 0.25 }],
        before: { part: "trunk", reach: 0.5, steps: 1 },
      },
      [O, UP, OVER],
      null,
      measure,
    );
    assert.equal(shared.length, stated.length);
    for (const [i, section] of shared.entries())
      assert.ok(vclose(section.centre, stated[i]!.centre));
    // A share of no length is no reach.
    assert.throws(
      () =>
        sectionModelChain(
          { bars: [thin, thick], joints: [{ ...joint, reach: { share: 0, part: "trunk" } }] },
          [O, UP, OVER],
          null,
          measure,
        ),
      /a blend needs a reach and whole steps, not 0 m in 2/,
    );
  });

  test("buries the first end toward the body's axis, square to the limb", () => {
    const bury = (depth: number): IModelSkinSection[] =>
      sectionModelChain(
        {
          bars: [thin],
          before: {
            part: "shoulder",
            reach: 0.5,
            steps: 1,
            within: { part: "trunk", depth },
          },
        },
        [O, UP],
        [
          { x: 1, y: 0, z: -3 },
          { x: 1, y: 0, z: 3 },
        ],
        measure,
      );
    const [buried, collar] = bury(0.25);
    assert.ok(vclose(buried!.centre, { x: 0.25, y: 0, z: 0 }));
    assert.ok(nclose(hold(buried!, "trunk"), 1));
    assert.ok(vclose(collar!.normal!, { x: 0, y: 1, z: 0 }));
    assert.ok(nclose(hold(collar!, "shoulder"), 0.5));
    // Deeper than the axis, it stays on the axis.
    assert.ok(vclose(bury(9)[0]!.centre, { x: 1, y: 0, z: 0 }));
  });

  test("refuses blends that meet, and joints that match no bar", () => {
    assert.throws(() =>
      sectionModelChain(
        {
          bars: [thin, thick],
          joints: [{ ...joint, reach: 1.5 }],
          before: { part: "trunk", reach: 0.5, steps: 1 },
        },
        [O, UP, OVER],
        null,
        measure,
      ),
    );
    assert.throws(() =>
      sectionModelChain({ bars: [thin, thick] }, [O, UP, OVER], null, measure),
    );
    assert.throws(() =>
      sectionModelChain(
        { bars: [thin, thick], joints: [{ ...joint, reach: 0 }] },
        [O, UP, OVER],
        null,
        measure,
      ),
    );
  });
});
