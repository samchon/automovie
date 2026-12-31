import type {
  IAutoMovieError,
  IAutoMoviePartPlay,
  IAutoMovieStagedMotion,
} from "@automovie/interface";
import type { AutoMovieKinematicsOpeningClearance } from "@automovie/kinematics";

import { finding } from "../../diagnostics/finding";
import type { IPlayedOpening } from "./IPlayedOpening";
import type { IPlayedOpenings } from "./IPlayedOpenings";
import { tellOpenings } from "./tellOpenings";

/** Resolve and admit only the requested opening before asking Kinematics for its clearance. */
export function measurePartClearancePieces({
  motion, openings, numbers, input, measure, until,
}: {
  readonly until: "whole" | "each";
  readonly motion: IAutoMovieStagedMotion;
  readonly openings: ReadonlyMap<string, IPlayedOpening> | IPlayedOpenings;
  readonly numbers: ReadonlyMap<string, number>;
  readonly input: IAutoMoviePartPlay.IClearanceInput;
  readonly measure: ReturnType<typeof AutoMovieKinematicsOpeningClearance.prepare>;
}): AutoMovieKinematicsOpeningClearance.IResult {
  const { path, bodies, from, to, gap } = input;
  const opening: IPlayedOpening | undefined = openings.get(JSON.stringify(path));
  const errors = admit();
  if (!opening || errors.length)
    return { admitted: false, minimumLowerBound: Infinity, blocked: [], undecided: [], errors };
  return measure({
    until, motion, numbers, input, opening,
    ...("paths" in openings && openings.bounds ? { bounds: (solid) => openings.bounds?.(solid) } : {}),
    report: ({ kind, value, expected, reason, fix }) =>
      finding(kind, ["bodies"], [], value, expected, reason, fix),
  });

  function admit(): readonly IAutoMovieError[] {
    const told: IAutoMovieError[] = [];
    if (opening === undefined)
      told.push(
        tellOpenings(
          path,
          "paths" in openings ? openings.paths : [...openings.values()].map((one) => one.path),
        ),
      );
    else if (opening.rests.length === 0 && (opening.body === null || isBare(opening.body)))
      told.push(
        finding("missing", ["path"], [], path.join("/"), "An opening with solids", `Neither the wall nor the model of "${path.join("/")}" has a solid that could touch anything.`, "Give the wall a thickness or the model a solid shape."),
      );
    if (bodies.length === 0)
      told.push(
        finding("missing", ["bodies"], [], null, "At least one body", "No body is asked about.", "Name the traveler and what it carries."),
      );
    for (const [i, id] of bodies.entries()) {
      const number: number | undefined = numbers.get(id);
      if (number === undefined)
        told.push(
          finding("reference", ["bodies", i], [], id, "A body of this playback", `The playback has no body "${id}".`, "Name a body of the scene."),
        );
      else if (id === opening?.body)
        told.push(
          finding("conflict", ["bodies", i], [], id, "A body beside the opening", `The body "${id}" is the opening itself.`, "Name only what goes through it."),
        );
      else if (isBare(id))
        told.push(
          finding("missing", ["bodies", i], [], id, "A body with solids", `The body "${id}" has no solid that could touch anything.`, "Give its part model a solid shape."),
        );
    }
    if (from < 0 || from >= motion.interval.end)
      told.push(
        finding("range", ["from"], [], from, `A second from 0 to before ${motion.interval.end}`, `The playback has no second ${from}.`, "Begin within the playback."),
      );
    if (to <= from || to > motion.interval.end)
      told.push(
        finding("range", ["to"], [], to, `A second after ${from} and at most ${motion.interval.end}`, `The time ends at ${to} s.`, "End after the begin and within the playback."),
      );
    if (gap < 0)
      told.push(
        finding("range", ["gap"], [], gap, "A distance of at least 0 m", `The gap is ${gap} m.`, "State the distance that has to stay free."),
      );
    return told;
  }

  function isBare(id: string): boolean {
    return motion.bodies[numbers.get(id)!]!.rig.rig.links.every(
      (link) => link.solids.length === 0,
    );
  }
}
