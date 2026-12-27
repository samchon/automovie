import type {
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieFilmFrameClock,
} from "@automovie/interface";

import { measureStagedAttention } from "../attention/measureStagedAttention";
import { prepareBuildup } from "../buildup/prepareBuildup";
import { deliveryOperations } from "../delivery/deliveryOperations";
import { publish } from "../diagnostics/publish";
import { crop } from "../inspection/crop";
import { inspectFilm } from "../inspection/inspectFilm";
import { keypoints } from "../inspection/keypoints";
import { occlusion } from "../inspection/occlusion";
import { pinhole } from "../inspection/pinhole";
import { resolveShotLighting } from "../lighting/resolveShotLighting";
import type { IShotReader } from "../reader/IShotReader";
import { ProductionReader } from "../reader/ProductionReader";
import { boundary } from "../reader/boundary";
import { displayShot } from "../reader/displayShot";
import { standalone } from "../reader/standalone";
import { productionSoundFinding } from "../sound-rendering/productionSoundFinding";
import { takeOperations } from "../take/takeOperations";
import { filmTransport } from "../transport/filmTransport";
import type { ICameraServices } from "./ICameraServices";
import type { IFilmResult } from "./IFilmResult";
import { filmQueries } from "./filmQueries";
import { sequenceOperations } from "./sequenceOperations";

export function installFilm(
  registry: IAutoMovieCompilerRegistry,
  clock: IAutoMovieFilmFrameClock,
  camera: ICameraServices,
): (request: IAutoMovieCompilerRequest) => IAutoMovieCompilerFilm {
  const queries: ReturnType<typeof filmQueries> = filmQueries(registry, camera);
  return (request: IAutoMovieCompilerRequest): IAutoMovieCompilerFilm => {
    const sequences: ReturnType<typeof sequenceOperations> = sequenceOperations(
      request,
      queries,
    );
    function display(
      ...args: Parameters<IAutoMovieCompilerFilm["display"]>
    ): ReturnType<IAutoMovieCompilerFilm["display"]> {
      const ready: IFilmResult<IShotReader> = publish<IShotReader>(
        standalone(request, queries, ...args),
      );
      return ready.success
        ? { ...ready, value: displayShot(ready.value) }
        : ready;
    }
    return {
      // What reads its input alone is the same with a session and without one.
      ...filmTransport(),
      clock,
      crop,
      pinhole,
      keypoints,
      occlusion,
      boundary,
      display,
      lighting: resolveShotLighting,
      buildup: prepareBuildup,
      attention: measureStagedAttention,
      sound(production): ReturnType<IAutoMovieCompilerFilm["sound"]> {
        if (production instanceof ProductionReader) return production.sound();
        return {
          success: false,
          value: null,
          errors: [
            productionSoundFinding(
              "coverage",
              "$input.production",
              production.sequenceId,
              "A retained production",
              "The production has no retained sound sources.",
              "Prepare the sequence before mixing its sound.",
            ),
          ],
        };
      },
      ...sequences,
      ...takeOperations(request),
      ...deliveryOperations(clock),
      view(shot, filmSecond, grid): ReturnType<IAutoMovieCompilerFilm["view"]> {
        const prepared: ReturnType<typeof display> = display(shot, grid);
        if (!prepared.success) return prepared;
        const view: ReturnType<IAutoMovieCompilerFilm["view"]> = prepared.value.read(
          filmSecond,
        );
        const warnings: NonNullable<typeof view.warnings> = [
          ...(prepared.warnings ?? []),
          ...(view.warnings ?? []),
        ];
        return warnings.length ? { ...view, warnings } : view;
      },
      inspect(check): ReturnType<IAutoMovieCompilerFilm["inspect"]> {
        return inspectFilm(request, queries, sequences.prepare, check);
      },
    };
  };
}
