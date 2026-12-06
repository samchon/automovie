import type { IAutoMovieHumanPoseChannels } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { HUMAN_POSE_AXIAL_CHANNELS } from "../pose-channels-data/HUMAN_POSE_AXIAL_CHANNELS";
import { HUMAN_POSE_FINGER_CHANNELS } from "../pose-channels-data/HUMAN_POSE_FINGER_CHANNELS";
import { HUMAN_POSE_INITIAL_CHANNELS } from "../pose-channels-data/HUMAN_POSE_INITIAL_CHANNELS";
import { HUMAN_POSE_TOE_CHANNELS } from "../pose-channels-data/HUMAN_POSE_TOE_CHANNELS";
import { HUMAN_POSE_CHANNELS } from "./HUMAN_POSE_CHANNELS";

const INITIAL: number = HUMAN_POSE_INITIAL_CHANNELS.length;
const FINGERS: number = 4 * HUMAN_POSE_FINGER_CHANNELS.length;
const AXIAL: number = HUMAN_POSE_AXIAL_CHANNELS.length;
const TOES: number = 4 * HUMAN_POSE_TOE_CHANNELS.length;

describe("HUMAN_POSE_CHANNELS", () => {
  test("orders the initial rows, four rows per finger, the axial rows, then four rows per toe", () => {
    assert.equal(HUMAN_POSE_CHANNELS.length, INITIAL + FINGERS + AXIAL + TOES);
    HUMAN_POSE_INITIAL_CHANNELS.forEach((row: IAutoMovieHumanPoseChannels.Channel, k: number): void =>
      assert.strictEqual(HUMAN_POSE_CHANNELS[k], row),
    );
    HUMAN_POSE_AXIAL_CHANNELS.forEach((row: IAutoMovieHumanPoseChannels.Channel, k: number): void =>
      assert.strictEqual(HUMAN_POSE_CHANNELS[INITIAL + FINGERS + k], row),
    );
  });

  test("gives each finger its knuckle flexion and abduction and its two interphalangeal flexions", () => {
    const [key, bone] = HUMAN_POSE_FINGER_CHANNELS[1];
    assert.deepEqual(HUMAN_POSE_CHANNELS.slice(INITIAL + 4, INITIAL + 8), [
      [`arms.<side>.hand.${key}.mcpFlexion`, `<side>${bone}Proximal`, "flexion", 1, 0, 80],
      [`arms.<side>.hand.${key}.mcpAbduction`, `<side>${bone}Proximal`, "abduction", 1, -20, 20],
      [`arms.<side>.hand.${key}.pipFlexion`, `<side>${bone}Intermediate`, "flexion", 1, 0, 90],
      [`arms.<side>.hand.${key}.dipFlexion`, `<side>${bone}Distal`, "flexion", 1, 0, 65],
    ]);
  });

  test("gives each lesser toe its metatarsophalangeal flexion and abduction and its two interphalangeal flexions", () => {
    const [key, n] = HUMAN_POSE_TOE_CHANNELS[3];
    assert.deepEqual(HUMAN_POSE_CHANNELS.slice(-4), [
      [`legs.<side>.foot.${key}.mtpFlexion`, `<side>Toe${n}Proximal`, "flexion", 1, -40, 40],
      [`legs.<side>.foot.${key}.mtpAbduction`, `<side>Toe${n}Proximal`, "abduction", 1, -10, 10],
      [`legs.<side>.foot.${key}.pipFlexion`, `<side>Toe${n}Intermediate`, "flexion", 1, 0, 35],
      [`legs.<side>.foot.${key}.dipFlexion`, `<side>Toe${n}Distal`, "flexion", 1, 0, 60],
    ]);
  });

  test("names every input path once", () => {
    const paths: string[] = HUMAN_POSE_CHANNELS.map((row: IAutoMovieHumanPoseChannels.Channel): string => row[0]);
    assert.equal(new Set(paths).size, paths.length);
  });
});
