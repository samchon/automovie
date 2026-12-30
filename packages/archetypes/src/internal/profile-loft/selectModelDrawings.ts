import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { chooseGroupDrawings } from "./chooseGroupDrawings";

export function selectModelDrawings<Id extends string, Dimension extends string>(
  model: IAutoMovieModelDeclaration<Id, Dimension>,
  options: AutoMovieArchetypeDetail.ISelection<Dimension>,
): IAutoMovieModelDeclaration<Id, Dimension> {
  const chosen = options.detail === "high" ? options.drawings : [];
  if (model.groups) {
    const { drawings: _previous, groups: templates, ...physical } = model;
    const bodyTargets = new Set(chosen.flatMap(({ part, form }) =>
      form.type === "group" && typeof part === "string" ? [part] : []));
    const sweepTargets = new Set(chosen.flatMap(({ part, form }) =>
      form.type === "sweep" && typeof part === "string" ? [part] : []));
    const scoped = new Set<(typeof chosen)[number]>();
    const groups = chooseGroupDrawings(templates, ({ parts }) => chosen.filter((drawing) => {
      const id = typeof drawing.part === "string" ? drawing.part : drawing.part.path[0];
      if (!parts?.some((part) => part.id === id)) return false;
      scoped.add(drawing);
      return true;
    }), bodyTargets, sweepTargets);
    const drawings = chosen.filter((drawing) => !scoped.has(drawing));
    return {
      ...physical,
      ...(groups.length || !templates.length ? { groups } : {}),
      ...(drawings.length ? { drawings } : {}),
    };
  }
  if (chosen.length) return { ...model, drawings: chosen };
  if (model.drawings === undefined) return model;
  const { drawings: _drawings, ...original } = model;
  return original;
}
