import type {
  IAutoMovieResolvedBody,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedState,
} from "@automovie/interface";

import { AutoMovieKinematicsStagingOpening } from "../../services/AutoMovieKinematicsStagingOpening";
import { sameRigStructure } from "../staging-opening/sameRigStructure";

/**
 * Let a staging go on from the state of an earlier motion.
 *
 * A body takes over the place, the values, the speeds and the loose parts of the body that had its id and
 * its rig there, when it states no start and exists from the begin on. Every other one begins as it is declared.
 * What came off it is off for good, and a loop of joints that let go stays open.
 *
 * @param carried Receives the earlier index only when its state actually supplies the start.
 * @returns The same staging when no body goes on.
 */
export function continueStaging(
  staging: IAutoMovieResolvedStaging,
  state: IAutoMovieStagedState | null,
  carried?: Map<string, number>,
): IAutoMovieResolvedStaging {
  if (state === null) return staging;
  const earlier = new Map(state.bodies.map(({ id }, index) => [id, index] as const));
  const bodies: readonly IAutoMovieResolvedBody[] = staging.bodies.map((
    body,
  ) => {
    if (body.start !== null || body.from !== 0) return body;
    const index = earlier.get(body.id);
    if (index === undefined) return body;
    const before = state.bodies[index]!;
    if (before.partial || before.sample.type !== "present" ||
      before.rig.digest !== body.rig.digest || !sameRigStructure(before.rig, body.rig)) return body;
    const pose = AutoMovieKinematicsStagingOpening.start(before);
    if (pose === null) return body;
    const start = before.sample.ties ? { ...pose, ties: before.sample.ties } : pose;
    carried?.set(body.id, index);
    const { loose, looseSpeeds, cells, rest, memory, frames, velocities, parted = [], opened = [] } = before.sample;
    // Whole and without a loose part it has nothing more to go on from.
    if ((body.rig.rig.loose ?? []).length + parted.length + opened.length === 0)
      return { ...body, start };
    return {
      ...body,
      start: {
        ...start,
        loose: {
          loose,
          looseSpeeds,
          cells,
          ...(rest === undefined ? {} : { rest }),
          ...(memory === undefined ? {} : { memory }),
          ...(parted.length === 0 ? {} : { parted, frames, velocities }),
          ...(opened.length === 0 ? {} : { opened }),
        },
      },
    };
  });
  return bodies.every((body, index) => body === staging.bodies[index])
    ? staging
    : { ...staging, bodies };
}
