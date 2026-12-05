import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { addPanelContactsStationeryDraw } from "./addPanelContactsStationeryDraw";
import { prepareStationeryDraw } from "./prepareStationeryDraw";

import { AutoMovieArchetypeClipboard } from "../../props/AutoMovieArchetypeClipboard";

/** Build a level A4 clipboard with its near edge at model `+Z`. */
export function createClipboardArchetype(
  params: AutoMovieArchetypeClipboard.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeClipboard.Affordance,
  AutoMovieArchetypeClipboard.Dimension
> {
  const {
    builder,
    d,
  }: ReturnType<
    typeof prepareStationeryDraw<AutoMovieArchetypeClipboard.Affordance>
  > = prepareStationeryDraw<AutoMovieArchetypeClipboard.Affordance>(
    "clipboard",
    params,
    seed,
  );
  const width: number = d.width!;
  const length: number = d.length!;
  const thick: number = d.thickness!;

  builder.box(
    "board",
    AutoMovieEngineVector3.create(width, thick, length),
    AutoMovieEngineVector3.create(0, thick / 2, 0),
    { color: "#8a6a4a" },
  );
  addPanelContactsStationeryDraw(builder, { width, length, thick }, 0);
  return builder.build(d.mass!);
}
