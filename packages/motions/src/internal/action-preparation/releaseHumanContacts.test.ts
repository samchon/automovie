import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPosture,
} from "@automovie/interface";

import { assert, describe, it } from "../../../../../test/src/support/unit";

import { releaseHumanContacts } from "./releaseHumanContacts";

describe("releaseHumanContacts", () => {
  it("cuts each bearing window with its own limb's closures in time order", () => {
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
        limbTrack("leftLeg", 8, 12),
        postureTrack(4, 6, ["leftLeg", "rightLeg"]),
        limbTrack("leftLeg", 4, 10),
        limbTrack("rightLeg", 0, 2),
        postureTrack(0, 16, ["leftLeg"], false),
        limbTrack("rightLeg", 12, 16),
        postureTrack(0, 16, ["leftArm", "rightArm"]),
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

  it("keeps unrelated windows and drops fully covered or roundoff-sized remainders", () => {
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
        limbTrack("leftLeg", 0, 0.25),
        limbTrack("leftLeg", 0.25 + 5e-10, 1 - 5e-10),
        limbTrack("leftArm", 0.25, 0.5),
        limbTrack("rightLeg", 0.5, 0.5),
        limbTrack("rightLeg", 0.75, 0.5),
      ],
      1,
    );

    assert.deepEqual(released, [rightFoot]);
    assert.equal(released[0], rightFoot);
  });

  it("prepares closures once per set of bearing windows and only when needed", () => {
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
    const track: IAutoMovieMotionHumanPreparedLimb = limbTrack(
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

function limbTrack(
  limb: AutoMovieHumanLimb,
  start: number,
  end: number,
): IAutoMovieMotionHumanPreparedLimb {
  const curve: IAutoMovieMotionHumanPreparedCurve = {
    times: [start, end],
    width: 1,
    degree: 0,
    coefficients: [0],
  };
  return {
    type: "limb",
    limb,
    start,
    end,
    position: { ...curve, width: 3, coefficients: [0, 0, 0] },
    rotation: {
      ...curve,
      width: 4,
      coefficients: [0, 0, 0],
      origins: [0, 0, 0, 1],
    },
    swivel: curve,
    twist: curve,
  };
}

function postureTrack(
  start: number,
  end: number,
  driven: IAutoMovieMotionHumanPreparedPosture["driven"],
  over: boolean = true,
): IAutoMovieMotionHumanPreparedPosture {
  return {
    type: "posture",
    name: "overlay",
    slot: 0,
    start,
    end,
    over,
    channels: ["leftLeg", "rightLeg", "leftArm", "rightArm"],
    driven,
    read: () => ({
      root: { x: 0, y: 0, z: 0 },
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints: {},
      limbs: {},
    }),
  };
}
