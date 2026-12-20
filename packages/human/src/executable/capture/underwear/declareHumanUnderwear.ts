import { AutoMovieArchetypeUnderwear } from "@automovie/archetypes";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieDressing,
  IAutoMovieGarmentStretchSet,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanUnderwear,
} from "@automovie/interface";

import { AutoMovieHumanGarmentWearer } from "../../../generation/body/measurement/AutoMovieHumanGarmentWearer";
import { HUMAN_CAPTURE_KNIT } from "./HUMAN_CAPTURE_KNIT";

/** Keep the prepared skin's draw order and material selection on the one-shot declaration. */
export function declareHumanUnderwear(
  skin: IAutoMovieHumanPreparedSkin,
  underwear: IAutoMovieHumanUnderwear,
): IAutoMovieDressing {
  const binding: ReturnType<typeof AutoMovieHumanGarmentWearer.prepare> = AutoMovieHumanGarmentWearer.prepare(skin);
  if (!binding.success)
    throw new Error("Expected indexed wearer surface.", { cause: binding.errors });
  const taken: ReturnType<typeof binding.value.measure> = binding.value.measure();
  if (!taken.success)
    throw new Error(`Cannot measure the wearer: ${taken.errors.map(({ path, reason }) =>
      `${path}: ${reason}`).join(" ")}`, { cause: taken.errors });
  const { measures, waist }: AutoMovieHumanGarmentWearer.IMeasurement = taken.value;
  const location: IAutoMovieCompilerLocation = {
    file: "src/executable/capture/underwear/declareHumanUnderwear.ts", line: 29, column: 45,
  };
  const set: IAutoMovieGarmentStretchSet = AutoMovieArchetypeUnderwear.draft(location, {
    ...HUMAN_CAPTURE_KNIT,
    measures,
    support: { ...HUMAN_CAPTURE_KNIT.support, at: waist },
  }, underwear);
  const { accepts, ...surface } = binding.value.neutral;
  const vertices: number[] = [];
  if (accepts)
    for (let vertex: number = 0; vertex < surface.positions.length / 3; ++vertex)
      if (accepts(vertex)) vertices.push(vertex);
  return {
    type: "dressing", id: "underwear", location,
    wearer: { type: "surface", ...surface, sections: { waist }, ...(accepts ? { vertices } : {}) },
    layers: set.layers.map((layer: IAutoMovieGarmentStretchSet.ILayer): IAutoMovieDressing.ILayer => ({
      id: layer.name, location, color: layer.color, garment: layer.garment, ...layer.support,
    })),
    coverage: set.coverage,
  };
}
