import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { humanTrackChannels } from "./humanTrackChannels";

/** A constant curve of the given width. */
function still(width: 1 | 3 | 4): IAutoMovieMotionHumanPreparedCurve {
  return {
    times: [0],
    width,
    degree: 0,
    coefficients: width === 4 ? [0, 0, 0, 1] : Array.from({ length: width }, (): number => 0),
  };
}

const STANDING: IAutoMovieMotionHumanPosture = {
  root: { x: 0, y: 0.9, z: 0 },
  yaw: 0,
  pitch: 0,
  roll: 0,
  joints: {},
  limbs: {},
};

/** A posture track driving the given channels. */
function posture(driven: readonly AutoMovieMotionHumanChannel[]): IAutoMovieMotionHumanPreparedPosture {
  return {
    type: "posture",
    start: 0,
    end: 1,
    name: "stand",
    slot: 0,
    over: false,
    channels: driven,
    driven,
    read: (): IAutoMovieMotionHumanPosture => STANDING,
  };
}

test("reads each track type's driven channels", () => {
  const span = { start: 0, end: 1 } as const;
  const cases: [IAutoMovieMotionHumanPreparedTrack, AutoMovieMotionHumanChannel[]][] = [
    [{ ...span, type: "root", position: still(3), rotation: still(4) }, ["root"]],
    // A prop or a goal track drives no body channel.
    [{ ...span, type: "prop", prop: "cup", position: still(3), rotation: still(4) }, []],
    [{ ...span, type: "goals", of: "partner", slot: 0 }, []],
    [
      {
        ...span,
        type: "limb",
        limb: "rightLeg",
        position: still(3),
        rotation: still(4),
        swivel: still(1),
        twist: still(1),
      },
      ["rightLeg"],
    ],
    [posture(["trunk", "leftArm"]), ["trunk", "leftArm"]],
    [
      {
        ...span,
        type: "compression",
        bone: "chest",
        point: { x: 0, y: 0, z: 0 },
        inward: { x: 0, y: 0, z: -1 },
        depth: still(1),
      },
      ["trunk"],
    ],
    [{ ...span, type: "joint", bone: "neck", angles: still(3), blend: "add" }, ["head"]],
    // A joint track that drives nothing only reads.
    [{ ...span, type: "joint", bone: "neck", angles: still(3), blend: "add", driven: false }, []],
    [
      {
        ...span,
        type: "level",
        bone: "leftFoot",
        axis: { x: 0, y: 1, z: 0 },
        toward: { x: 0, y: 1, z: 0 },
      },
      ["leftLeg"],
    ],
    [
      {
        ...span,
        type: "aim",
        input: "gaze",
        chain: [
          { bone: "spine", weight: 0.25 },
          { bone: "neck", weight: 0.25 },
          { bone: "head", weight: 0.5 },
        ],
        axis: { x: 0, y: 0, z: 1 },
      },
      ["trunk", "head", "head"],
    ],
  ];
  for (const [given, channels] of cases)
    assert.deepEqual(humanTrackChannels(given), channels);
});

test("copies a posture track's channels rather than sharing them", () => {
  const driven: AutoMovieMotionHumanChannel[] = ["trunk"];
  const read: AutoMovieMotionHumanChannel[] = humanTrackChannels(posture(driven));
  read.push("head");
  assert.deepEqual(driven, ["trunk"]);
});
