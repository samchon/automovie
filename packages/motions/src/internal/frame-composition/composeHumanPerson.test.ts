import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  IAutoMovieMotionHumanComposed,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import { standingPerformanceState } from "../test/motions/standingPerformanceState";
import type { IHumanPlacedPrefix } from "./IHumanPlacedPrefix";
import { composeHumanPerson } from "./composeHumanPerson";

test("binds the new successor without rebuilding an independent earlier segment", async () => {
  const { append } = await placedSegments();
  const first: IAutoMovieMotionHumanSegment = append();
  const second: IAutoMovieMotionHumanSegment = append();
  const earlier: IAutoMovieMotionHumanSegment["composed"] = first.composed;
  const previous: IAutoMovieMotionHumanSegment["composed"] = second.composed;
  const earlierPose: ReturnType<IAutoMovieMotionHumanComposed["read"]> =
    earlier.read(0.4);

  const third: IAutoMovieMotionHumanSegment = append();

  assert.equal(first.composed, earlier);
  assert.deepEqual(first.composed.read(0.4), earlierPose);
  assert.notEqual(second.composed, previous);
  assert.equal(second.composed.motion.end, 2);
  assert.equal(third.composed.motion.end, Infinity);
});

test("rebinds an earlier segment that names another performer's frame", async () => {
  const { append } = await placedSegments();
  const first: IAutoMovieMotionHumanSegment = append([
    { name: "partner", target: { type: "root", entity: "guest" } },
  ]);
  append();
  const prior: IAutoMovieMotionHumanSegment["composed"] = first.composed;

  append();

  assert.notEqual(first.composed, prior);
  assert.equal(first.composed.motion.end, 1);
});

test("recomposes every segment when placement keeps no record", async () => {
  const { append } = await placedSegments(false);
  const first: IAutoMovieMotionHumanSegment = append();
  append();
  const earlier: IAutoMovieMotionHumanSegment["composed"] = first.composed;

  append();

  assert.notEqual(first.composed, earlier);
  assert.equal(first.composed.motion.end, 1);
});

test("binds a new successor on a self-contained layered performer without rebuilding earlier segments", async () => {
  const { state } = await standingPerformanceState();
  const owner: IAutoMovieMotionHumanSegment.IPerson = state.people[0]!;
  const template: IAutoMovieMotionHumanSegment = owner.segments[0]!;
  const person: IAutoMovieMotionHumanSegment.IPerson = {
    ...owner,
    segments: [],
    overlays: [],
    holds: [],
    layers: [
      {
        layer: {
          name: "breathing",
          prepare: () => ({ ...template.motion, inputs: [], tracks: [] }),
        },
        start: -Infinity,
        end: Infinity,
        fade: 0,
        part: { ...template.motion, inputs: [], tracks: [] },
      },
    ],
  };
  const prefixes: Map<IAutoMovieMotionHumanSegment.IPerson, IHumanPlacedPrefix> =
    new Map();
  function append(): IAutoMovieMotionHumanSegment {
    const index: number = person.segments.length;
    const segment: IAutoMovieMotionHumanSegment = {
      ...template,
      index,
      entry: index,
      offset: index,
      entryTime: index,
      end: index + 1,
      motion: { ...template.motion, inputs: [], tracks: [] },
    };
    person.segments.push(segment);
    composeHumanPerson(person, true, prefixes);
    return segment;
  }
  const first: IAutoMovieMotionHumanSegment = append();
  const second: IAutoMovieMotionHumanSegment = append();
  const earlier: IAutoMovieMotionHumanSegment["composed"] = first.composed;
  const previous: IAutoMovieMotionHumanSegment["composed"] = second.composed;
  append();
  assert.equal(first.composed, earlier);
  assert.notEqual(second.composed, previous);
});

/** Appends one placed action and composes its person. */
interface IPlacedSegments {
  append(
    inputs?: readonly IAutoMovieMotionHumanPreparedInput[],
  ): IAutoMovieMotionHumanSegment;
}

/** Append segments to a fresh standing person, keeping placement records when `recorded`. */
async function placedSegments(recorded: boolean = true): Promise<IPlacedSegments> {
  const { state } = await standingPerformanceState();
  const owner: IAutoMovieMotionHumanSegment.IPerson = state.people[0]!;
  const template: IAutoMovieMotionHumanSegment = owner.segments[0]!;
  const person: IAutoMovieMotionHumanSegment.IPerson = {
    ...owner,
    segments: [],
    overlays: [],
    holds: [],
    layers: [],
  };
  const prefixes:
    | Map<IAutoMovieMotionHumanSegment.IPerson, IHumanPlacedPrefix>
    | undefined = recorded ? new Map() : undefined;
  return {
    append(inputs = []): IAutoMovieMotionHumanSegment {
      const index: number = person.segments.length;
      const segment: IAutoMovieMotionHumanSegment = {
        ...template,
        index,
        entry: index,
        offset: index,
        entryTime: index,
        end: index + 1,
        motion: { ...template.motion, inputs, tracks: [] },
      };
      person.segments.push(segment);
      composeHumanPerson(person, true, prefixes);
      return segment;
    },
  };
}
