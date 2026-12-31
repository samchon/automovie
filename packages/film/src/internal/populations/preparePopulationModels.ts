import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerRequest,
  IAutoMovieCompilerSelection,
  IAutoMovieModel,
  IAutoMovieModelPublication,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import { measurePopulationModel } from "./measurePopulationModel";

/**
 * Prepare the reader of the models that crowds show.
 *
 * Each publication is hashed and measured once, whatever number of ids, crowds,
 * scenes and environments of a production show it. The compiler is asked at every
 * read, so the trace of each reader has the model among its dependencies.
 *
 * @param measure Measures by publication that outlive this preparation. Without it
 *   each publication is measured here.
 */
export function preparePopulationModels(
  request: Partial<Pick<IAutoMovieCompilerRequest, "model">>,
  measure: preparePopulationModels.Measure = (input) => ({
    success: true,
    value: measurePopulationModel(input),
  }),
): (
  selection: IAutoMovieCompilerSelection<IBinding.Subject>,
  tell: (finding: IAutoMovieCompilerFinding) => void,
) => preparePopulationModels.IModel | null {
  interface IKept {
    readonly model: preparePopulationModels.IModel | null;
    readonly findings: readonly IAutoMovieCompilerFinding[];
  }
  const kept: Map<string, IKept> = new Map();
  function findingsOf(
    result: IAutoMovieResult<unknown, IAutoMovieCompilerFinding, unknown>,
  ): readonly IAutoMovieCompilerFinding[] {
    return [...(result.success ? [] : result.errors), ...(result.warnings ?? [])];
  }
  function read(publication: IAutoMovieModelPublication): IKept {
    const { key } = publication;
    const drawn = request.model!.product(publication, { type: "scene" });
    const findings: readonly IAutoMovieCompilerFinding[] = findingsOf(drawn);
    const model: IAutoMovieModel | null = drawn.value;
    if (model === null) return { model: null, findings };
    const measured: ReturnType<preparePopulationModels.Measure> = measure({ key, model });
    return {
      model: measured.value && { key, model, ...measured.value },
      findings: [...findings, ...findingsOf(measured)],
    };
  }
  return (selection, tell) => {
    if (request.model === undefined) return null;
    const compiled = request.model.compile(selection);
    for (const finding of findingsOf(compiled)) tell(finding);
    const publication: IAutoMovieModelPublication | null = compiled.value;
    if (publication === null) return null;
    let known: IKept | undefined = kept.get(publication.key);
    if (known === undefined) kept.set(publication.key, known = read(publication));
    for (const finding of known.findings) tell(finding);
    return known.model;
  };
}

export namespace preparePopulationModels {
  export type Measure = (
    input: measurePopulationModel.IInput,
  ) => IAutoMovieResult<measurePopulationModel.IMeasured, IAutoMovieCompilerFinding, null>;

  export interface IModel
    extends measurePopulationModel.IInput,
      measurePopulationModel.IMeasured {}
}
