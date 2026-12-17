import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanRoll,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPosture,
} from "@automovie/interface";

import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { HUMAN_ROLL_SAMPLES } from "../floor-support/travel/HUMAN_ROLL_SAMPLES";
import { prepareHeight } from "../floor-support/travel/prepareHeight";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { floorRoll } from "./floorRoll";

describe("floorRoll", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");

  test("rolls through tuck and over to standing in the requested direction, cut once risen", (): void => {
    for (const [direction, sign] of [["forward", 1], ["backward", -1]] as const) {
      const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(
        floorRoll(motionActionContext(body, { direction }, { seed: "floor-roll" })),
      );
      assert.deepEqual(
        plan.events.map(({ name }: (typeof plan.events)[number]): string => name),
        ["tucked", "over", "rolled", "risen"],
      );
      const risen: number = plan.events[3]!.time;
      assert.ok(nclose(risen, plan.end, 1e-9));
      assert.equal(plan.ends?.kind, "standing");
      assert.deepEqual(plan.interrupts.any?.[0]?.window, { start: "risen", end: 1 });
      const track: IAutoMovieMotionHumanPreparedPosture | undefined = plan.tracks.find(
        (part: (typeof plan.tracks)[number]): part is IAutoMovieMotionHumanPreparedPosture => part.type === "posture" && !part.over,
      );
      assert.ok(track);
      assert.ok(sign * (track.read(risen).root.z - track.read(0).root.z) > 0);
      const resolve = prepareResolveHumanPosture(body);
      const bones = preparePoseBones(body);
      const height = prepareHeight(body);
      const gap = (t: number): number => -height(bones(resolve(track.read(t)).pose));
      const start: number = plan.events[0]!.time;
      const end: number = plan.events[2]!.time;
      const floor: number = gap(start);
      for (let i: number = 0; i <= 2 * HUMAN_ROLL_SAMPLES; ++i) {
        const t: number = start + (end - start) * i / (2 * HUMAN_ROLL_SAMPLES);
        assert.ok(Math.abs(gap(t) - floor) < 1e-9, `${direction} at ${t}`);
      }
    }
  });

  test("refuses an entry that is not on both feet before any roll is prepared", (): void => {
    // The production entry reader derives each foot flag from plant and
    // pivot contacts. This fixture defaults both flags to true independently.
    for (const planted of [undefined, "left", "right"] as const) {
      const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRoll.IParams> =
        motionActionContext<IAutoMovieMotionHumanRoll.IParams>(body, {}, {
          base: { kind: "seated" },
          supports: planted === undefined ? [] : [{
            part: planted === "left" ? "leftFoot" : "rightFoot",
            kind: "plant",
            support: { kind: "ground" },
          }],
        });
      context.entry.feet.left.planted = planted === "left";
      context.entry.feet.right.planted = planted === "right";
      const result: ReturnType<typeof floorRoll> = floorRoll(context);
      const refused: IAutoMovieMotionError = readMotionFinding(result);
      assert.equal(refused.kind, "base");
      assert.equal(refused.axis, "base");
      assert.equal(result.value, null);
    }
  });
});
