import type { IAutoMovieStagedMotion } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieKinematicsLooseStopping } from "../../services/AutoMovieKinematicsLooseStopping";
import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import { keepDraft } from "./keepDraft";

type Timed = AutoMovieKinematicsStepPlaying.ITimed;
type Movement = AutoMovieKinematicsStepPlaying.IMovement;
type Run = AutoMovieKinematicsLooseStopping.ILooseRun;

test("a draft is written again only when something that it reads is another object", (): void => {
  let written: number = 0;
  const draft = keepDraft(() => ({ success: true, value: { digest: `${++written}` } as IAutoMovieStagedMotion }));
  let charged = 0;
  const timed = {
    staging: {}, schedule: {}, tracks: [], begin: 0,
    passes: { debit(resource: string) {
      assert.equal(resource, "drafts");
      assert.equal(charged, written);
      ++charged;
    } },
  } as unknown as Timed;
  const movement = { pieces: [], runs: [] } as unknown as Movement;
  const run = { loose: [], events: [], opened: [], findings: [] } as unknown as Run;
  const first = draft(timed, movement, [run], 2);

  // Other holders of the same parts, and findings that were placed since, change nothing that is written.
  assert.equal(draft({ ...timed }, { ...movement, runs: [] }, [{ ...run, findings: [] }], 2), first);
  assert.equal(written, 1);

  const others: readonly Parameters<typeof draft>[] = [
    [{ ...timed, tracks: [] }, movement, [run], 2],
    [{ ...timed, touches: [] }, movement, [run], 2],
    [timed, { ...movement, pieces: [] }, [run], 2],
    [timed, movement, [{ ...run, loose: [] }], 2],
    [timed, movement, [], 2],
    [timed, movement, [run], 3],
    [timed, movement, [run]],
  ];
  others.forEach((asked, index) => {
    draft(...asked);
    draft(...asked);
    assert.equal(written, index + 2);
    assert.equal(charged, written);
  });
});
