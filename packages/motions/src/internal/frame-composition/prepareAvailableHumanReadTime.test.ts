import type {
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import { standingPerformanceState } from "../../../../../tooling/test-runner/src/support/motions/standingPerformanceState";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareAvailableHumanReadTime } from "./prepareAvailableHumanReadTime";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";

test("holds a group partner at the last placed end when placement cycles", async () => {
  const { state, person } = await waitingPerformer();
  const demanded: string[] = [];
  state.demand = (subject) => {
    demanded.push(subject);
    return "cycle";
  };
  const read = prepareAvailableHumanReadTime(state, person, () => "partner", 2);
  assert.equal(read(7), 4);
  assert.equal(read(3), 3);
  assert.deepEqual(demanded, ["actor"]);
});

test("reads the requested second once on-demand placement finishes", async () => {
  const { state, person, next } = await waitingPerformer();
  const demanded: string[] = [];
  state.demand = (subject) => {
    demanded.push(subject);
    person.segments.push(next);
    return "placed";
  };
  const read = prepareAvailableHumanReadTime(state, person, () => "partner", 2);
  assert.equal(read(7), 7);
  assert.equal(read(6), 6);
  assert.deepEqual(demanded, ["actor"]);
});

test("uses the known horizon during resolution and reports the last placed end", async () => {
  const { state, person } = await waitingPerformer();
  state.horizon = () => 5;
  const read = prepareAvailableHumanReadTime(
    state,
    person,
    () => "partner",
    undefined,
  );
  assert.equal(read(5 + 1e-9), 5 + 1e-9);
  assert.throws(() => read(5 + 2e-9), (error: unknown): boolean => {
    assert.ok(error instanceof AutoMovieMotionHumanRefusal);
    assert.equal(error.kind, "participant");
    assert.equal(error.axis, "partner");
    assert.equal(error.value, "actor");
    assert.deepEqual(error.feasible, {
      kind: "range",
      minimum: 0,
      maximum: 4,
      unit: "s",
    });
    return true;
  });

  state.resolving = false;
  assert.equal(read(7), 7);
});

async function waitingPerformer(): Promise<{
  state: IHumanPerformanceState;
  person: IAutoMovieMotionHumanSegment.IPerson;
  next: IAutoMovieMotionHumanSegment;
}> {
  const { state } = await standingPerformanceState();
  const person: IAutoMovieMotionHumanSegment.IPerson = state.people[0]!;
  const first: IAutoMovieMotionHumanSegment = person.segments[0]!;
  const second: IAutoMovieMotionHumanSegment = person.segments[1]!;
  person.segments.splice(0, 2, { ...first, end: 4 });
  delete person.entered;
  state.resolving = true;
  return {
    state,
    person,
    next: { ...second, entryTime: 4, offset: 4, end: 8 },
  };
}
