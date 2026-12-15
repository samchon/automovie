import { nclose } from "@automovie/config";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPlaying,
  IAutoMovieMotionMeeting,
  IAutoMovieMotionMeetingKind,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanPerformance } from "../../../primitives/human/perform/AutoMovieMotionHumanPerformance";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { requireMotionValue } from "../../test/motions/requireMotionValue";

test("each occurrence keeps its own meeting when the same pair meets again", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  let placements: number = 0;
  const kind: IAutoMovieMotionMeetingKind = {
    name: "toast",
    roles: ["host", "guest"],
    contacts: {},
    place: (): ReturnType<NonNullable<IAutoMovieMotionMeetingKind["place"]>> => {
      ++placements;
      return { touch: { x: 0, y: 1.2, z: 0.4 } };
    },
    timing: (): ReturnType<IAutoMovieMotionMeetingKind["timing"]> => ({ ready: 0.2, stroke: 0.4, relax: 0.6 }),
  };
  const agreed: Map<number, IAutoMovieMotionMeeting> = new Map();
  const settled: Map<number, IAutoMovieMotionMeeting> = new Map();
  const action: IAutoMovieMotionHumanPlaying = {
    name: "stand",
    params: {},
    template(context: IAutoMovieMotionHumanActionContext): ReturnType<typeof AutoMovieMotionHumanEveryday.stand> {
      const read: () => IAutoMovieMotionMeeting = (): IAutoMovieMotionMeeting => requireMotionValue(
        context.meeting(kind, "host", { subject: "b", role: "guest" }),
      );
      const meeting: IAutoMovieMotionMeeting = read();
      (context.settled === true ? settled : agreed).set(context.offset, meeting);
      read();
      return AutoMovieMotionHumanEveryday.stand({ ...context, params: { hold: 1 } });
    },
  };
  const performance: ReturnType<typeof AutoMovieMotionHumanPerformance.prepare> = AutoMovieMotionHumanPerformance.prepare({
    seed: "repeated meetings",
    performers: [
      { subject: "a", body, at: { x: 0, y: 0, z: 0 }, yaw: 0, proficiency: { type: "level", level: "trained" } },
      { subject: "b", body, at: { x: 0, y: 0, z: 0.8 }, yaw: 180, proficiency: { type: "level", level: "trained" } },
    ],
    composition: AutoMovieMotionHumanChain.subject("a").play(action).play(action).node,
  });
  assert.ok(performance.success);
  assert.equal(agreed.size, 2);
  assert.equal(settled.size, 2);
  for (const [start, first] of agreed) {
    assert.ok(nclose(first.instants.stroke, start + 0.4, 1e-12));
    assert.equal(settled.get(start), first);
  }
  assert.equal(placements, 2);
});
