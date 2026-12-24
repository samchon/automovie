import type { IStationeryDrawKindModels } from "./IStationeryDrawKindModels";
import type { StationeryDrawFigures } from "./StationeryDrawFigures";
import type { StationeryDrawKind } from "./StationeryDrawKind";

/**
 * Two Esselte clipboards of one size and their masses.
 *
 * @reference Esselte 56055 data sheet,
 *   https://docs.rs-online.com/6055/A700000015150044.pdf: 232 x 3 x 349 mm and
 *   168 g.
 * @reference Esselte 604037 data sheet,
 *   https://docs.rs-online.com/86b9/A700000015142764.pdf: 232 x 3 x 349 mm and
 *   190 g.
 */
export const STATIONERY_DRAW_MODELS: Readonly<{
  [K in StationeryDrawKind]?: Readonly<Record<IStationeryDrawKindModels[K], StationeryDrawFigures>>;
}> = {
  clipboard: {
    "56055": { width: 0.232, length: 0.349, thickness: 0.003, mass: 0.168 },
    "604037": { width: 0.232, length: 0.349, thickness: 0.003, mass: 0.19 },
  },
};
