import type {
  IAutoMovieSequenceEntry,
  IAutoMovieShot,
} from "@automovie/interface";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { hasViolation } from "../../../../tooling/test-runner/src/support/archetypes/hasViolation";
import { assert, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineEditorial } from "../index";

test("assembles playable shot sequences and rejects invalid entries", (): void => {
  function shot(id: string, duration: number): IAutoMovieShot {
    return {
      id,
      name: null,
      scene: "scene-duel",
      camera: "cam-main",
      cameraMotion: null,
      performances: [],
      objectMotions: [],
      duration,
    };
  }

  const cut = AutoMovieEngineEditorial.cutSequence(
    {
      sequence: { id: "seq-duel", name: "the duel" },
      fps: 24,
      entries: [
        { shot: "shot:beat-1", trim: null, transition: null },
        {
          shot: "shot:beat-2",
          trim: { start: 0.5, duration: 2 },
          transition: null,
        },
        {
          shot: "shot:beat-1",
          trim: null,
          transition: { kind: "crossDissolve", duration: 0.5 },
        },
      ],
      pacing: "hold the charge, snap the strike, breathe on the aftermath.",
      continuity: "the strike ends where the aftermath begins.",
    },
    [shot("shot:beat-1", 3), shot("shot:beat-2", 4)],
  );
  assert.deepEqual(cut.success, true, "success");
  if (cut.success === true) {
    assert.deepEqual(cut.sequence.id, "seq-duel", "sequence id");
    assert.deepEqual(cut.sequence.fps, 24, "fps");
    assert.deepEqual(
      cut.sequence.shots.map(
        (entry: IAutoMovieSequenceEntry): string => entry.shot,
      ),
      ["shot:beat-1", "shot:beat-2", "shot:beat-1"],
      "order",
    );
    assert.equal(nclose(cut.runtime, 7.5, 1e-12), true, "runtime");
  }

  const duplicate = AutoMovieEngineEditorial.cutSequence(
    {
      sequence: { id: "seq-duplicate-shot", name: "ambiguous source shots" },
      fps: 24,
      entries: [
        {
          shot: "shot:beat-1",
          trim: { start: 0, duration: 2.5 },
          transition: null,
        },
      ],
      pacing: "n/a",
      continuity: "n/a",
    },
    [shot("shot:beat-1", 1), shot("shot:beat-1", 3)],
  );
  assert.deepEqual(duplicate.success, false, "duplicate fails");
  assert.equal(
    duplicate.success === false &&
      hasViolation(duplicate, "type", "$shots[1].id"),
    true,
    "duplicate id",
  );

  const empty = shot("shot:zero", 0);
  const zero = AutoMovieEngineEditorial.cutSequence(
    {
      sequence: { id: "seq-bad-shot-duration", name: "bad source shots" },
      fps: 24,
      entries: [
        { shot: "shot:ok", trim: null, transition: null },
        { shot: "shot:zero", trim: null, transition: null },
      ],
      pacing: "n/a",
      continuity: "n/a",
    },
    [shot("shot:ok", 1), empty],
  );
  assert.deepEqual(zero.success, false, "zero duration fails");
  assert.equal(
    zero.success === false && hasViolation(zero, "range", "$shots[1].duration"),
    true,
    "zero duration path",
  );

  const nothing = AutoMovieEngineEditorial.cutSequence(
    {
      sequence: { id: "seq-empty", name: "nothing" },
      fps: 0,
      entries: [],
      pacing: "n/a",
      continuity: "n/a",
    },
    [],
  );
  assert.deepEqual(nothing.success, false, "empty fails");
  assert.equal(
    nothing.success === false && hasViolation(nothing, "range", "$input.fps"),
    true,
    "fps",
  );
  assert.equal(
    nothing.success === false &&
      hasViolation(nothing, "type", "$input.entries"),
    true,
    "entries",
  );
});
