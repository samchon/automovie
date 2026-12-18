import type {
  IAutoMovieMotionAgenda,
  IAutoMovieMotionError,
} from "@automovie/interface";

import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";

/**
 * The authoring errors of an agenda, in agenda order: duplicate ids, a
 * capacity that is not a whole number of at least one, opening hours that are
 * not ascending, disjoint and nonempty, an unknown station or object, a stay
 * that is not positive, and a repetition count that is not a whole number of
 * at least one, so no loop runs without bound.
 */
export function admitAgenda(
  agenda: IAutoMovieMotionAgenda,
): IAutoMovieMotionError[] {
  const errors: IAutoMovieMotionError[] = [];
  const refuse = (
    axis: string,
    value: unknown,
    reason: string,
    fix: string,
    performer?: string,
  ): void => {
    errors.push(
      toHumanMotionError({
        kind: "parameter",
        axis,
        value,
        reason,
        fix,
        ...(performer === undefined ? {} : { performer }),
      }),
    );
  };
  const stations: Set<string> = new Set();
  for (const [at, station] of agenda.stations.entries()) {
    const axis: string = `stations[${at}]`;
    if (stations.has(station.id))
      refuse(`${axis}.id`, station.id, "another station has this id", "give each station its own id");
    stations.add(station.id);
    if (!Number.isSafeInteger(station.capacity) || station.capacity < 1)
      refuse(`${axis}.capacity`, station.capacity, "a station serves a whole number of actors, at least one", "use a whole number of at least one");
    let end: number = -Infinity;
    for (const [slot, open] of station.open.entries()) {
      if (
        !Number.isFinite(open.start) ||
        !Number.isFinite(open.end) ||
        open.end <= open.start ||
        open.start < end
      )
        refuse(
          `${axis}.open[${slot}]`,
          open,
          "opening hours are finite, nonempty, ascending and disjoint film seconds",
          "list each opening after the last one ends",
        );
      end = Math.max(end, open.end);
    }
  }
  for (const [object, station] of Object.entries(agenda.objects))
    if (!stations.has(station))
      refuse(`objects.${object}`, station, "the object stands at no declared station", "place it at a declared station");

  const subjects: Set<string> = new Set();
  for (const [at, actor] of agenda.actors.entries()) {
    const axis: string = `actors[${at}]`;
    const performer: string = actor.subject;
    if (subjects.has(actor.subject))
      refuse(`${axis}.subject`, actor.subject, "another actor has this subject id", "give each actor its own subject", performer);
    subjects.add(actor.subject);
    if (!(Number.isFinite(actor.start) && actor.start >= 0))
      refuse(`${axis}.start`, actor.start, "the first job begins at a finite film second, no earlier than the film's start", "give a finite start of at least zero", performer);
    for (const [index, job] of actor.jobs.entries()) {
      const path: string = `${axis}.jobs[${index}]`;
      const station = (name: string, field: string): void => {
        if (!stations.has(name))
          refuse(`${path}.${field}`, name, "no station has this id", "name a declared station", performer);
      };
      const positive = (value: number, field: string): void => {
        if (!(Number.isFinite(value) && value > 0))
          refuse(`${path}.${field}`, value, "a stay lasts a finite, positive number of seconds", "give a positive duration", performer);
      };
      const rounds = (value: number): void => {
        if (!Number.isSafeInteger(value) || value < 1)
          refuse(`${path}.repetitions`, value, "a loop repeats a whole, finite number of times, at least once", "give a whole number of rounds", performer);
      };
      switch (job.type) {
        case "patrol":
          if (job.route.length < 2)
            refuse(`${path}.route`, job.route, "a loop passes at least two places", "name two or more places", performer);
          rounds(job.repetitions);
          break;
        case "visit":
        case "queue":
          station(job.station, "station");
          positive(job.dwell, "dwell");
          break;
        case "work":
          station(job.station, "station");
          positive(job.cycle, "cycle");
          rounds(job.repetitions);
          break;
        case "carry":
          station(job.from, "from");
          station(job.to, "to");
          positive(job.dwell, "dwell");
          if (!(job.object in agenda.objects))
            refuse(`${path}.object`, job.object, "the object's first place is not declared", "list it in objects", performer);
          break;
      }
    }
  }
  return errors;
}
