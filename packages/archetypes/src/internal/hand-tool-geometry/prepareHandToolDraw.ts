import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import type { HandToolDrawAffordance } from "./HandToolDrawAffordance";
import type { HandToolDrawBands } from "./HandToolDrawBands";
import type { HandToolDrawKind } from "./HandToolDrawKind";
import type { IHandToolDrawModel } from "./IHandToolDrawModel";
import type { IHandToolDrawParams } from "./IHandToolDrawParams";
import type { IHandToolDrawPrepareResult } from "./IHandToolDrawPrepareResult";
import type { HandToolDrawDimension } from "./HandToolDrawDimension";
import { HAND_TOOL_DRAW_UNITS } from "./HAND_TOOL_DRAW_UNITS";
import { HAND_TOOL_DRAW_BANDS } from "./HAND_TOOL_DRAW_BANDS";
import type { HandToolDrawModel } from "./HandToolDrawModel";
import { HAND_TOOL_DRAW_MODELS } from "./HAND_TOOL_DRAW_MODELS";

/**
 * Admit the selected tool's settings and prepare its geometry.
 *
 * @param kind Saved selector for the applicable bands and model tables.
 * @param params Optional ID, compatible fixed values and table-knife model.
 * @param seed Numeric seed for omitted measurements and model choice.
 * @returns The admitted dimensions and a builder from the same draw.
 * @throws {AutoMovieArchetypeRefusal} If a model or fixed setting is
 *   inadmissible.
 */
export function prepareHandToolDraw<
  Kind extends HandToolDrawKind,
  Id extends HandToolDrawAffordance,
>(
  kind: Kind,
  params: Omit<IHandToolDrawParams, "kind">,
  seed?: number,
): IHandToolDrawPrepareResult<Kind, Id> {
  const draw: AutoMovieArchetypeDrawSession<HandToolDrawDimension> =
    new AutoMovieArchetypeDrawSession<HandToolDrawDimension>("tool", HAND_TOOL_DRAW_UNITS, seed, params);
  const drawn: AutoMovieArchetypeDrawSession.Dimensions<HandToolDrawBands[Kind]> = draw.dimensions(
    HAND_TOOL_DRAW_BANDS[kind],
    HAND_TOOL_DRAW_BANDS,
  );
  // A table knife is one of the two read knives whole.
  const model: IHandToolDrawModel = draw.model<HandToolDrawModel>(
    "model",
    params.model,
    HAND_TOOL_DRAW_MODELS[kind],
  );
  const d: IHandToolDrawPrepareResult<Kind, Id>["d"] = {
    ...drawn,
    ...model.figures,
  };
  const builder: AutoMovieArchetypeBuilder<Id, HandToolDrawDimension> =
    new AutoMovieArchetypeBuilder({
      material: "composite",
      acoustic: "metal",
      id: params.id,
      name: kind,
      draw,
    });
  return { builder, d };
}
