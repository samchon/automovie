import type { AutoMovieKinematicsStepPlaying } from "../../../services/AutoMovieKinematicsStepPlaying";
import { bodiesOfRequest } from "../../loose-running/bodiesOfRequest";

/** Newly completed steps of one leg, per body id, counted from the progress reports. */
export interface IStepWork {
  /** Newly completed steps whose stretch names the body. */
  readonly stretch: Map<string, number>;
  /** Newly completed steps whose loose run names the body. */
  readonly run: Map<string, number>;
  /** All newly completed steps that name the body. */
  readonly total: Map<string, number>;
  /** Distinct step indices completed for the body. */
  readonly completed: Map<string, Set<number>>;
  /** Distinct steps that the plan requires for the body. */
  readonly required: Map<string, Set<number>>;
  /** Progress reports seen for the leg. */
  reports: number;
  /** Replay restarts whose baseline was reset. */
  restarts: number;
  /** Openings of the leg, each resetting the baseline. */
  opens: number;
}

/**
 * Count the steps that finish while a leg plays, per body id.
 *
 * Wraps `asked.open` and `asked.ends` of a local `playLegs` callback. The first progress
 * report of each open (including the skipped steps of `playSteps.ts:328-336`) sets the
 * baseline without counting. Later reports count steps that newly appear in `done`, using
 * the step's stretches and loose-run request bodies. A replay restart resets the baseline
 * while keeping the counts of the attempts. Repeated horizon reads of the same `done` set
 * add nothing.
 */
export function createStepCounter(): {
  readonly wrap: (asked: AutoMovieKinematicsStepPlaying.ILegAsked) => AutoMovieKinematicsStepPlaying.ILegAsked;
  readonly leg: (second: number) => IStepWork;
  readonly legs: () => ReadonlyMap<number, IStepWork>;
} {
  const works: Map<number, IStepWork> = new Map();
  const empty = (): IStepWork => ({
    stretch: new Map(),
    run: new Map(),
    total: new Map(),
    completed: new Map(),
    required: new Map(),
    reports: 0,
    restarts: 0,
    opens: 0,
  });
  const add = (map: Map<string, number>, id: string, count: number = 1): void =>
    void map.set(id, (map.get(id) ?? 0) + count);
  const addIndex = (map: Map<string, Set<number>>, id: string, step: number): void => {
    const found = map.get(id);
    if (found === undefined) map.set(id, new Set([step]));
    else found.add(step);
  };
  const workOf = (second: number): IStepWork => {
    let work = works.get(second);
    if (work === undefined) works.set(second, (work = empty()));
    return work;
  };
  const requireSteps = (work: IStepWork, timed: AutoMovieKinematicsStepPlaying.ITimed): void => {
    const { steps, requests, staging } = timed;
    for (let step: number = 0; step < steps.length; ++step) {
      const { stretches, runs } = steps[step]!;
      for (const { body } of stretches)
        addIndex(work.required, staging.bodies[body]!.id, step);
      for (const { request } of runs)
        for (const body of bodiesOfRequest(requests[request]!))
          addIndex(work.required, staging.bodies[body]!.id, step);
    }
  };
  const record = (
    work: IStepWork,
    timed: AutoMovieKinematicsStepPlaying.ITimed,
    step: number,
  ): void => {
    const one = timed.steps[step];
    if (one === undefined) return;
    const { staging, requests } = timed;
    for (const { body } of one.stretches) {
      const id = staging.bodies[body]!.id;
      add(work.stretch, id);
      add(work.total, id);
      addIndex(work.completed, id, step);
    }
    for (const { request } of one.runs)
      for (const body of bodiesOfRequest(requests[request]!)) {
        const id = staging.bodies[body]!.id;
        add(work.run, id);
        add(work.total, id);
        addIndex(work.completed, id, step);
      }
  };
  return {
    wrap: (asked) => {
      const work = workOf(asked.leg.second);
      let baseline: Set<number> | null = null;
      return {
        ...asked,
        open: (timed) => {
          work.opens += 1;
          baseline = null;
          requireSteps(work, timed);
          return asked.open(timed);
        },
        ends: (progress, finished) => {
          work.reports += 1;
          const done = progress.done;
          if (baseline === null || [...baseline].some((step) => !done.has(step))) {
            if (baseline !== null) work.restarts += 1;
            baseline = new Set(done);
          } else {
            for (const step of done) {
              if (baseline.has(step)) continue;
              baseline.add(step);
              record(work, progress.timed, step);
            }
          }
          return finished === undefined ? asked.ends(progress) : asked.ends(progress, finished);
        },
      };
    },
    leg: workOf,
    legs: () => works,
  };
}
