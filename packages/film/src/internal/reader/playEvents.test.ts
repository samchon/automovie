import type {
  IAutoMovieCompilerQueryContext, IAutoMovieSequence, IAutoMovieStagedEvent, IAutoMovieStagedMotion, IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ISourceRange } from "../edit-clock/ISourceRange";
import { exactSeconds } from "../edit-clock/exactSeconds";
import { layoutEdit } from "../edit-clock/layoutEdit";
import { postMotion } from "../test/staged/postMotion";
import { prepareTestScene } from "../test/staged/prepareTestScene";
import { isDeclaredEvent } from "./isDeclaredEvent";
import { playEvents } from "./playEvents";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

function happens(kind: IAutoMovieStagedEvent["kind"], second: number): IAutoMovieStagedEvent {
  return { kind, second, statement: { path: ["act", "knock"], passes: [2] }, bodies: Int32Array.of(0), relation: -1,
    normal: null, point: null, impulse: null, speed: null };
}

test("a play lists what its staging has happen while it is seen, beside the events of its shot", (): void => {
  const motion: IAutoMovieStagedMotion = { ...postMotion(ORIGIN, ORIGIN),
    events: [happens("begin", 0.5), happens("impact", 1.5), happens("end", 3)] };
  const staged: ReturnType<typeof prepareTestScene> = prepareTestScene(motion);
  assert.ok(staged.success);
  // The play shows 1 to 3 s of the film at twice the speed.
  const range: ISourceRange = { start: exactSeconds(1), end: exactSeconds(3), events: [{ id: "bang", second: exactSeconds(1) }] };
  const sequence: IAutoMovieCompilerQueryContext.IData<IAutoMovieSequence> = {
    type: "sequence", name: null, id: "s", rate: { numerator: 24, denominator: 1 }, entries: [{ type: "play", id: "a",
      shot: { type: "reference", target: "shot", id: "shot" }, transition: null, trim: null, playbackRate: 2 }],
  };
  const edit: ReturnType<typeof layoutEdit> = layoutEdit(sequence, new Map([["a", range]]));
  assert.ok(edit.success);
  const listed: ReturnType<typeof playEvents> = playEvents(...([{}, edit.value, edit.value.spans[0],
    { shot: { id: "shot", events: [{ id: "bang" }] }, range }, { stage: null, staged: staged.value },
  ] as unknown as Parameters<typeof playEvents>));
  assert.ok(listed.success);
  assert.deepEqual(listed.value.map(({ id, filmSecond, productionSecond, frame }) => [id, filmSecond, productionSecond, frame]), [
    ["bang", 2, 0.5, 12], ["act/knock#2@impact", 1.5, 0.25, 6],
  ]);
  assert.deepEqual(listed.value.map(isDeclaredEvent), [true, false]);
  assert.equal(listed.value[1]!.staged, motion.events[1]);
});
