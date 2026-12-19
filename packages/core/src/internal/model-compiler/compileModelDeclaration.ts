import type {
  IAutoMovieArchetypeError,
  IAutoMovieCompiledModel,
  IAutoMovieEntity,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IModelCompilation } from "./IModelCompilation";
import type { IModelContacts } from "./IModelContacts";
import type { IModelContext } from "./IModelContext";
import type { IModelForm } from "./IModelForm";
import type { IModelMatter } from "./IModelMatter";
import type { IModelPublication } from "./IModelPublication";
import type { IModelWeight } from "./IModelWeight";
import { attemptModel } from "./attemptModel";
import { checkModelLoop } from "./checkModelLoop";
import { contactModel } from "./contactModel";
import { createModelContext } from "./createModelContext";
import { describeModelEntity } from "./describeModelEntity";
import { placeModelMembers } from "./placeModelMembers";
import { describeModelMatter } from "./properties/describeModelMatter";
import { fragmentModel } from "./properties/fragmentModel";
import { stretchModelLines } from "./properties/stretchModelLines";
import { weighModel } from "./properties/weighModel";
import { publishModelParts } from "./publishModelParts";
import { ModelFormCache } from "./ModelFormCache";

/**
 * Compile a declaration: admit its ids, build and place its parts, then compute
 * what reads the placed parts.
 *
 * Placement is the stage every other service reads, so findings up to it are
 * returned alone and those after it together.
 *
 * @param forms The forms already computed, shared with nested models. A caller
 *   that compiles again after an edit passes the map it holds; otherwise the
 *   compilation starts its own.
 */
export function compileModelDeclaration(
  declaration: IAutoMovieModelDeclaration,
  forms: Map<string, IModelForm> = new ModelFormCache(),
): IAutoMovieResult<IModelCompilation, IAutoMovieArchetypeError, null> {
  const context: IModelContext = createModelContext(declaration, forms);
  const { errors } = context;
  if (errors.length !== 0) return { success: false, value: null, errors };
  const closing: readonly IAutoMovieModelConnection[] =
    placeModelMembers(context);
  if (errors.length !== 0) return { success: false, value: null, errors };

  for (const connection of closing)
    attemptModel(
      context,
      "parameter",
      connection.child.part,
      connection,
      (): void => checkModelLoop(context, connection),
    );
  const published: IModelPublication = publishModelParts(context);
  const contacts: IModelContacts = contactModel(
    context,
    new Set(published.parts.map(({ id }): string => id)),
  );
  const spans: IAutoMovieCompiledModel.ILine[] = stretchModelLines(
    context,
    contacts,
  );
  const fractures: IAutoMovieCompiledModel.IFragment[] = fragmentModel(context);
  const matter: IModelMatter = describeModelMatter(context);
  const weight: IModelWeight | null = weighModel(context);
  const entity: IAutoMovieEntity | null =
    errors.length === 0
      ? describeModelEntity(context, contacts, published.parts, weight)
      : null;
  if (errors.length !== 0) return { success: false, value: null, errors };

  const { dimensions, physics } = declaration;
  return {
    success: true,
    value: {
      context,
      contacts,
      bodies: weight?.bodies ?? [],
      model: {
        archetype: dimensions.family,
        id: declaration.id ?? dimensions.family,
        name: declaration.name,
        ...published,
        affordances: contacts.affordances,
        entity,
        properties: weight?.properties ?? null,
        masses: weight?.masses ?? {},
        ...matter,
        fractures,
        spans,
        dimensions: {
          // A computed total is a result, so it is recorded like a dimension,
          // unless the model names something else its mass, such as one rung's.
          ...(physics === null ||
          (physics.mass !== undefined && physics.pieces === undefined)
            ? {}
            : { mass: weight!.own }),
          ...dimensions.values,
          ...declaration.derived,
        },
        provenance: {
          bands: dimensions.bands,
          models: dimensions.choices as Readonly<Record<string, string>>,
          figures: dimensions.figures,
          units: dimensions.units,
        },
      },
    },
  };
}
