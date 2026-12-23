import type { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerModel,
  IAutoMovieError,
  IAutoMovieGarmentLevel,
  IAutoMovieHumanBindBone,
  IAutoMovieHumanInput,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
  IAutoMovieProductionReader,
  IAutoMovieResult,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { HUMAN_CAPTURE_PEOPLE } from "../capture/HUMAN_CAPTURE_PEOPLE";
import type { IHumanCapturePerson } from "../capture/IHumanCapturePerson";
import { bareHumanParameters } from "../capture/bareHumanParameters";
import { prepareDrawnHumanInput } from "../prepareDrawnHumanInput";
import type { IHumanFilmDeclaration } from "./IHumanFilmDeclaration";
import type { IHumanFilmPreparation } from "./IHumanFilmPreparation";
import { declareHumanFilm } from "./declareHumanFilm";
import { declareHumanFilmTrousers } from "./declareHumanFilmTrousers";

/** Who plays: the drawn body, on whose joints the motion, the clothes and the skin stand. */
export const HUMAN_FILM_PERSON: IHumanCapturePerson = HUMAN_CAPTURE_PEOPLE["f-drawn"]!;

/** The person and the garment of the film, by the ids that the performance uses. */
export const HUMAN_FILM_WEARER: string = "woman";

/** See `HUMAN_FILM_WEARER`. */
export const HUMAN_FILM_GARMENT: string = "trousers";

/**
 * Compile the film once for every figure that it is drawn with.
 *
 * @param compiler The session, which must outlive every reader of the result.
 * @param phase Told the name of each stage as it begins.
 */
export function prepareHumanFilm(
  compiler: AutoMovieCompiler,
  phase: (name: string) => void,
): IHumanFilmPreparation {
  phase("measure");
  const human: IAutoMovieHumanInput = prepareDrawnHumanInput(compiler, {
    type: "human", id: HUMAN_FILM_WEARER, parameters: bareHumanParameters(HUMAN_FILM_PERSON.parameters), massKg: 62,
    location: { file: "packages/human/src/executable/film/prepareHumanFilm.ts", line: 1, column: 1 },
  });
  const trousers: IAutoMovieMotionPerformance.IProp = declareHumanFilmTrousers(
    human,
    admitted(compiler.model.product(human, { type: "tailorMeasurements" })),
    HUMAN_FILM_GARMENT,
  );
  const declaration: IHumanFilmDeclaration = declareHumanFilm(human, trousers);
  // The session solves the motion and its cloth once for the reader, the edit and the levels.
  admitted(compiler.edit({ add: [declaration.performance, declaration.sequence] }));
  const source = { target: "performance", id: declaration.performance.id, scope: [] } as const;
  phase("motion");
  const performance: IAutoMoviePerformanceReader = admitted(compiler.motion.author.prepare(
    source,
    { polygon: [HUMAN_FILM_WEARER] },
  ));
  phase("film");
  const production: IAutoMovieProductionReader = admitted(compiler.film.prepare({
    type: "sequence-key", sequenceId: declaration.sequence.id,
  }));
  phase("levels");
  const levels: readonly IAutoMovieGarmentLevel[] = admitted(compiler.motion.physics.prepareGarmentLevels({
    performance: source, wearer: HUMAN_FILM_WEARER, spacings: SPACINGS,
  }));
  phase("bind");
  const humanoid: IAutoMovieSkeleton = admitted(compiler.model.product(human, { type: "humanoid" })).skeleton;
  const bones: readonly IAutoMovieHumanBindBone[] = admitted(compiler.model.product(human, { type: "polygonBind" }));
  const contacts: IAutoMovieCompilerModel.IPolygonContactProfile =
    admitted(compiler.model.product(human, { type: "humanSegments" }));
  return { human, declaration, performance, production, levels, humanoid, bones, contacts };
}

function admitted<T, E extends IAutoMovieError>(result: IAutoMovieResult<T, E, T | null>): T {
  if (result.success) return result.value;
  throw new Error(result.errors.map(({ reason }): string => reason).join("\n"), { cause: result.errors });
}

/** Mesh sizes of the coarser cloths, metres, against 0.03 of the full one. Name only what `prepareGarmentLevels` certifies. */
const SPACINGS: readonly number[] = [];
