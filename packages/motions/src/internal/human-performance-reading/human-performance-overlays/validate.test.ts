import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { standingPerformanceState } from "../../test/motions/standingPerformanceState";
import { requireUnclaimed } from "./requireUnclaimed";
import { requireYielded } from "./requireYielded";
import { validate } from "./validate";

test("an unlayered performer needs no carrier traversal", async (): Promise<void> => {
  const { state }: standingPerformanceState.IResult = await standingPerformanceState();
  const actor: IAutoMovieMotionHumanSegment.IPerson = state.people[0]!;
  let traversals: number = 0;
  const person: IAutoMovieMotionHumanSegment.IPerson = {
    ...actor,
    get segments(): IAutoMovieMotionHumanSegment[] {
      ++traversals;
      return actor.segments;
    },
  };
  validate(person, state);
  assert.equal(traversals, 0);
});

test("a later carrier takes the supporting arm only from its first loaded instant", async (): Promise<void> => {
  const { state }: standingPerformanceState.IResult = await standingPerformanceState();
  const person: IAutoMovieMotionHumanSegment.IPerson = state.people[0]!;
  const first: IAutoMovieMotionHumanSegment = person.segments[0]!;
  const second: IAutoMovieMotionHumanSegment = person.segments[1]!;
  const carrier: IAutoMovieMotionHumanSegment = {
    ...second,
    name: "kneel",
    motion: {
      ...second.motion,
      yields: ["leftHand", "leftArm", "rightHand"],
      contacts: [
        { part: "rightHand", kind: "bear", support: { kind: "ground" }, start: 0, end: 1 },
        { part: "leftHand", kind: "bear", support: { kind: "ground" }, start: 0, end: 1, load: 0 },
        { part: "leftLowerArm", kind: "bear", support: { kind: "ground" }, start: 0.25, end: 0.75 },
      ],
    },
  };
  person.segments[1] = carrier;
  const overlay: IAutoMovieMotionHumanSegment.IOverlay = {
    ...first, index: 0, entry: 2, entryTime: 0.25, offset: 0.25, end: 2,
    name: "gesture", id: "greeting", channels: ["leftIndex"],
  };
  person.overlays.push(overlay);
  const adjacent: IAutoMovieMotionHumanSegment.IOverlay = {
    ...overlay, index: 1, channels: ["leftHand"], entryTime: 2, end: 3,
  };
  assert.deepEqual(requireUnclaimed(person, adjacent), []);
  assert.equal(requireUnclaimed(person, { ...adjacent, entryTime: 2 - Number.EPSILON }).length, 1);
  validate(person, state);
  assert.equal(overlay.end, 1.25);
  assert.equal(state.clipped[overlay.entry], overlay.end);
  validate(person, state);
  assert.equal(state.diagnostics?.length, 1);
  const issue: IAutoMovieMotionError = state.diagnostics![0]!;
  assert.equal(issue.kind, "channel");
  assert.equal(issue.performer, "actor");
  assert.equal(issue.act, "gesture");
  assert.equal(issue.instance, 1);
  assert.equal(issue.location?.filmTime, 1.25);
  assert.deepEqual(issue.value, ["leftIndex"]);
  const release: number = 1.75;
  assert.deepEqual(requireYielded(carrier, "gesture", ["leftArm"], { start: release, end: 2 }), []);
  assert.equal(requireYielded(carrier, "gesture", ["leftArm"], {
    start: release - Number.EPSILON, end: 2,
  }).length, 1);
});
