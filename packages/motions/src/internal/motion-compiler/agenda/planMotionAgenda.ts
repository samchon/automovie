import { AutoMovieCoreBuiltRoute } from "@automovie/core";
import type {
  IAutoMovieBuiltRoute,
  IAutoMovieError,
  IAutoMovieMotionAgenda,
  IAutoMovieMotionAgendaPlan,
  IAutoMovieMotionAgendaRoutes,
  IAutoMovieMotionError,
  IAutoMovieResult,
} from "@automovie/interface";

import { planAgenda } from "../../agenda/planAgenda";
import { toHumanMotionError } from "../../human-refusal-diagnostics/toHumanMotionError";

/**
 * The compiler service of the `agenda` command: plan an agenda's walks through
 * a built environment and its jobs at stations.
 *
 * Each walk is one `AutoMovieCoreBuiltRoute.plan` from one named place to the
 * next, with the walker's radius and height, at the agenda second it leaves,
 * and lasts the route's length divided by the walker's speed. A route the
 * planner refuses fails its job with the planner's findings. The agenda is
 * then planned by `planAgenda`.
 *
 * Refused as data, before any walk is planned: a named place with no entry in
 * `places`, an actor with no walker, and a walker whose radius or speed is not
 * finite and positive or whose height is not finite and at least zero. Once
 * the routes admit the agenda, `planAgenda` refuses its authoring errors.
 *
 * @param agenda The stations, actors and objects.
 * @param routes Where the places stand and how each actor walks.
 * @returns The plan, or the refusals.
 */
export function planMotionAgenda(
  agenda: IAutoMovieMotionAgenda,
  routes: IAutoMovieMotionAgendaRoutes,
): IAutoMovieResult<IAutoMovieMotionAgendaPlan, IAutoMovieMotionError, null> {
  const errors: IAutoMovieMotionError[] = admitRoutes(agenda, routes);
  if (errors.length !== 0) return { success: false, value: null, errors };
  return planAgenda(
    agenda,
    (
      subject: string,
      from: string,
      to: string,
      at: number,
    ): IAutoMovieResult<number, IAutoMovieError, null> => {
      const walker: IAutoMovieMotionAgendaRoutes.IWalker = routes.walkers[subject]!;
      const route: IAutoMovieBuiltRoute.IResult = AutoMovieCoreBuiltRoute.plan(
        routes.environment,
        {
          from: routes.places[from]!,
          to: routes.places[to]!,
          radius: walker.radius,
          height: walker.height,
          at,
          tolerance: routes.tolerance,
        },
      );
      return route.success
        ? { success: true, value: route.value.route.length / walker.speed }
        : { success: false, value: null, errors: route.errors };
    },
  );
}

/** The places and walkers the agenda names but `routes` does not admit, in agenda order. */
function admitRoutes(
  agenda: IAutoMovieMotionAgenda,
  routes: IAutoMovieMotionAgendaRoutes,
): IAutoMovieMotionError[] {
  const errors: IAutoMovieMotionError[] = [];
  const refuse = (axis: string, value: unknown, reason: string, fix: string, performer?: string): void => {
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
  const place = (name: string, axis: string, performer?: string): void => {
    if (!Object.hasOwn(routes.places, name))
      refuse(axis, name, `the place "${name}" stands nowhere in the environment`, `add "${name}" to the routes' places`, performer);
  };
  for (const [at, station] of agenda.stations.entries()) place(station.id, `stations[${at}].id`);
  for (const [at, actor] of agenda.actors.entries()) {
    const axis: string = `actors[${at}]`;
    const performer: string = actor.subject;
    place(actor.from, `${axis}.from`, performer);
    for (const [index, job] of actor.jobs.entries())
      if (job.type === "patrol")
        for (const [stop, name] of job.route.entries())
          place(name, `${axis}.jobs[${index}].route[${stop}]`, performer);
    if (!Object.hasOwn(routes.walkers, actor.subject)) {
      refuse(`${axis}.subject`, actor.subject, "the actor has no walker", `add "${actor.subject}" to the routes' walkers`, performer);
      continue;
    }
    const walker: IAutoMovieMotionAgendaRoutes.IWalker = routes.walkers[actor.subject]!;
    const path: string = `walkers.${actor.subject}`;
    if (!(Number.isFinite(walker.radius) && walker.radius > 0))
      refuse(`${path}.radius`, walker.radius, "a walker's radius is a finite, positive distance", "give a positive radius in metres", performer);
    if (!(Number.isFinite(walker.height) && walker.height >= 0))
      refuse(`${path}.height`, walker.height, "a walker's headroom is finite and at least zero", "give a headroom of at least zero metres", performer);
    if (!(Number.isFinite(walker.speed) && walker.speed > 0))
      refuse(`${path}.speed`, walker.speed, "a walker covers its route at a finite, positive speed", "give a positive speed in metres per second", performer);
  }
  return errors;
}
