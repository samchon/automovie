import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import type { StationeryDrawAffordance } from "./StationeryDrawAffordance";
import type { StationeryDrawDimension } from "./StationeryDrawDimension";
import type { IStationeryDrawPanel } from "./IStationeryDrawPanel";

/**
 * Place the near pinch and upper working face of a horizontal panel.
 *
 * @param builder The prop under construction.
 * @param dimensions Model panel dimensions in metres.
 * @param gripInset Distance in metres from the near `+Z` boundary toward
 *   centre.
 * @param rides Optional `fold` mechanism carrying the face frame.
 */
export function addPanelContactsStationeryDraw(
  builder: AutoMovieArchetypeBuilder<StationeryDrawAffordance, StationeryDrawDimension>,
  dimensions: IStationeryDrawPanel,
  gripInset: number,
  rides?: "fold",
): void {
  const { width, length, thick }: typeof dimensions = dimensions;
  builder.affordance({
    id: "grip",
    kind: "handle",
    symmetry: "none",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, thick / 2, length / 2 - gripInset),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    grip: "precision",
    aperture: thick,
    length: width,
  });
  builder.affordance({
    id: "face",
    kind: "surface",
    direction: "normal",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, thick, 0),
    ),
    extent: null,
    width,
    depth: length,
    ...(rides === undefined ? {} : { rides }),
  });
}
