import type {
  IAutoMovieError,
  IAutoMovieMotionAgenda,
  IAutoMovieMotionAgendaPlan,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanCue,
  IAutoMovieResult,
} from "@automovie/interface";

import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
import type { IAgendaLeg } from "./IAgendaLeg";
import type { IAgendaSimulation } from "./IAgendaSimulation";
import { admitAgenda } from "./admitAgenda";
import { createAgendaSimulation } from "./createAgendaSimulation";

/** Request priority of a station's own closing: served before any actor. */
const CLOSING: number = 0;

/** Request priority of an actor. */
const ACTOR: number = 1;

/**
 * Plan every actor's jobs on the film clock by running them as processes of a
 * SimPy discrete-event simulation (`createAgendaSimulation`).
 *
 * Each station is a priority resource of its capacity, and each station keeps
 * the objects left at it in a filter store. A station's opening hours are a
 * process that, at each closing, requests every place at the closing priority,
 * so it is served before waiting actors and after those already served, and
 * gives them back at the next opening; after the last closing it keeps them.
 * Stations' processes start first, in id order, then actors' in subject id
 * order, then authored order, so ties at one second resolve in that order.
 *
 * An actor walks each leg for the seconds the leg reader gives. A visit or a
 * queue requests its station, stays `dwell` and releases it; work stays
 * `cycle` times `repetitions`. A resource grants its waiting requests in
 * `PriorityRequest` key order, `(priority, request time)`, so actors are
 * served first in, first out (SimPy `Resource._do_put` and `_do_get`), and
 * the actors waiting at a station form its line; each station a queue names publishes a `release`
 * instant at every reservation start, when the served actor leaves the head. A carry walks to `from`, gets the object from that
 * station's store, requests the station, stays, releases it, walks to `to`,
 * requests it, stays and puts the object in its store as it leaves. The actor
 * owns the object from the get until the put.
 *
 * A job fails by name: a leg the reader refuses; a station that never serves
 * the actor before the events run out, which only closing can cause; or an
 * object never left where the actor waits for it, standing at another station
 * or kept by an actor whose carry failed. Its actor's later jobs fail after it.
 */
export function planAgenda(
  agenda: IAutoMovieMotionAgenda,
  leg: IAgendaLeg,
): IAutoMovieResult<IAutoMovieMotionAgendaPlan, IAutoMovieMotionError, null> {
  const errors: IAutoMovieMotionError[] = admitAgenda(agenda);
  if (errors.length !== 0) return { success: false, value: null, errors };

  const sim: IAgendaSimulation = createAgendaSimulation();
  const counts: { legs: number; checks: number } = { legs: 0, checks: 0 };
  const attempt = (request: IAgendaSimulation.IRequest): void => {
    if (request.priority === ACTOR) ++counts.checks;
  };
  const order = <T extends { readonly id: string }>(items: readonly T[]): T[] =>
    [...items].sort((a: T, b: T): number => compare(a.id, b.id));
  const resources: Map<string, IAgendaSimulation.IResource> = new Map();
  const stores: Map<string, IAgendaSimulation.IStore> = new Map();
  for (const station of order(agenda.stations)) {
    resources.set(station.id, sim.resource(station.capacity, attempt));
    stores.set(station.id, sim.store());
  }
  for (const [object, at] of Object.entries(agenda.objects).sort(
    ([a]: [string, string], [b]: [string, string]): number => compare(a, b),
  ))
    stores.get(at)!.put(object);
  for (const station of order(agenda.stations))
    sim.process(keepHours(sim, station, resources.get(station.id)!));

  const reservations: IAutoMovieMotionAgendaPlan.IReservation[] = [];
  const owners: IOwner[] = [];
  const runs: IRun[] = agenda.actors.map(
    (actor: IAutoMovieMotionAgenda.IActor, index: number): IRun => ({
      index,
      actor,
      jobs: actor.jobs.map((): undefined => undefined),
      waiting: null,
    }),
  );
  for (const run of [...runs].sort(
    (a: IRun, b: IRun): number =>
      compare(a.actor.subject, b.actor.subject) || a.index - b.index,
  ))
    sim.process(perform(run));
  sim.run();

  // A process still waiting when no event is left is never served.
  for (const run of runs) {
    const waiting: IWaiting | null = run.waiting;
    if (waiting === null) continue;
    if (waiting.kind === "station")
      fail(run, waiting.job, { kind: "closed", station: waiting.station, arrive: waiting.arrive });
    else {
      const at: string | undefined = [...stores.entries()].find(
        ([, store]: [string, IAgendaSimulation.IStore]): boolean =>
          store.items.includes(waiting.object),
      )?.[0];
      const keeper: IOwner | undefined = owners.find(
        (owner: IOwner): boolean => owner.object === waiting.object && owner.end === null,
      );
      fail(
        run,
        waiting.job,
        at !== undefined
          ? { kind: "elsewhere", object: waiting.object, at }
          : { kind: "held", object: waiting.object, subject: keeper?.subject ?? "" },
      );
    }
  }

  reservations.sort(
    (
      a: IAutoMovieMotionAgendaPlan.IReservation,
      b: IAutoMovieMotionAgendaPlan.IReservation,
    ): number =>
      compare(a.station, b.station) || a.start - b.start || compare(a.subject, b.subject),
  );
  // Each served actor leaves the head of the line as its reservation begins.
  const queued: ReadonlySet<string> = new Set<string>(
    agenda.actors.flatMap((actor: IAutoMovieMotionAgenda.IActor): string[] =>
      actor.jobs.flatMap((job: IAutoMovieMotionAgenda.IJob): string[] =>
        job.type === "queue" ? [job.station] : [],
      ),
    ),
  );
  const releases: Record<string, IAutoMovieMotionHumanCue.IInstants> = {};
  for (const station of order(agenda.stations))
    if (queued.has(station.id))
      releases[station.id] = {
        instants: reservations
          .filter((r: IAutoMovieMotionAgendaPlan.IReservation): boolean => r.station === station.id)
          .map(
            (r: IAutoMovieMotionAgendaPlan.IReservation): IAutoMovieMotionHumanCue.IInstantsInstant => ({
              label: "release",
              time: r.start,
            }),
          ),
      };

  return {
    success: true,
    value: {
      actors: runs.map((run: IRun): IAutoMovieMotionAgendaPlan.IActor => ({
        subject: run.actor.subject,
        jobs: run.jobs.map(
          (job: IAutoMovieMotionAgendaPlan.IJob | undefined): IAutoMovieMotionAgendaPlan.IJob => job!,
        ),
      })),
      reservations,
      owners: owners
        .map((owner: IOwner): IAutoMovieMotionAgendaPlan.IOwner => ({ ...owner }))
        .sort(
          (a: IAutoMovieMotionAgendaPlan.IOwner, b: IAutoMovieMotionAgendaPlan.IOwner): number =>
            compare(a.object, b.object) || a.start - b.start,
        ),
      releases,
      counts,
    },
  };

  /** Record a failed job, and every later job of its actor as failed after it. */
  function fail(run: IRun, job: number, cause: IAutoMovieMotionAgendaPlan.ICause): void {
    run.jobs[job] = { job, type: run.actor.jobs[job]!.type, status: "failed", cause };
    for (let later: number = job + 1; later < run.jobs.length; ++later)
      run.jobs[later] = {
        job: later,
        type: run.actor.jobs[later]!.type,
        status: "failed",
        cause: { kind: "after", job },
      };
    run.waiting = null;
  }

  /** The actor's process: its jobs in order, until one fails. */
  function* perform(run: IRun): Generator<IAgendaSimulation.IEvent, void, unknown> {
    const { actor }: IRun = run;
    let place: string = actor.from;
    if (actor.start > 0) yield sim.timeout(actor.start);
    for (const [job, declared] of actor.jobs.entries()) {
      const start: number = sim.now();
      const legs: IAutoMovieMotionAgendaPlan.ILeg[] = [];
      const stays: IAutoMovieMotionAgendaPlan.IStay[] = [];

      // Walk to `to`; false when the leg reader refuses the walk.
      const walk = function* (to: string): Generator<IAgendaSimulation.IEvent, boolean, unknown> {
        if (to === place) return true;
        ++counts.legs;
        const at: number = sim.now();
        const walked: IAutoMovieResult<number, IAutoMovieError, null> = leg(actor.subject, place, to, at);
        const errors: readonly IAutoMovieError[] | null = !walked.success
          ? walked.errors
          : Number.isFinite(walked.value) && walked.value >= 0
            ? null
            : [
                toHumanMotionError({
                  performer: actor.subject,
                  kind: "parameter",
                  axis: "leg",
                  value: walked.value,
                  reason: `the walk from "${place}" to "${to}" must last a finite, non-negative number of seconds`,
                  fix: "return the walk's duration in seconds from the leg reader",
                }),
              ];
        if (errors !== null || !walked.success) {
          fail(run, job, { kind: "unreachable", from: place, to, at, errors: errors ?? [] });
          return false;
        }
        yield sim.timeout(walked.value);
        legs.push({ from: place, to, start: at, end: sim.now() });
        place = to;
        return true;
      };
      // Stay `length` at `station`; `leaving` runs as the stay ends, before the release.
      const stay = function* (
        station: string,
        length: number,
        arrive: number,
        leaving?: () => void,
      ): Generator<IAgendaSimulation.IEvent, void, unknown> {
        const resource: IAgendaSimulation.IResource = resources.get(station)!;
        const request: IAgendaSimulation.IRequest = resource.request(ACTOR);
        run.waiting = { kind: "station", job, station, arrive };
        yield request;
        run.waiting = null;
        const begun: number = sim.now();
        yield sim.timeout(length);
        leaving?.();
        resource.release(request);
        stays.push({ station, arrive, start: begun, end: sim.now() });
        reservations.push({ station, subject: actor.subject, job, start: begun, end: sim.now() });
      };

      switch (declared.type) {
        case "patrol": {
          const [first, ...rest] = declared.route;
          if (!(yield* walk(first!))) return;
          for (let round: number = 0; round < declared.repetitions; ++round)
            for (const to of [...rest, first!]) if (!(yield* walk(to))) return;
          break;
        }
        case "visit":
        case "queue":
        case "work": {
          if (!(yield* walk(declared.station))) return;
          const length: number =
            declared.type === "work" ? declared.cycle * declared.repetitions : declared.dwell;
          yield* stay(declared.station, length, sim.now());
          break;
        }
        case "carry": {
          const { object, from, to, dwell }: IAutoMovieMotionAgenda.ICarry = declared;
          if (!(yield* walk(from))) return;
          const arrive: number = sim.now();
          run.waiting = { kind: "object", job, object };
          yield stores.get(from)!.get((item: string): boolean => item === object);
          run.waiting = null;
          const owner: IOwner = { object, subject: actor.subject, job, start: sim.now(), end: null };
          owners.push(owner);
          yield* stay(from, dwell, arrive);
          if (!(yield* walk(to))) return;
          yield* stay(to, dwell, sim.now(), (): void => {
            stores.get(to)!.put(object);
            owner.end = sim.now();
          });
          break;
        }
      }
      run.jobs[job] = {
        job,
        type: declared.type,
        status: "done",
        start,
        end: sim.now(),
        legs,
        stays,
      };
    }
  }
}

/**
 * A station's opening hours: at each closing, request every place at the
 * closing priority, hold them until the next opening and give them back;
 * after the last closing, or with no opening at all, keep them.
 */
function* keepHours(
  sim: IAgendaSimulation,
  station: IAutoMovieMotionAgenda.IStation,
  resource: IAgendaSimulation.IResource,
): Generator<IAgendaSimulation.IEvent, void, unknown> {
  const close = function* (): Generator<IAgendaSimulation.IEvent, IAgendaSimulation.IRequest[], unknown> {
    const requests: IAgendaSimulation.IRequest[] = Array.from(
      { length: station.capacity },
      (): IAgendaSimulation.IRequest => resource.request(CLOSING),
    );
    for (const request of requests) yield request;
    return requests;
  };
  for (const open of station.open) {
    if (open.end <= sim.now()) continue;
    if (open.start > sim.now()) {
      const held: IAgendaSimulation.IRequest[] = yield* close();
      if (open.start > sim.now()) yield sim.timeout(open.start - sim.now());
      for (const request of held) resource.release(request);
    }
    yield sim.timeout(open.end - sim.now());
  }
  yield* close();
}

/** Code-unit order of two ids. */
function compare(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** What a process waits on. */
type IWaiting =
  | { readonly kind: "station"; readonly job: number; readonly station: string; readonly arrive: number }
  | { readonly kind: "object"; readonly job: number; readonly object: string };

/** A mutable owner record, ended when the object is put down. */
interface IOwner {
  object: string;
  subject: string;
  job: number;
  start: number;
  end: number | null;
}

/** One actor while planning. */
interface IRun {
  index: number;
  actor: IAutoMovieMotionAgenda.IActor;
  jobs: (IAutoMovieMotionAgendaPlan.IJob | undefined)[];
  waiting: IWaiting | null;
}
