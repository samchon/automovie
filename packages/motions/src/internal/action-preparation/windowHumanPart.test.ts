import type {
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { prepareHumanJointTrack } from "../../compose/prepared/prepareHumanJointTrack";
import { prepareHumanPart } from "../../compose/prepared/prepareHumanPart";
import { windowHumanPart } from "./windowHumanPart";

test(
  "crops tracks and retains only events and holds admitted by the window",
  () => {
    function track(from: number, to: number): IAutoMovieMotionHumanPreparedJoint {
      return prepareHumanJointTrack({
        start: from,
        end: to,
        bone: "head",
        blend: "add",
        angles: [{ type: "stop", time: from, value: { x: 10, y: 0, z: 0 } }],
      });
    }
    const part: IAutoMovieMotionHumanPreparedPart = windowHumanPart(
      prepareHumanPart({
        tracks: [track(0, 3), track(3, 4)],
        events: [
          { name: "a", time: 1.6 },
          { name: "b", time: 3.2 },
        ],
        cues: [{ entity: "bob", name: "flinch", time: 0.5 }],
        holds: [
          { side: "left", prop: "cup", start: 0.5 / 4 },
          { side: "right", prop: "pen", start: 2.5 / 4 },
        ],
      }),
      { start: 1, end: 2 },
      4,
    );

    assert.deepEqual(
      part.tracks.map((track): number[] => [track.start, track.end]),
      [[1, 2]],
      "tracks",
    );

    assert.deepEqual(
      [part.events.map((e: { name: string }): string => e.name), part.cues.length],
      [["a"], 0],
      "instants",
    );

    assert.deepEqual(
      part.holds.map((h: { prop: string }): string => h.prop),
      ["cup"],
      "holds",
    );
  },
);
