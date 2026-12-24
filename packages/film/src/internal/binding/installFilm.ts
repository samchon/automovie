import type {
  IAutoMovieCompilerFilm, IAutoMovieCompilerRegistry, IAutoMovieCompilerRequest, IAutoMovieFilmFrameClock,
} from "@automovie/interface";

import { measureAttention } from "../attention/measureAttention";
import { measureStagedAttention } from "../attention/measureStagedAttention";
import { prepareBuildup } from "../buildup/prepareBuildup";
import { deliveryOperations } from "../delivery/deliveryOperations";
import { crop } from "../inspection/crop";
import { inspectFilm } from "../inspection/inspectFilm";
import { keypoints } from "../inspection/keypoints";
import { occlusion } from "../inspection/occlusion";
import { pinhole } from "../inspection/pinhole";
import { measureRenderInventory } from "../inventory/measureRenderInventory";
import { resolveShotLighting } from "../lighting/resolveShotLighting";
import { boundary } from "../reader/boundary";
import { displayShot } from "../reader/displayShot";
import { ProductionReader } from "../reader/ProductionReader";
import { productionSoundFinding } from "../sound-rendering/productionSoundFinding";
import { standalone } from "../reader/standalone";
import { takeOperations } from "../take/takeOperations";
import { audioStarts } from "../transport/audioStarts";
import { playback } from "../transport/playback";
import { filmQueries } from "./filmQueries";
import { sequenceOperations } from "./sequenceOperations";

export function installFilm(
  registry: IAutoMovieCompilerRegistry,
  clock: IAutoMovieFilmFrameClock,
): (request: IAutoMovieCompilerRequest) => IAutoMovieCompilerFilm {
  const queries: ReturnType<typeof filmQueries> = filmQueries(registry);
  return (request: IAutoMovieCompilerRequest): IAutoMovieCompilerFilm => {
    const sequences: ReturnType<typeof sequenceOperations> = sequenceOperations(request, queries);
    function display(...args: Parameters<IAutoMovieCompilerFilm["display"]>): ReturnType<IAutoMovieCompilerFilm["display"]> {
      const ready: ReturnType<typeof standalone> = standalone(request, queries, ...args);
      return ready.success ? displayShot(ready.value) : ready;
    }
    return {
      clock, crop, pinhole, keypoints, occlusion, boundary, playback, audioStarts, display,
      lighting: resolveShotLighting, buildup: prepareBuildup, inventory: measureRenderInventory,
      attention: (input) => "motion" in input ? measureStagedAttention(input) : measureAttention(input),
      sound(production): ReturnType<IAutoMovieCompilerFilm["sound"]> {
        if (production instanceof ProductionReader) return production.sound();
        return { success: false, value: null, errors: [
          productionSoundFinding("coverage", "$input.production", production.sequenceId, "A retained production",
            "The production has no retained sound sources.", "Prepare the sequence before mixing its sound."),
        ] };
      },
      ...sequences, ...takeOperations(request), ...deliveryOperations(request, clock, queries),
      view(shot, filmSecond, grid): ReturnType<IAutoMovieCompilerFilm["view"]> {
        const prepared: ReturnType<typeof display> = display(shot, grid);
        return prepared.success ? prepared.value.read(filmSecond) : prepared;
      },
      inspect(check): ReturnType<IAutoMovieCompilerFilm["inspect"]> {
        return inspectFilm(request, queries, sequences.prepare, check);
      },
    };
  };
}
