import { AutoMovieGeometryEnvironment } from "@automovie/geometry";
import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieCompilerEnvironment,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

/**
 * Filter a compiled environment's placements and rest draws to the conservative
 * subset demanded by a shot's active pass volumes (`#8819`), delegating spatial
 * indexing directly to Geometry's `AutoMovieGeometryEnvironment.prepareOccurrenceIndex`.
 *
 * - Placements with unknown bounds (`bounds === null`) are always retained.
 * - Any pass with `volume === null` (panoramic, unbounded light/probe) retains all placements.
 * - Proven opaque cover (`provenBeautyHidden`) culls beauty-only passes and never
 *   drops structural, shadow, probe, reflection, or panoramic occurrences.
 */
export function selectShotOccurrences(
  props: selectShotOccurrences.IProps,
): selectShotOccurrences.IResult {
  const { stage, draws, passes, provenBeautyHidden, onCandidateRead } = props;
  const indexBuilds: number = props.index === undefined ? 1 : 0;
  const index =
    props.index ??
    AutoMovieGeometryEnvironment.prepareOccurrenceIndex(stage.placements);
  const selectedPlacements = index.selectForShot({
    passes,
    ...(provenBeautyHidden === undefined ? {} : { provenBeautyHidden }),
    ...(onCandidateRead === undefined ? {} : { onCandidateRead }),
  });
  const keptIds: Set<string> = new Set(selectedPlacements.map((p) => p.id));
  const selectedDraws: IAutoMovieCompilerEnvironment.IDraw[] =
    keptIds.size === stage.placements.length
      ? [...draws]
      : draws.filter((draw) => keptIds.has(draw.placement));
  return {
    placements: selectedPlacements,
    draws: selectedDraws,
    keptIds,
    totalPlacements: stage.placements.length,
    indexBuilds,
  };
}

export namespace selectShotOccurrences {
  export interface IProps {
    readonly stage: Pick<IAutoMovieCompiledEnvironment, "placements">;
    readonly draws: readonly IAutoMovieCompilerEnvironment.IDraw[];
    readonly passes: readonly {
      readonly kind:
        | "beauty"
        | "structural"
        | "panoramic"
        | "shadow"
        | "probe"
        | "reflection";
      readonly volume: IAutoMovieWorldBounds | null;
    }[];
    /** Optional prebuilt occurrence index shared across shots of one compiled stage (#8945). */
    readonly index?: ReturnType<
      typeof AutoMovieGeometryEnvironment.prepareOccurrenceIndex
    >;
    readonly provenBeautyHidden?: ReadonlySet<string>;
    readonly onCandidateRead?: (placementId: string) => void;
  }

  export interface IResult {
    readonly placements: readonly IAutoMovieCompiledEnvironment["placements"][number][];
    readonly draws: readonly IAutoMovieCompilerEnvironment.IDraw[];
    readonly keptIds: ReadonlySet<string>;
    readonly totalPlacements: number;
    readonly indexBuilds: number;
  }
}
