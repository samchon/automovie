import { nclose } from "@automovie/config";
import { AutoMovieMotionHumanVerdicts } from "@automovie/motions";
import assert from "node:assert/strict";
import { test } from "vitest";

import { SCENE_FPS } from "../scenes/SCENE_FPS";
import { FILM_FPS } from "../takes/FILM_FPS";
import { checkSceneTakes } from "./checkSceneTakes";
import { sceneChecks } from "./sceneChecks";

for (const job of checkSceneTakes.list(["meeting"]))
  test(`both friends settle before the shared clasp and high five in ${job.label}`, () => {
    const result: checkSceneTakes.IResult =
      checkSceneTakes.play(job, checkSceneTakes.compose(job));
    const failure: string | null = sceneChecks.judge(job, result);
    if (!result.success || failure !== null) assert.fail(failure ?? job.label);
    const { performance, baked } = result.value;
    assert.ok(performance);
    const friends = ["ana", "ben"].map((subject: string) => {
      const segments = performance.segments(subject);
      const shake: number = segments.findIndex(({ name }) => name === "handshake");
      assert.ok(shake > 0);
      const stand = segments[shake - 1]!;
      assert.equal(stand.name, "stand");
      assert.ok(stand.end > stand.entryTime, `${subject} finishes greeting before the clasp`);
      const track = baked.timeline.tracks.find((item) => item.subject === subject)!;
      const events = track.spans.flatMap((span) => span.events);
      return ["clasp", "meet"].map((cue: string): number => {
        const event = events.find(({ name }) => name === cue);
        assert.ok(event, `${subject} reaches ${cue}`);
        return event.seconds;
      });
    });
    for (const [index, time] of friends[0]!.entries())
      assert.ok(nclose(time, friends[1]![index]!), "the two hands arrive together");
    // Cal's forearm can cross the torso between half-frame samples while
    // lifting the phone. Read the greeting down to quarter frames.
    for (const hz of [SCENE_FPS, FILM_FPS, 2 * FILM_FPS, 4 * FILM_FPS]) {
      const { findings } = AutoMovieMotionHumanVerdicts.read(performance, hz);
      assert.deepEqual(findings, [], `the greeting clears both bodies and moves continuously at ${hz} Hz`);
    }
  });
