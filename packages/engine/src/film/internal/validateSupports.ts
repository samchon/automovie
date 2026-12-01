import {
  IAutoMovieBuiltEnvironment,
  IAutoMoviePropRelation,
} from "@automovie/interface";
import type {
  IAutoMoviePropSupportFace,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";
import { AutoMovieEngineProp } from "../AutoMovieEngineProp";
import type { IStagedProp } from "./IStagedProp";
import { PLACEMENT_EPSILON } from "./PLACEMENT_EPSILON";

/*
 * Judge every `on-support` relation whose face the record can state.
 *
 * Support needs no logical space: a lamp that only says which table top it
 * stands on has named a face, and that face is measurable whether or not the
 * lamp also says which room it is in. Each relation is judged on its own, so a
 * plank across two tables answers for both of them. A relation whose host is
 * not itself soundly staged, one citing a face the record cannot state, and a
 * prop citing itself, which the registry gate already refuses by name, are
 * passed over rather than measured twice or guessed at.
 */
export function validateSupports(
  staged: readonly IStagedProp[],
  environments: ReadonlyMap<string, IAutoMovieBuiltEnvironment>,
  out: IAutoMovieViolationAppendSink,
): void {
  const hosts: Map<string, IStagedProp> = new Map(
    staged.map((entry: IStagedProp): [string, IStagedProp] => [
      entry.prop.node,
      entry,
    ]),
  );
  for (const entry of staged)
    (entry.prop.placement?.relations ?? []).forEach(
      (relation: IAutoMoviePropRelation, index: number): void => {
        const target: IAutoMoviePropRelation["target"] = relation.target;
        if (relation.kind !== "on-support") return;
        if (target.kind !== "surface" && target.kind !== "prop-affordance")
          return;
        if (
          target.kind === "prop-affordance" &&
          target.prop === entry.prop.node
        )
          return;
        const host: IStagedProp | undefined =
          target.kind === "prop-affordance"
            ? hosts.get(target.prop)
            : undefined;
        const environment: IAutoMovieBuiltEnvironment | undefined =
          target.kind === "surface"
            ? environments.get(target.environment)
            : undefined;
        const face: IAutoMoviePropSupportFace | null = AutoMovieEngineProp.propSupportFace({
          target,
          environments: environment === undefined ? [] : [environment],
          props: host === undefined ? [] : [host.prop],
          set: host === undefined ? [] : [host.piece],
        });
        if (face === null) return;
        const gap: number | null = AutoMovieEngineProp.propSupportGap({
          face,
          bounds: entry.occupancy,
        });
        const path: string =
          `$input.props[${entry.index}].placement.relations[${index}].target.` +
          (target.kind === "surface" ? "surface" : "affordance");
        const label: string =
          target.kind === "surface"
            ? `support surface "${target.surface}"`
            : `prop "${target.prop}" affordance "${target.affordance}"`;
        if (gap === null)
          out.push(
            "range",
            path,
            `staged occupancy does not stand over ${label}`,
            target.kind === "surface" ? target.surface : target.affordance,
          );
        else if (gap < -PLACEMENT_EPSILON)
          out.push("range", path, `staged occupancy sinks into ${label}`, gap);
        else if (gap > PLACEMENT_EPSILON)
          out.push(
            "range",
            path,
            `staged occupancy floats above ${label}`,
            gap,
          );
      },
    );
}
