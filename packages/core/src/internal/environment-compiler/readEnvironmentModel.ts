import type {
  IAutoMovieArchetypeError,
  IAutoMovieEnvironmentModelSource,
  IAutoMovieModel,
  IAutoMovieModelDeclaration,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IModelCompilation } from "../model-compiler/IModelCompilation";
import type { IModelForm } from "../model-compiler/IModelForm";
import { compileModelDeclaration } from "../model-compiler/compileModelDeclaration";
import { publishCompiledModel } from "../model-compiler/publishCompiledModel";
import { modelRestParts } from "../model-rest-geometry/modelRestParts";
import { modelRestPartsExtent } from "../model-rest-geometry/modelRestPartsExtent";
import type { IEnvironmentModelUse } from "./IEnvironmentModelUse";
import type { IEnvironmentModeled } from "./IEnvironmentModeled";
import type { IEnvironmentTable } from "./IEnvironmentTable";
import { hashEnvironmentValue } from "./hashEnvironmentValue";
import { internEnvironmentValue } from "./internEnvironmentValue";

/**
 * Compile or read one model source, once for equal sources.
 *
 * @param models Every source read so far; takes this one.
 * @param used Takes the source, as one this content reads.
 * @param forms Shapes already formed, shared by every model of the place.
 * @param source Where the model comes from.
 */
export function readEnvironmentModel(
  models: IEnvironmentTable<IEnvironmentModeled>,
  used: IEnvironmentModelUse[],
  forms: Map<string, IModelForm>,
  source: IAutoMovieEnvironmentModelSource,
): IEnvironmentModeled {
  // The entry gives the id, so declarations that differ in it alone are equal.
  const key: IAutoMovieEnvironmentModelSource =
    source.type === "compiled"
      ? source
      : { ...source, declaration: { ...source.declaration, id: SHARED } };
  const hash: number = hashEnvironmentValue(key);
  const modeled: IEnvironmentModeled = internEnvironmentValue(
    models,
    key,
    hash,
    (): IEnvironmentModeled =>
      source.type === "compiled"
        ? measure(source.model)
        : compile(source.declaration, forms),
  );
  used.push({ source: key, hash, modeled });
  return modeled;
}

function compile(
  declaration: IAutoMovieModelDeclaration,
  forms: Map<string, IModelForm>,
): IEnvironmentModeled {
  const compiled: IAutoMovieResult<
    IModelCompilation,
    IAutoMovieArchetypeError,
    null
  > = compileModelDeclaration(declaration, forms);
  return compiled.success
    ? measure(publishCompiledModel(compiled.value.model))
    : { model: null, errors: compiled.errors };
}

function measure(model: IAutoMovieModel): IEnvironmentModeled {
  return {
    model: { model, bounds: modelRestPartsExtent(modelRestParts(model)) },
    errors: [],
  };
}

/** Stands for any declaration's id, which no id a declaration admits equals. */
const SHARED: string = "";
