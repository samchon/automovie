import type { IAutoMovieModelOutput } from "@automovie/interface";

import { skinScaleTarget } from "../skin-keys/skinScaleTarget";
import type { INumberedRig } from "./INumberedRig";
import type { ITargetShare } from "./ITargetShare";

/**
 * List what the channels of a rig add to each morph target of one mesh.
 *
 * A channel moves the targets that the model states for it. One without any output moves the
 * target of its own name. The names are equal, or else they differ in the case of their letters
 * alone.
 *
 * @param names The targets of the mesh.
 * @param outputs What the model states of its channels.
 */
export function listTargetShares(
  names: readonly string[],
  { coordinates }: Pick<INumberedRig, "coordinates">,
  outputs: readonly Pick<IAutoMovieModelOutput, "channel" | "factor" | "to">[] = [],
): readonly (readonly ITargetShare[])[] {
  const all: ReadonlySet<string> = new Set(names);
  const channels = coordinates.flatMap(({ of, motion }, number) =>
    motion === "channel" ? [{ id: of, number }] : [],
  );
  const numbers: ReadonlyMap<string, number> = new Map(
    channels.map(({ id, number }) => [id, number]),
  );
  const stated: ReadonlySet<string> = new Set(
    outputs.map(({ channel }) => channel),
  );
  const free = channels.filter(({ id }) => !stated.has(id));
  return names.map((name): readonly ITargetShare[] => [
    ...outputs.flatMap(({ channel, factor, to }): readonly ITargetShare[] => {
      const number: number | undefined = numbers.get(channel);
      return number !== undefined && targetOf(to) === name ? [{ channel: number, factor }] : [];
    }),
    ...free
      .filter(({ id }) => id === name || (!all.has(id) && id.toLowerCase() === name.toLowerCase()))
      .map(({ number }): ITargetShare => ({ channel: number, factor: 1 })),
  ]);
}

/** The morph target that an output moves, or `null` when it moves something else. */
function targetOf(to: IAutoMovieModelOutput["to"]): string | null {
  if (to.type === "morph") return to.target;
  return to.type === "scale" ? skinScaleTarget(to) : null;
}
