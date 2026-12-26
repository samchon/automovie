import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { AutoMovieKinematicsHolderReading } from "../../services/AutoMovieKinematicsHolderReading";
import { numberUnknowns } from "../staging-reading/numberUnknowns";
import type { IPreparedCheck } from "./IPreparedCheck";
import { growOpenSet } from "./growOpenSet";
import { placedUnknowns } from "./placedUnknowns";

/**
 * Number the unknowns of a staging and tell what connects and what decides them at its seconds, whatever moves.
 *
 * @param holdersOf Who holds each body, from whoever has read it already.
 */
export function prepareGraph(
  props: Pick<AutoMovieKinematicsBaseChecking.IProps, "staging" | "schedule" | "reads">,
  holdersOf: IPreparedCheck["holders"] = () => AutoMovieKinematicsHolderReading.read(props),
): IPreparedCheck.IGraph {
  const roots: Int32Array = numberUnknowns(props.staging);
  const placed: IPreparedCheck.IGraph["placed"] = placedUnknowns(props, roots, holdersOf());
  const holders: Map<number, IPreparedCheck.IHolder[]> = new Map();
  for (const { unknown, interval, holder } of placed.value ?? []) {
    if (holder === undefined) continue;
    const own: IPreparedCheck.IHolder[] | undefined = holders.get(unknown);
    if (own === undefined) holders.set(unknown, [{ relation: holder, interval }]);
    else own.push({ relation: holder, interval });
  }
  return { roots, index: growOpenSet.prepare(props, roots), placed, holders };
}
