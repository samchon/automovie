import type { IAutoMovieMotionHumanAuditMotion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { HumanAuditFloor } from "./HumanAuditFloor";
import { prepareHumanAuditFloors } from "./prepareHumanAuditFloors";
import { prepareHumanAuditFootFloor } from "./prepareHumanAuditFootFloor";
import { readHumanAuditContactWindows } from "./readHumanAuditContactWindows";

describe("prepareHumanAuditFootFloor", () => {
  // One 3 s step: the right foot bears on a 0.3 m tread throughout; the left
  // bears on the floor to 1 s, then on the tread from 2 s.
  const motion: IAutoMovieMotionHumanAuditMotion = {
    end: 3,
    bones: () => () => [],
    segments: () => [
      {
        name: "step",
        offset: 0,
        entryTime: 0,
        end: 3,
        plan: {
          end: 3,
          contacts: [
            { part: "rightFoot", kind: "plant", start: 0, end: 1, support: { kind: "ground", height: 0.3 } },
            { part: "leftFoot", kind: "plant", start: 0, end: 1 / 3, support: { kind: "ground" } },
            { part: "leftFoot", kind: "plant", start: 2 / 3, end: 1, support: { kind: "ground", height: 0.3 } },
          ],
        },
      },
    ],
  };
  const windows = readHumanAuditContactWindows(motion, "a");
  const person = prepareHumanAuditFloors(motion, "a", windows);
  const left = prepareHumanAuditFootFloor(motion, "left", windows);
  const right = prepareHumanAuditFootFloor(motion, "right", windows);
  const read = (t: number): (HumanAuditFloor | null)[] => {
    const floor: HumanAuditFloor | null = person(t);
    return [floor, left(t, floor), right(t, floor)];
  };

  test("reads the lower of the person's floor and the foot's own bearing", () => {
    assert.deepEqual(read(0.5), [0, 0, 0]);
    assert.deepEqual(read(2.5), [0.3, 0.3, 0.3]);
  });

  test("keeps the lower of the grounds a swinging foot left and lands on", () => {
    assert.deepEqual(read(1.5), [0.3, 0, 0.3]);
  });

  test("reads no floor where the person has none", () => {
    assert.equal(left(1.5, null), null);
  });
});
