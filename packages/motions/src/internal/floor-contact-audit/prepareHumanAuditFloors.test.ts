import type {
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanAuditFloors } from "./prepareHumanAuditFloors";
import { readHumanAuditContactWindows } from "./readHumanAuditContactWindows";

describe("prepareHumanAuditFloors", () => {
  // One 4 s action held to the film's end.
  const contacts: IAutoMovieMotionHumanContactWindow[] = [
    { part: "leftFoot", kind: "plant", start: 0.0625, end: 0.25, support: { kind: "ground", height: 0.3 } },
    { part: "rightFoot", kind: "plant", start: 0.125, end: 0.25, support: { kind: "ground", height: 0.1 } },
    // A raised rest a ball bears on holds that point, not a floor plane.
    { part: "rightFoot", kind: "plant", start: 0, end: 0.25, socket: "ball", support: { kind: "ground", height: 0.5 } },
    { part: "seat", kind: "seat", start: 0.5, end: 0.75, support: { kind: "prop", subject: "stool" } },
  ];
  const motion: IAutoMovieMotionHumanAuditMotion = {
    end: 4,
    bones: () => () => [],
    segments: () => [
      { name: "climb", offset: 0, entryTime: 0, end: 4, plan: { end: 4, contacts } },
    ],
  };
  const floor = prepareHumanAuditFloors(
    motion,
    "a",
    readHumanAuditContactWindows(motion, "a"),
  );

  test("reads the world plane before the first plant, ignoring a raised rest", () => {
    assert.equal(floor(0.1), 0);
  });

  test("reads the lowest ground bearing at an instant", () => {
    assert.deepEqual([floor(0.4), floor(0.75)], [0.3, 0.1]);
  });

  test("keeps the earlier of two grounds that ended together between contacts", () => {
    assert.equal(floor(1.5), 0.3);
  });

  test("reads no floor while or after a prop alone bears the person", () => {
    assert.deepEqual([floor(2.5), floor(3.5)], [null, null]);
  });

  test("takes the floor away in water without a ground contact", () => {
    assert.deepEqual(
      [prepareHumanAuditFloors(bare(true), "a", [])(0.5), prepareHumanAuditFloors(bare(false), "a", [])(0.5)],
      [null, 0],
    );
  });

  test("prepares the water reader once and reads it per instant", () => {
    let prepared: number = 0;
    let reads: number = 0;
    const wet: IAutoMovieMotionHumanAuditMotion = {
      ...bare(true),
      water: () => {
        ++prepared;
        return () => (++reads, true);
      },
    };
    const under = prepareHumanAuditFloors(wet, "a", []);
    assert.equal(prepared, 1);
    for (const t of [0.9, 0.1, 0.9, 0.5]) under(t);
    assert.deepEqual([prepared, reads], [1, 4]);
  });
});

/** A 1 s film without contacts, in water or out of it. */
function bare(water: boolean): IAutoMovieMotionHumanAuditMotion {
  return {
    end: 1,
    bones: () => () => [],
    segments: () => [],
    water: () => () => water,
  };
}
