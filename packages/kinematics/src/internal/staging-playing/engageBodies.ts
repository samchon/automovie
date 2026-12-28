import { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";

/**
 * A staging whose rigs bind as their ties do while these keep some states, without the closed loops of
 * joints that have let go.
 *
 * In one leg no state changes, so what solves and checks a pose finds plain couplings alone.
 *
 * @param opened Numbers of the couplings that let go before the leg, by the id of their body.
 * @returns The same staging without ties that can change and with all loops closed.
 */
export function engageBodies(
  staging: IAutoMovieResolvedStaging,
  ties: Pick<AutoMovieKinematicsStepPlaying.ILegTies, "states"> | null,
  opened: ReadonlyMap<string, readonly number[]> = new Map(),
): IAutoMovieResolvedStaging {
  if (ties === null && opened.size === 0) return staging;
  return {
    ...staging,
    bodies: staging.bodies.map((body) => {
      const states = ties?.states.get(body.id);
      const loops: readonly number[] | undefined = opened.get(body.id);
      if (states === undefined && loops === undefined) return body;
      const rig: IAutoMovieResolvedRig = states === undefined
        ? body.rig
        : AutoMovieGeometryRigRoomOperations.engageTies(body.rig, states);
      return { ...body, rig: loops === undefined ? rig : openLoops(rig, loops) };
    }),
  };
}

/** A rig in which some closed loops bind nothing. Each keeps its place in the list. */
function openLoops(
  rig: IAutoMovieResolvedRig,
  opened: readonly number[],
): IAutoMovieResolvedRig {
  return {
    ...rig,
    // Another binding is another rig for whoever keeps its answers by the digest.
    digest: `${rig.digest}/open:${opened.join(",")}`,
    couplings: rig.couplings.map((coupling, index) =>
      coupling.type === "loop" && opened.includes(index) ? FREE : coupling),
  };
}

/** A sum over nothing, which binds nothing. */
const FREE: IAutoMovieResolvedRig.ISum = {
  type: "sum",
  coordinates: new Int32Array(0),
  factors: new Float64Array(0),
  least: -Infinity,
  most: Infinity,
};
