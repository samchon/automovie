import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerSelection,
  IAutoMovieScene,
} from "@automovie/interface";

import type { IBinding } from "./IBinding";
import { eachOwner } from "./eachOwner";
import { findScope } from "./findScope";

/**
 * Read the crowds of a scene and find the declaration behind each of their model ids.
 *
 * An id without a declaration is told here once and stays out of the table, so a
 * later step leaves only the members that need it out of the picture.
 */
export function projectPopulations(
  context: IAutoMovieCompilerQueryContext,
  scene: IAutoMovieCompilerSelection<"scene">,
  stage: IAutoMovieCompilerQueryContext.IMember<IAutoMovieScene>,
): projectPopulations.IResult {
  const errors: projectPopulations.IError[] = [];
  function tell(
    segments: readonly (string | number)[],
    value: string,
    expected: string,
    reason: string,
    fix: string,
  ): void {
    errors.push({
      domain: "compiler",
      producer: "film.bind",
      kind: "edit",
      severity: "error",
      segments: ["scene", "populations", ...segments],
      path: "",
      value,
      sources: [],
      iterations: [],
      expected,
      reason,
      fix,
    });
  }
  const populations: IBinding.IPopulation[] = (stage.field("populations")?.value ?? []).map(
    (declared, index): IBinding.IPopulation => {
      const { design } = declared;
      const models: Map<string, IAutoMovieCompilerSelection<IBinding.Subject>> = new Map();
      const named: Set<string> = new Set();
      declared.models.forEach(({ id, source }, at): void => {
        if (named.has(id)) return;
        named.add(id);
        const { target } = source;
        const found: IAutoMovieCompilerSelection<IBinding.Subject> =
          findScope(context, target, source, eachOwner(scene));
        if (context.member(target, found.id, found.scope)) models.set(id, found);
        else
          tell(
            [index, "models", at, "source"],
            source.id,
            `One declared ${target}`,
            `Population "${design.id}" names a ${target} that is absent in this scope. The members that need it are not drawn.`,
            "Choose a declared id in the selected scope or supply the missing declaration.",
          );
      });
      const shown: ReadonlySet<string> = new Set([
        design.model,
        ...(design.lod ?? []).map(({ model }) => model),
        ...(design.prototypes ?? []).flatMap(({ model, lod = [] }) => [
          model,
          ...lod.map((tier) => tier.model),
        ]),
      ]);
      for (const id of shown)
        if (!named.has(id))
          tell(
            [index, "models"],
            id,
            "One row for each model id of the design",
            `Population "${design.id}" shows the model "${id}" and binds no declaration to it. The members that need it are not drawn.`,
            "Add a row with this id and the declaration that it stands for.",
          );
      return { declared, models };
    },
  );
  return { populations, errors };
}

export namespace projectPopulations {
  export type IError = IAutoMovieCompilerRegistry.IRelative<"edit">;

  export interface IResult {
    readonly populations: readonly IBinding.IPopulation[];
    readonly errors: readonly IError[];
  }
}
