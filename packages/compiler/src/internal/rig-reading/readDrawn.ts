import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IDeclarationKey } from "./IDeclarationKey";
import type { IMadeRig } from "./IMadeRig";
import { isKeyOf } from "./isKeyOf";
import { looseId } from "./looseId";
import { modelDrawn } from "./modelDrawn";
import { queryFindings } from "./queryFindings";
import { rigAnswer } from "./rigAnswer";

/**
 * Read how far each link of a declaration is drawn outside its solids, by the id of the
 * link.
 *
 * It reads the drawing, which the rig itself never does. So an edit of a colour measures
 * again and leaves the rig alone. Of the other products it reads only those that say which
 * link carries a part, so an edit of a friction measures nothing again. Only a model has a
 * drawing with parts of its links.
 * What is wrong with the other products is told by the rig and not again here.
 */
export function readDrawn(
  context: IAutoMovieCompilerQueryContext,
  key: IDeclarationKey,
  rig: IMadeRig | null,
): IAutoMovieStagingResult<Readonly<Record<string, number>>, Readonly<Record<string, number>>> {
  const { request } = context;
  if (
    rig === null ||
    request === undefined ||
    (!isKeyOf(key, "model") &&
    !isKeyOf(key, "supplied-model"))
  )
    return { success: true, value: {} };
  const { model } = request;
  const { value: joints } = model.product(key, { type: "joints" });
  if (joints === null) return { success: true, value: {} };
  const source = {
    joints,
    entity: model.product(key, { type: "entity" }).value,
    fixedParts: model.product(key, { type: "fixedParts" }).value ?? [],
    lines: model.product(key, { type: "lines" }).value ?? [],
  };
  const scene = model.product(key, { type: "scene" });
  // What is told of a picture beside its errors changes no measure, and the model tells it itself.
  const { errors } = queryFindings([scene]);
  if (scene.value === null) return rigAnswer({}, errors, []);
  // A part that moves by itself is not drawn with its link.
  const loose: ReadonlySet<string> = new Set(
    (rig.loose ?? []).flatMap((part): readonly string[] =>
      part.type === "joints"
        ? []
        : [part.id, ...(part.parts ?? []), ...(part.carries ?? []).map((one) => one.part)]),
  );
  const drawing = scene.value.parts.filter(
    ({ id }) => !loose.has(id) && !loose.has(looseId(id, new Set([id]))),
  );
  return rigAnswer(
    modelDrawn(source, rig.links, drawing, scene.value.rig ?? null),
    errors,
    [],
  );
}
