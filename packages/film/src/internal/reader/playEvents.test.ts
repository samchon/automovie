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

/** List the events of a play that shows 1 to 3 s of a motion at twice the speed. */
function list(motion: IAutoMovieStagedMotion, declared: readonly object[]): ReturnType<typeof playEvents> {
  const staged: ReturnType<typeof prepareTestScene> = prepareTestScene(motion);
  assert.ok(staged.success);
  const range: ISourceRange = { start: exactSeconds(1), end: exactSeconds(3), events: [{ id: "bang", second: exactSeconds(1) }] };
  const sequence: IAutoMovieCompilerQueryContext.IData<IAutoMovieSequence> = {
    type: "sequence", name: null, id: "s", rate: { numerator: 24, denominator: 1 }, entries: [{ type: "play", id: "a",
      shot: { type: "reference", target: "shot", id: "shot" }, transition: null, trim: null, playbackRate: 2 }],
  };
  const edit: ReturnType<typeof layoutEdit> = layoutEdit(sequence, new Map([["a", range]]));
  assert.ok(edit.success);
  return playEvents(...([{}, edit.value, edit.value.spans[0],
    { shot: { id: "shot", events: declared }, range }, { stage: null, staged: staged.value },
  ] as unknown as Parameters<typeof playEvents>));
}

test("a play lists what its staging has happen while it is seen, beside the events of its shot", (): void => {
  const motion: IAutoMovieStagedMotion = { ...postMotion(ORIGIN, ORIGIN),
    events: [happens("begin", 0.5), happens("impact", 1.5), happens("end", 3)] };
  const listed: ReturnType<typeof playEvents> = list(motion, [{ id: "bang" }]);
  assert.ok(listed.success);
  assert.deepEqual(listed.value.map(({ id, filmSecond, productionSecond, frame }) => [id, filmSecond, productionSecond, frame]), [
    ["bang", 2, 0.5, 12], ["act/knock#2@impact", 1.5, 0.25, 6],
  ]);
  assert.deepEqual(listed.value.map(isDeclaredEvent), [true, false]);
  assert.equal(listed.value[1]!.staged, motion.events[1]);
});

test("each act of a staging is listed where it begins and where it ends", (): void => {
  const act: NonNullable<IAutoMovieStagedMotion["groups"]>[number] = {
    statement: { path: ["act"], passes: [2] }, interval: { start: 1.5, end: 2.5 },
  };
  const early: typeof act = { statement: { path: ["early"], passes: [] }, interval: { start: 0, end: 2 } };
  const listed: ReturnType<typeof playEvents> = list({ ...postMotion(ORIGIN, ORIGIN), events: [], groups: [early, act] }, [{ id: "bang" }]);
  assert.ok(listed.success);
  assert.deepEqual(listed.value.map(({ id, filmSecond }) => [id, filmSecond]), [
    ["bang", 2], ["early@end", 2], ["act#2@begin", 1.5], ["act#2@end", 2.5],
  ]);
  assert.deepEqual(listed.value.map(isDeclaredEvent), [true, false, false, false]);
});

test("an event whose fact does not hold stays listed, and the fact is told where the shot declares it", (): void => {
  const arm = { kind: "joint-angle", actor: "post", bone: "arm", axis: "turn", operator: "==", tolerance: 1 };
  // The arm rests at 30 degrees. The first event of the shot is outside the range, so the range does not have it.
  const listed: ReturnType<typeof playEvents> = list(postMotion(ORIGIN, ORIGIN),
    [{ id: "early" }, { id: "bang", predicates: [{ ...arm, value: 30 }, { ...arm, value: 45 }] }]);
  assert.ok(!listed.success);
  assert.deepEqual(listed.errors.map(({ segments }) => segments), [["events", 1, "predicates", 1]]);
  assert.deepEqual(listed.value.map(({ id }): string => id), ["bang"]);
});
