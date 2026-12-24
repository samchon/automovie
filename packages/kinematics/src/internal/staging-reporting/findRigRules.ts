import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigRelation,
} from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { AutoMovieKinematicsRigAsking } from "../../services/AutoMovieKinematicsRigAsking";

/**
 * Read what a rig keeps between its own solids, and ask once whether every pose keeps it.
 *
 * A relation that is proven needs no look at a motion. One of a surface that lies on another
 * one says nothing of the distance of two solids and is left out.
 */
export function findRigRules(
  rig: IAutoMovieResolvedRig,
): readonly AutoMovieKinematicsClearanceMeasuring.IRule[] {
  const links: ReadonlyMap<string, number> = new Map(
    rig.links.map(({ id }, link) => [id, link]),
  );
  const solids: readonly string[] = rig.rig.links.flatMap((link) =>
    link.solids.map(({ id }) => id),
  );
  const parts = (
    names: readonly string[],
  ): AutoMovieKinematicsClearanceMeasuring.IParts => ({
    links: names.flatMap((name) => links.get(name) ?? []),
    solids: names.flatMap((name) => (links.has(name)
      ? []
      : solids.flatMap((id, number) => (id === name ? [number] : [])))),
  });
  return (rig.rig.relations ?? []).flatMap(
    (
      relation: IAutoMovieRigRelation,
    ): readonly AutoMovieKinematicsClearanceMeasuring.IRule[] => {
      if (relation.type === "covered") return [];
      const { gap, tolerance, type } = relation;
      const answer = AutoMovieKinematicsRigAsking.ask({
        rig,
        relations: [relation],
        most: POSES,
      });
      const proven: boolean = answer.success && answer.value.every((
        { outcome },
      ) => outcome.type === "met");
      const [a, b] = relation.type === "apart"
        ? [relation.a, relation.b]
        : [relation.group, relation.volume];
      return [{ type, a: parts(a), b: parts(b), gap, tolerance, proven }];
    },
  );
}

/** Greatest number of poses for one relation of a rig. */
const POSES: number = 100_000;
