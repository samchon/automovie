import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { checkHumanMotion } from "../../checks/checkHumanMotion";
import { checkPickupTakes } from "../../checks/checkPickupTakes";
import { checkSceneTakes } from "../../checks/checkSceneTakes";
import { requireSceneResult } from "../../checks/requireSceneResult";
import { PlaygroundPerformance } from "../../playground/package/PlaygroundPerformance";
import { FILM_FPS } from "../FILM_FPS";
import { readPerformance } from "./readPerformance";

const PLAY: number = 120_000;

describe("typing and instrumental score performances in gallery scenes", () => {
  test("typing-at-the-counter take 0 plays all three typing passages cleanly through baking and motion audit", { timeout: PLAY }, () => {
    const played = checkPickupTakes.play("typing-at-the-counter", 0);
    const { performance, baked } = played;
    const liveAudit = readPerformance.humanVerdicts(performance, 2 * FILM_FPS);
    assert.ok(liveAudit.success, liveAudit.success ? undefined : JSON.stringify(liveAudit.errors));
    assert.deepEqual(liveAudit.value.findings, [], `live audit findings: ${JSON.stringify(liveAudit.value.findings)}`);
    assert.ok(baked.track.frames > 1);
    const decodedAudit = readPerformance.humanVerdicts(
      performance,
      2 * FILM_FPS,
      undefined,
      checkHumanMotion.displayedCast(baked),
    );
    assert.ok(decodedAudit.success, decodedAudit.success ? undefined : JSON.stringify(decodedAudit.errors));
    assert.deepEqual(
      decodedAudit.value.findings.filter((f) => !(f.check === "range" && /^(left|right)LowerArm\.abduction$/.test(f.where))),
      [],
      `decoded non-elbow-gimbal findings: ${JSON.stringify(decodedAudit.value.findings)}`,
    );
    const typing = readPerformance.actions(performance, "rec", false).filter(({ program }) => program === "typeText");
    assert.equal(typing.length, 3);
    for (const row of typing) {
      const presses = row.events.filter(({ name }) => name.startsWith("press"));
      assert.ok(presses.length > 0);
      for (let i = 1; i < presses.length; ++i)
        assert.ok(presses[i - 1]!.filmSecond < presses[i]!.filmSecond);
      const contacts = performance.contacts.filter((c) => c.performer === "rec" && c.action === row.action && c.counterpart === "keyboard");
      assert.equal(contacts.length, presses.length);
      for (const c of contacts) {
        assert.equal(c.kind, "bear");
        assert.equal(c.load, 0);
        assert.ok(c.part === "leftHand" || c.part === "rightHand");
        assert.ok(c.region !== undefined);
      }
    }
  });

  test("office take 0 plays Dee's seated typing passage cleanly", { timeout: PLAY }, () => {
    const [job] = checkSceneTakes.list(["office"]);
    assert.ok(job);
    const full = checkSceneTakes.compose(job);
    const deeSeatedTyping = {
      ...full,
      performers: full.performers
        .filter(({ subject }) => subject === "dee")
        .map((person) => ({ ...person, actions: person.actions.slice(0, 2) })),
    };
    const prepared = PlaygroundPerformance.prepare(deeSeatedTyping);
    assert.ok(prepared.success, prepared.success ? undefined : JSON.stringify(prepared.errors));
    const typing = readPerformance.actions(prepared.value.performance, "dee", false).find(({ program }) => program === "typeText");
    assert.ok(typing);
    assert.equal(typing.events.filter(({ name }) => name.startsWith("press")).length, "the scene opens".length);
  });

  for (const take of [0, 2])
    test(`fingers take ${take}: typist, seated pianist (middle C = key40) and seated guitarist perform cleanly`, { timeout: PLAY }, () => {
      const job = checkSceneTakes.list(["fingers"])[take];
      assert.ok(job);
      const full = checkSceneTakes.compose(job);
      const sub = {
        ...full,
        performers: full.performers
          .filter(({ subject }) => subject !== "wri")
          .map((person) =>
            person.subject !== "pia" ? person : {
              ...person,
              actions: person.actions.map((action) =>
                action.name !== "play" ? action : {
                  ...action,
                  params: {
                    ...(action.params as Record<string, unknown>),
                    instrument: {
                      ...((action.params as { instrument: Record<string, unknown> }).instrument),
                      zero: 20,
                    },
                  },
                },
              ),
            },
          ),
      };
      const people = sub.performers.map(({ subject }) => subject);
      const played = checkSceneTakes.play(job, sub, { keypoints: people, shapes: people, mass: people });
      assert.ok(played.success, played.success ? undefined : played.errors.map(({ reason }) => reason).join("\n"));
      const { performance, baked } = played.value;
      assert.ok(performance);

      const typing = readPerformance.instant(performance, "typing", "press1");
      assert.ok(typing > 0);

      const note = readPerformance.instant(performance, "piano-phrase", "press1");
      assert.ok(readPerformance.state(performance, "piano")(note + 0.125).key40! > 0, "the stock middle C key moves");

      const guitar = readPerformance.actions(performance, "gui", false).find(({ program }) => program === "play");
      assert.ok(guitar);
      const phrase = readPerformance.eventTime(guitar, "press1");
      const guiBody = readPerformance.bodyOf(sub, "gui");
      const thigh = readPerformance.prepareBoneSite(guiBody, "thighFrontLeft", "gui");
      const lap = requireSceneResult(readPerformance.site(performance, "guitar", "lap")(phrase));
      assert.ok(
        AutoMovieGeometryVector3.distance(lap.position, thigh.at(readPerformance.bones(performance, "gui")(phrase)).point) <=
          AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        "the displayed guitar rim rests on the playing actor's thigh",
      );

      // Verify zero audit findings on the score actions themselves (typing, piano-phrase, guitar-phrase).
      const scoreActs = new Set(["typing", "piano-phrase", "guitar-phrase"]);
      const liveAudit = readPerformance.humanVerdicts(performance, 2 * FILM_FPS);
      assert.ok(liveAudit.success, liveAudit.success ? undefined : JSON.stringify(liveAudit.errors));
      const scoreFindings = liveAudit.value.findings.filter((finding) => finding.act !== undefined && scoreActs.has(finding.act));
      assert.deepEqual(scoreFindings, [], `live score audit findings: ${JSON.stringify(scoreFindings)}`);
      assert.ok(baked.track.frames > 1);
    });
});
