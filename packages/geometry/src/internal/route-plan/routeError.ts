import type {
  IAutoMovieRouteError,
  IAutoMovieRoutePlan,
} from "@automovie/interface";

import type { IRouteBreach } from "./IRouteBreach";

const PATHS = {
  start: "$input.from",
  goal: "$input.to",
  blocked: "$input.scene",
  unfinished: "$input.most",
} as const;

/**
 * State why a body finds no route.
 *
 * @param breach What it misses, or null where the count of placements ended the
 *   search.
 * @param taken The place that is taken for a start or a goal, or null where none was
 *   found.
 */
export function routeError(
  kind: IAutoMovieRouteError["kind"], place: IAutoMovieRoutePlan.IPlace, breach: IRouteBreach | null, most: number,
  taken: IAutoMovieRouteError["taken"] = null,
): IAutoMovieRouteError {
  const limit: IAutoMovieRoutePlan.ILimit | null = breach === null
    ? null
    : breach.limit;
  const measured: number | null = breach === null ? null : breach.measured;
  const bound: number = breach === null ? most : breach.bound;
  const solid: string | null = breach === null ? null : breach.solid;
  const interval = breach?.clearance;
  const uncertain = interval !== undefined && interval.upper >= interval.required;
  const [expected, reason, fix]: readonly [string, string, string] = limit === null
    ? [
        `A search of at most ${bound} placements`,
        "The search ended before it found an answer.",
        "Allow more placements or a wider spacing.",
      ]
    : limit === "room"
      ? [
          `${bound} m of room for the body and its clearance`,
          interval
            ? `Clearance at solid ${solid} is ${uncertain ? "uncertain" : "insufficient"}. ` +
              `The enclosing hulls bound the signed separation between ${interval.lower} and ${interval.upper} m. ` +
              `The required clearance is ${interval.required} m.`
            : `Solid ${solid} leaves ${measured} m.`,
          uncertain
            ? "Refine the enclosing hull or allow more room."
            : "Widen the place, move the solid or send a smaller body.",
        ]
      : limit === "slope"
        ? [
            `Ground that rises at most ${bound} m for each metre`,
            `The ground rises ${measured} m for each metre.`,
            "Flatten the ground or send a body that stands on steeper ground.",
          ]
        : limit === "step"
          ? [
              `Contacts at heights at most ${bound} m apart`,
              `The ground lies ${measured} m higher or lower.`,
              "Lay a ramp or lower steps, or send a body that takes a higher step.",
            ]
          : limit === "direction"
            ? [
                `A way at most ${bound} degrees off the one way over the ground`,
                `The body goes ${measured} degrees off it.`,
                "Open the ground to both ways, or give the body another way to its goal.",
              ]
            : [
                `Ground within ${bound} m under every contact`,
                measured === null
                  ? "No ground follows here."
                  : `The ground is missing over ${measured} m.`,
                "Lay ground there, or send a body that crosses a wider gap.",
              ];
  return {
    domain: "route",
    kind,
    severity: "error",
    path: PATHS[kind],
    value: measured,
    expected,
    reason: kind === "start" || kind === "goal"
      ? (uncertain
          ? `The stated ${kind} could not be verified. `
          : `The body cannot stand at the ${kind} that is stated. `) + `${reason} ${
          taken !== null
            ? `The way ${kind === "start" ? "begins" : "ends"} at the nearest place where it can, ${taken.distance} m away.`
            : kind === "start"
              ? "No place was found where it can."
              : "No place was found where it can, so the way ends as near to it as it comes."
        }`
      : reason,
    fix,
    location: { point: place.position },
    place,
    taken,
    limit,
    measured,
    bound,
    solid,
  };
}
