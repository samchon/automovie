import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ZIPPER_POUCH_SIZE } from "../../../internal/handheld-accessories/ZIPPER_POUCH_SIZE";
import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeZipperPouch } from "./AutoMovieArchetypeZipperPouch";

describe("AutoMovieArchetypeZipperPouch", (): void => {
  test("stops the slider against the end stops at both ends of its travel", (): void => {
    const { travel, tab, skin, height, tabRise, tabThickness } = ZIPPER_POUCH_SIZE;
    readObjects({ pouch: AutoMovieArchetypeZipperPouch.part() }, ({ site }) => {
      const start = -travel / 2;
      // The slider starts abutting the -X stop and travels to abut the +X stop.
      assert.ok(Math.abs(site("pouch", "thumb", { zipper: 0 }).at[0] - start) <= 1e-9);
      assert.ok(Math.abs(site("pouch", "thumb", { zipper: travel }).at[0] - (start + travel)) <= 1e-9);
      // The stops lie directly outside the tab at both ends of travel.
      const leftStopInner = (travel + tab + skin) / 2 - skin / 2;
      const rightStopInner = -(travel + tab + skin) / 2 + skin / 2;
      assert.ok(Math.abs(rightStopInner - (start - tab / 2)) <= 1e-9);
      assert.ok(Math.abs(leftStopInner - (start + travel + tab / 2)) <= 1e-9);
      // Tab stands at its authored rise above the mouth.
      assert.ok(
        Math.abs(site("pouch", "thumb").at[1] - (height + tabRise + tabThickness / 2)) <= 1e-9,
      );
      assert.throws(() => site("pouch", "thumb", { zipper: -0.001 }));
      assert.throws(() => site("pouch", "thumb", { zipper: travel + 0.001 }));
    });
  });

  test("closes the top between the seam ends with lips that open only once the stem's rear face has passed their far edge", (): void => {
    const { width, seam, tab, travel, lipRun, opening } = ZIPPER_POUCH_SIZE;
    const lipWidth = (width - 2 * seam) / 4;
    const start = -travel / 2;
    const stemRear = start - tab / 2;

    const pouch = AutoMovieArchetypeZipperPouch.part();
    const couplings = pouch.rig?.couplings ?? [];
    for (let index = 0; index < 4; ++index) {
      const lipFar = seam - width / 2 + (index + 1) * lipWidth;
      for (const side of ["front", "back"] as const) {
        const id = `${side}Lip${index + 1}`;
        const parting = couplings.find(
          (one) => one.type === "table" && one.follower.of === id,
        );
        assert.ok(parting?.type === "table", id);
        const table = parting.rows;
        assert.deepEqual(table[0], { leader: 0, follower: 0 });
        assert.equal(table[1]?.follower, 0);
        const passed = table[1]?.leader;
        const endLeader = table[2]?.leader;
        assert.equal(typeof passed, "number");
        assert.equal(typeof endLeader, "number");
        assert.ok(
          Math.abs(stemRear + (passed as number) - lipFar) <= 1e-12,
          "shut until the stem clears the far edge",
        );
        assert.ok(
          Math.abs((endLeader as number) - ((passed as number) + lipRun)) <= 1e-12,
          "opens over lipRun",
        );
        assert.equal(table[2]?.follower, opening);
      }
    }

    readObjects({ pouch }, ({ compiler }) => {
      const controls = [
        "zipper",
        "frontLip1",
        "backLip1",
        "frontLip2",
        "backLip2",
        "frontLip3",
        "backLip3",
        "frontLip4",
        "backLip4",
      ];
      const reader = requireArchetypeFixture(
        compiler.parts.prepare("pouch", { ports: [], controls }),
      );
      try {
        const closed = requireArchetypeFixture(reader.pose({ zipper: 0 })).values;
        for (const id of controls.slice(1)) {
          assert.equal(closed[id], 0, `${id} closed at start`);
        }
        const opened = requireArchetypeFixture(reader.pose({ zipper: travel })).values;
        for (const id of controls.slice(1)) {
          assert.ok(opened[id]! > 0, `${id} opened at end`);
        }
      } finally {
        reader.close();
      }
    });
  });

  test("pinches the tab from above and below, off the stem, riding the slider", (): void => {
    const { height, tabRise, tabThickness, tabDepth, stemDepth, travel } = ZIPPER_POUCH_SIZE;
    const pouch = AutoMovieArchetypeZipperPouch.part();
    readObjects({ pouch }, ({ site }) => {
      const forward = (tabDepth - stemDepth) / 2;
      for (const [id, face, normal] of [
        ["thumb", height + tabRise + tabThickness / 2, 1],
        ["index", height + tabRise - tabThickness / 2, -1],
      ] as const) {
        const rest = site("pouch", id);
        assert.ok(Math.abs(rest.at[1] - face) <= 1e-9, `${id} face height`);
        assert.ok(Math.abs(rest.out[1] - normal) <= 1e-9, `${id} normal`);
        assert.ok(Math.abs(rest.at[2] - forward) <= 1e-9, `${id} on the tab`);
        const moved = site("pouch", id, { zipper: travel });
        assert.ok(Math.abs(moved.at[0] - rest.at[0] - travel) <= 1e-9, `${id} rides slider`);
        assert.ok(Math.abs(moved.at[1] - rest.at[1]) <= 1e-9, `${id} keeps height`);
      }
    });
    assertPartDualDetail({ pouch });
  });
});
