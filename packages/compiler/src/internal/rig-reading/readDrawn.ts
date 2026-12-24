import type { IAutoMovieCompilerQueryContext, IAutoMovieStagingResult } from "@automovie/interface";

import type { IDeclarationKey } from "./IDeclarationKey";
import type { IMadeRig } from "./IMadeRig";
import { isKeyOf } from "./isKeyOf";
import { looseId } from "./looseId";
import { modelDrawn } from "./modelDrawn";
import { readModelSource } from "./readModelSource";
import { relativeFinding } from "./relativeFinding";

/**
 * Read how far each link of a declaration is drawn outside its solids, by the id of the
 * link.
 *
 * It reads the drawing, which the rig itself never does. So an edit of a colour measures
 * again and leaves the rig alone. Only a model has a drawing with parts of its links.
 */
export function readDrawn(
  context: IAutoMovieCompilerQueryContext,
  key: IDeclarationKey,
  rig: IAutoMovieStagingResult<IMadeRig>,
): IAutoMovieStagingResult<Readonly<Record<string, number>>> {
  if (!rig.success) return rig;
  const { request } = context;
  if (request === undefined || (!isKeyOf(key, "model") && !isKeyOf(key, "supplied-model")))
    return { success: true, value: {} };
  const source = readModelSource(context, request, key);
  if (!source.success) return source;
  const scene = request.model.product(key, { type: "scene" });
  if (!scene.success) return { success: false, value: null, errors: scene.errors.map(relativeFinding) };
  // A part that moves by itself is not drawn with its link.
  const loose: ReadonlySet<string> = new Set((rig.value.loose ?? []).filter((part) => part.type !== "joints").map((part) => part.id));
  const drawing = scene.value.parts.filter(({ id }) => !loose.has(id) && !loose.has(looseId(id, new Set([id]))));
  return { success: true, value: modelDrawn(source.value, rig.value.links, drawing) };
}
