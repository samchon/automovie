import type {
  IAutoMoviePlantingDetail,
  IAutoMoviePlantingGrownOrgan,
  IAutoMoviePlantingOrganPlace,
} from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { AutoMovieGeometryRandom } from "../../random/AutoMovieGeometryRandom";
import { SALT_ORGAN_RANK } from "../planting-salts/SALT_ORGAN_RANK";
import type { IKeptPlantingOrgan } from "./IKeptPlantingOrgan";
import { plantingOrganMesh } from "./plantingOrganMesh";

const deriveSeed = AutoMovieGeometryRandom.deriveSeed;
const seededValue = AutoMovieGeometryMath.seededValue;

/**
 * Keep the places of an organ whose rank falls under the level's share.
 *
 * A fixed rank per place makes a coarser level a subset of a finer one, and the
 * kept organs grow to hold the covered area: ProcThreeTree (68fe2ed,
 * `src/lod.js` `grids`), which tunes the growth by hand. Here the area itself
 * gives it: areas go by the square of the growth.
 *
 * @reference [ProcThreeTree](https://github.com/SamG-Coder/ProcThreeTree): the leaves
 * kept at a coarser level
 */
export function keepPlantingOrgan(
  organ: IAutoMoviePlantingGrownOrgan,
  detail: IAutoMoviePlantingDetail,
): IKeptPlantingOrgan {
  const all: readonly IAutoMoviePlantingOrganPlace[] = organ.places;
  const mesh = plantingOrganMesh(organ);
  const places: IAutoMoviePlantingOrganPlace[] =
    detail.organShare >= 1
      ? [...all]
      : all.filter(
          (place: IAutoMoviePlantingOrganPlace): boolean =>
            rank(place.id) < detail.organShare,
        );
  if (places.length === all.length) return { places, mesh, growth: 1, cover: 1 };
  if (places.length === 0) return { places, mesh, growth: 1, cover: 0 };
  const share: number = area(places) / area(all);
  const growth: number = Math.min(detail.maxOrganGrowth, Math.sqrt(1 / share));
  return { places, mesh, growth, cover: growth * growth * share };
}

/** Summed size; all places of one organ share its proportions. */
function area(places: readonly IAutoMoviePlantingOrganPlace[]): number {
  let sum: number = 0;
  for (const { scale } of places) sum += scale.x * scale.y;
  return sum;
}

/** A place's fixed rank in [0, 1), from its id alone. */
function rank(id: string): number {
  // The leading 52 bits of the id's hash, which a number holds exactly.
  const key: number = Number.parseInt(
    deriveSeed("planting-organ-place", id).slice(0, 13),
    16,
  );
  return seededValue(key, SALT_ORGAN_RANK);
}
