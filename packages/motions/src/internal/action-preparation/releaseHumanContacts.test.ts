import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedLimb,
} from "@automovie/interface";

import { preparedLimbTrack } from "../test/motions/preparedLimbTrack";
import { preparedPostureTrack } from "../test/motions/preparedPostureTrack";

import { releaseHumanContacts } from "./releaseHumanContacts";

describe("releaseHumanContacts", () => {
  test("cuts each bearing window with its own limb's closures in time order", () => {
    const leftSupport: IAutoMovieMotionHumanPreparedContact = {
      part: "leftFoot",
      kind: "plant",
      start: 0,
      end: 1,
      support: { kind: "ground" },
    };
    const leftBear: IAutoMovieMotionHumanPreparedContact = {
      ...leftSupport,
      part: "leftLowerLeg",
      kind: "bear",
      start: 0.375,
      end: 0.8125,
      load: 0.5,
    };
    const rightPivot: IAutoMovieMotionHumanPreparedContact = {
      ...leftSupport,
      part: "rightFoot",
      kind: "pivot",
      start: 0.125,
      end: 0.75,
    };
    const grip: IAutoMovieMotionHumanPreparedContact = {
      ...leftSupport,
      part: "leftHand",
      kind: "grip",
      support: { kind: "prop", subject: "cup" },
    };
    const strike: IAutoMovieMotionHumanPreparedContact = {
      ...leftSupport,
      part: "rightHand",
      kind: "strike",
    };
    const seat: IAutoMovieMotionHumanPreparedContact = {
      ...leftSupport,
      part: "seat",
      kind: "seat",
    };

    const released = releaseHumanContacts(
      [leftSupport, grip, rightPivot, seat, leftBear, strike],
      [
        preparedLimbTrack("leftLeg", 8, 12),
        preparedPostureTrack(4, 6, ["leftLeg", "rightLeg"]),
        preparedLimbTrack("leftLeg", 4, 10),
        preparedLimbTrack("rightLeg", 0, 2),
        preparedPostureTrack(0, 16, ["leftLeg"], false),
        preparedLimbTrack("rightLeg", 12, 16),
        preparedPostureTrack(0, 16, ["leftArm", "rightArm"]),
      ],
      16,
    );

    assert.deepEqual(released, [
      { ...leftSupport, end: 0.25 },
      { ...leftSupport, start: 0.75 },
      grip,
      { ...rightPivot, end: 0.25 },
      { ...rightPivot, start: 0.375 },
      seat,
      { ...leftBear, start: 0.75 },
      strike,
    ]);
    assert.equal(released[2], grip);
    assert.equal(released[5], seat);
    assert.equal(released[7], strike);
    assert.equal(leftSupport.end, 1);
    assert.equal(leftBear.start, 0.375);
  });

  test("keeps unrelated windows and drops fully covered or roundoff-sized remainders", () => {
    const leftFoot: IAutoMovieMotionHumanPreparedContact = {
      part: "leftFoot",
      kind: "plant",
      start: 0,
      end: 1,
      support: { kind: "ground" },
    };
    const rightFoot: IAutoMovieMotionHumanPreparedContact = {
      ...leftFoot,
      part: "rightFoot",
    };
    const leftHand: IAutoMovieMotionHumanPreparedContact = {
      ...leftFoot,
      part: "leftHand",
      kind: "bear",
      start: 0.25,
      end: 0.5,
    };

    const released = releaseHumanContacts(
      [leftFoot, rightFoot, leftHand],
      [
        preparedLimbTrack("leftLeg", 0, 0.25),
        preparedLimbTrack("leftLeg", 0.25 + 5e-10, 1 - 5e-10),
        preparedLimbTrack("leftArm", 0.25, 0.5),
        preparedLimbTrack("rightLeg", 0.5, 0.5),
        preparedLimbTrack("rightLeg", 0.75, 0.5),
      ],
      1,
    );

    assert.deepEqual(released, [rightFoot]);
    assert.equal(released[0], rightFoot);
  });

  test("leaves the base only its grips and strikes under stated supports", () => {
    const seat: IAutoMovieMotionHumanPreparedContact = {
      part: "seat",
      kind: "seat",
      start: 0,
      end: 1,
      support: { kind: "ground" },
    };
    const foot: IAutoMovieMotionHumanPreparedContact = {
      ...seat,
      part: "rightFoot",
      kind: "plant",
    };
    const grip: IAutoMovieMotionHumanPreparedContact = {
      ...seat,
      part: "leftHand",
      kind: "grip",
      support: { kind: "prop", subject: "cup" },
    };
    const strike: IAutoMovieMotionHumanPreparedContact = {
      ...foot,
      kind: "strike",
    };

    assert.deepEqual(
      releaseHumanContacts([seat, grip, foot, strike], [], 1, true),
      [grip, strike],
    );
  });

  test("prepares closures once per set of bearing windows and only when needed", () => {
    const plant: IAutoMovieMotionHumanPreparedContact = {
      part: "leftFoot",
      kind: "plant",
      start: 0,
      end: 1,
      support: { kind: "ground" },
    };
    const seat: IAutoMovieMotionHumanPreparedContact = {
      ...plant,
      part: "seat",
      kind: "seat",
    };
    const track: IAutoMovieMotionHumanPreparedLimb = preparedLimbTrack(
      "leftLeg",
      0.25,
      0.5,
    );
    let channelReads: number = 0;
    const tracks: readonly IAutoMovieMotionHumanPreparedLimb[] = [
      {
        ...track,
        get limb(): AutoMovieHumanLimb {
          ++channelReads;
          return track.limb;
        },
      },
    ];

    assert.deepEqual(releaseHumanContacts([], tracks, 1), []);
    assert.deepEqual(releaseHumanContacts([seat], tracks, 1), [seat]);
    assert.equal(channelReads, 0);

    const expected: IAutoMovieMotionHumanPreparedContact[] = [
      { ...plant, end: 0.25 },
      { ...plant, start: 0.5 },
      seat,
      { ...plant, end: 0.25 },
      { ...plant, start: 0.5 },
    ];
    assert.deepEqual(
      releaseHumanContacts([plant, seat, plant], tracks, 1),
      expected,
    );
    assert.equal(channelReads, 1);
  });
});
