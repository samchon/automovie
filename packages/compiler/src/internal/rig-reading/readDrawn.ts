import type { IAutoMovieCompilerQueryContext, IAutoMovieStagingResult } from "@automovie/interface";

import type { IDeclarationKey } from "./IDeclarationKey";
import type { IMadeRig } from "./IMadeRig";
import { isKeyOf } from "./isKeyOf";
import { looseId } from "./looseId";
import { modelDrawn } from "./modelDrawn";
import { queryErrors } from "./queryErrors";
import { readModelSource } from "./readModelSource";

/**
 * Read how far each link of a declaration is drawn outside its solids, by the id of the
 * link.
 *
 * It reads the drawing, which the rig itself never does. So an edit of a colour measures
 * again and leaves the rig alone. Only a model has a drawing with parts of its links.
 * What is wrong with the other products is told by the rig and not again here.
 */
export function readDrawn(
  context: IAutoMovieCompilerQueryContext,
  key: IDeclarationKey,
  rig: IMadeRig | null,
): IAutoMovieStagingResult<Readonly<Record<string, number>>, Readonly<Record<string, number>>> {
  const { request } = context;
  if (rig === null || request === undefined || (!isKeyOf(key, "model") && !isKeyOf(key, "supplied-model")))
    return { success: true, value: {} };
  const { value: source } = readModelSource(context, request, key);
  if (source === null) return { success: true, value: {} };
  const scene = request.model.product(key, { type: "scene" });
  if (!scene.success) return { success: false, value: {}, errors: queryErrors([scene]) };
  // A part that moves by itself is not drawn with its link.
  const loose: ReadonlySet<string> = new Set((rig.loose ?? []).filter((part) => part.type !== "joints").map((part) => part.id));
  const drawing = scene.value.parts.filter(({ id }) => !loose.has(id) && !loose.has(looseId(id, new Set([id]))));
  return { success: true, value: modelDrawn(source, rig.links, drawing) };
}
