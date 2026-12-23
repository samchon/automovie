import assert from "node:assert/strict";

import { PlaygroundPerformance } from "../playground/package/PlaygroundPerformance";
import { SCENE_FPS } from "../scenes/SCENE_FPS";
import { FILM_FPS } from "../takes/FILM_FPS";
import { readPerformance } from "../takes/package/readPerformance";
import { checkSceneTakes } from "./checkSceneTakes";

/** Both friends settle before the clasp and high five on every published take. */
export const checkMeeting: checkSceneTakes.IReader = {
  scene: "meeting",
  takes: checkSceneTakes.list(["meeting"]).map(({ index }) => index),
  read({ composition, performance, baked, compiler }): void {
    const friends = ["ana", "ben"].map((subject: string) => {
      const actions = readPerformance.actions(performance, subject, false);
      const shake: number = actions.findIndex(({ program }) => program === "handshake");
      assert.ok(shake > 0);
      const stand = actions[shake - 1]!;
      assert.equal(stand.program, "stand");
      assert.ok(stand.interval.end > stand.entry, `${subject} finishes greeting before the clasp`);
      const track = baked.timeline.tracks.find((item) => item.subject === subject)!;
      const events = track.spans.flatMap((span) => span.events);
      return ["clasp", "meet"].map((cue: string): number => {
        const event = events.find(({ name }) => name === cue);
        assert.ok(event, `${subject} reaches ${cue}`);
        return event.seconds;
      });
    });
    for (const [index, time] of friends[0]!.entries())
      assert.ok(Math.abs(time - friends[1]![index]!) <= 1e-6, "the two hands arrive together");
    const people = composition.performers.map(({ subject }) => subject);
    const audited = PlaygroundPerformance.prepare(
      composition,
      undefined,
      undefined,
      false,
      { keypoints: people, shapes: people, mass: people },
      compiler,
    );
    assert.ok(audited.success, audited.success ? undefined : JSON.stringify(audited.errors));
    // Cal's forearm can cross the torso between half-frame samples while
    // lifting the phone. Read the greeting down to quarter frames.
    for (const hz of [SCENE_FPS, FILM_FPS, 2 * FILM_FPS, 4 * FILM_FPS]) {
      const report = readPerformance.humanVerdicts(compiler, audited.value.performance, hz);
      assert.ok(report.success, report.success ? undefined : JSON.stringify(report.errors));
      assert.deepEqual(report.value.findings, [], `the greeting clears both bodies and moves continuously at ${hz} Hz`);
    }
  },
};
