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
import { keyModelShape } from "../model-compiler/keyModelShape";
import { publishCompiledModel } from "../model-compiler/publishCompiledModel";
import { modelRestParts } from "../model-rest-geometry/modelRestParts";
import { modelRestPartsExtent } from "../model-rest-geometry/modelRestPartsExtent";
import type { IEnvironmentMemory } from "./IEnvironmentMemory";
import type { IEnvironmentModeled } from "./IEnvironmentModeled";

/**
 * Compile or read one model source, once for equal sources.
 *
 * @param memory Holds the supplied models that were read before.
 * @param models Every declared model compiled so far; takes this one.
 * @param used Takes the declared model under its text, as one this content uses.
 * @param forms Shapes already formed, shared by every model of the place.
 * @param source Where the model comes from.
 */
export function readEnvironmentModel(
  memory: IEnvironmentMemory,
  models: Map<string, IEnvironmentModeled>,
  used: Map<string, IEnvironmentModeled>,
  forms: Map<string, IModelForm>,
  source: IAutoMovieEnvironmentModelSource,
): IEnvironmentModeled {
  if (source.type === "compiled") {
    const prior: IEnvironmentModeled | undefined = memory.supplied.get(
      source.model,
    );
    if (prior !== undefined) return prior;
    const read: IEnvironmentModeled = measure(source.model);
    memory.supplied.set(source.model, read);
    return read;
  }
  // The entry gives the id, so declarations that differ in it alone are equal.
  const declaration: IAutoMovieModelDeclaration = {
    ...source.declaration,
    id: SHARED,
  };
  const key: string = keyModelShape(declaration);
  const modeled: IEnvironmentModeled =
    models.get(key) ?? compile(source.declaration, forms);
  models.set(key, modeled);
  used.set(key, modeled);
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
