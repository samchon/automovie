import type { IAutoMovieStaging, IAutoMovieStagingMeeting } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { layBase } from "../root-carrying/layBase";
import { solidsAt } from "../target-solving/solidsAt";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { measureClearance } from "./measureClearance";
import { needsSolids } from "./needsSolids";

function makeStaging(more: Partial<IAutoMovieStaging> = {}): IAutoMovieStaging {
  const rigA = createBlockRig({ id: "a", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
  const rigB = createBlockRig({ id: "b", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
  return {
    ...TRIAL_SETTING,
    id: "needs-solids",
    end: atMoment("end"),
    bodies: [
      placeBody("a", rigA, { place: TRIAL_ORIGIN }, true),
      placeBody("b", rigB, { place: { ...TRIAL_ORIGIN, position: { x: 0, y: 0.2, z: 0 } } }),
    ],
    statements: [
      momentAt("begin", 0),
      momentAt("end", 2),
      meetAt("touch", spanOf(atMoment("begin")), onBody("a"), onBody("b")),
    ],
    ...more,
  };
}

describe("needsSolids", (): void => {
  test.each([8, 16])("no clearance question needs the shapes of %i links", (count) => {
    const rig = createBlockRig({ id: "box", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
    const timed = timeStaging(makeStaging({
      bodies: Array.from({ length: count }, (_, index) => placeBody("box" + index, rig)),
      statements: [momentAt("begin", 0), momentAt("end", 2)],
    }));
    let reads = 0;
    const bodies = timed.staging.bodies.map((body) => ({
      ...body, rig: { ...body.rig, rig: {
        ...body.rig.rig,
        links: body.rig.rig.links.map((link) => ({
          ...link, get solids() { ++reads; return link.solids.slice(0, 0); },
        })),
      } },
    }));
    const staging = { ...timed.staging, bodies };
    const watched = { ...timed, staging };
    assert.equal(needsSolids(staging, "prepare"), false);
    const at = solidsAt(watched, [], []);
    assert.equal(at(1, "right", [{ body: 0, root: true, coordinates: new Int32Array() }]), null);
    assert.deepEqual(measureClearance(watched, { pieces: [] }, null, null).value.measured, []);
    assert.equal(reads, 0);
    // A request for a margin has to rule out the last link as well.
    assert.equal(needsSolids({ ...staging, staging: { ...staging.staging, clearance: { margin: 0.01 } } }), false);
    assert.equal(reads, count);
  });

  test("returns false when clearance is null and no meeting or rig relation exists, and true with clearance or meeting", (): void => {
    assert.equal(needsSolids(timeStaging(makeStaging()).staging), false);
    assert.equal(needsSolids(timeStaging(makeStaging({ clearance: { margin: 0.05 } })).staging), true);
    const withMeeting = makeStaging({
      statements: [
        momentAt("begin", 0),
        momentAt("end", 2),
        {
          type: "meeting",
          id: "solid",
          during: spanOf(atMoment("begin")),
          a: { bodies: ["a"] },
          b: { bodies: ["b"] },
          law: { type: "solid" },
        },
      ],
    });
    assert.equal(needsSolids(timeStaging(withMeeting).staging), true);
  });

  test("a passage asks for no distances unless a later meeting keeps the blocks apart", (): void => {
    const pass: IAutoMovieStagingMeeting = {
      type: "meeting", id: "pass", during: spanOf(atMoment("begin")),
      a: { bodies: ["a"] }, b: { bodies: ["b"] }, law: { type: "pass", resists: 2 },
    };
    const apart: IAutoMovieStagingMeeting = { ...pass, id: "apart", law: { type: "clear", margin: 0.03 } };
    for (const clear of [false, true]) {
      const timed: ITimed = timeStaging(makeStaging({
        statements: [momentAt("begin", 0), momentAt("end", 2), pass, ...(clear ? [apart] : [])],
      }));
      const base: ReturnType<typeof layBase> = layBase(timed);
      assert.ok(base.success);
      let poses: number = 0;
      let spans: number = 0;
      const passes: IPasses = {
        ...timed.passes,
        readClearances: (...args: Parameters<IPasses["readClearances"]>): ReturnType<IPasses["readClearances"]> => {
          ++poses;
          return timed.passes.readClearances(...args);
        },
        measureClearances: (...args: Parameters<IPasses["measureClearances"]>): ReturnType<IPasses["measureClearances"]> => {
          ++spans;
          return timed.passes.measureClearances(...args);
        },
      };
      const counted: ITimed = { ...timed, passes };
      const at: ReturnType<typeof solidsAt> = solidsAt(counted, base.value.pieces, []);
      const pose: ReturnType<typeof at> = at(1, "right", [{ body: 1, root: true, coordinates: new Int32Array(0) }]);
      const checked: ReturnType<typeof measureClearance> = measureClearance(counted, base.value, null, null);
      assert.ok(checked.success);
      assert.deepEqual([poses, spans], clear ? [1, 1] : [0, 0]);
      if (clear) {
        assert.equal(pose?.solids.pairs[0]?.pair.gap, 0.03);
        assert.equal(checked.value.measured.length, 1);
        const { clearance }: typeof checked.value.measured[number] = checked.value.measured[0]!;
        assert.equal(clearance.gap, 0.03);
        assert.equal(clearance.least, 0);
        assert.equal(clearance.answer, "below");
      } else {
        assert.equal(pose, null);
        assert.deepEqual(checked.value.measured, []);
      }
    }
  });
});
