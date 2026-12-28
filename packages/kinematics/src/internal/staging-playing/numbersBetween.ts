import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import { AutoMovieKinematicsStagingNaming } from "../../services/AutoMovieKinematicsStagingNaming";
import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";

/** Find the bodies of one reading in another one by their ids, and its statements by their addresses. */
export function numbersBetween(
  from: Reading,
  to: Reading,
): AutoMovieKinematicsStepPlaying.IReadingNumbers {
  if (from.bodies === to.bodies && from.statements === to.statements)
    return { bodies: Int32Array.from(from.bodies.keys()), statements: Int32Array.from(from.statements.keys()) };
  const bodies: ReadonlyMap<string, number> = new Map(
    to.bodies.map(({ id }, body) => [id, body]),
  );
  const statements: ReadonlyMap<string, number> = new Map(
    to.statements.map(({ address }, statement) => [
      AutoMovieKinematicsStagingNaming.nameAddress(address),
      statement,
    ]),
  );
  return {
    bodies: Int32Array.from(from.bodies, ({ id }) => bodies.get(id) ?? -1),
    statements: Int32Array.from(
      from.statements,
      ({ address }) => statements.get(AutoMovieKinematicsStagingNaming.nameAddress(address)) ?? -1,
    ),
  };
}

type Reading = Pick<IAutoMovieResolvedStaging, "bodies" | "statements">;
