import type { IAutoMovieAnalysisTarget } from "./IAutoMovieAnalysisTarget";
import type { IAutoMovieEnvelopeAssembly } from "./IAutoMovieEnvelopeAssembly";
import type { IAutoMovieEnvelopeBridge } from "./IAutoMovieEnvelopeBridge";
import type { IAutoMovieEnvironmentContext } from "./IAutoMovieEnvironmentContext";
import type { IAutoMovieIndoorCondition } from "./IAutoMovieIndoorCondition";

/**
 * Everything one envelope study is configured with.
 *
 * `AutoMovieCoreAnalysis.envelope` throws on a blank id, subject or revision,
 * an invalid context, an undeclared instant, an indoor humidity outside
 * `[0, 1]`, no assembly or more than `AutoMovieCoreAnalysisMaxSamples`, a
 * malformed assembly, layer or bridge, or a malformed target.
 */
export interface IAutoMovieEnvelopeRequest {
  /** Stable study identity; the runs are `<id>.thermal` and `<id>.moisture`. */
  id: string;

  /** Logical space the envelope encloses; non-blank. */
  subject: string;

  /** Design revision being read; non-blank. */
  inputRevision: string;

  /** Read-only external world, validated in full on every study. */
  context: IAutoMovieEnvironmentContext;

  /**
   * Instant of the context supplying the exterior air temperature, or `null`
   * when none is studied.
   */
  instant: string | null;

  /** Indoor air the interior films face. */
  indoor: IAutoMovieIndoorCondition;

  /**
   * Envelope build-ups; at least one, at most
   * `AutoMovieCoreAnalysisMaxSamples`, with unique ids.
   *
   * @minItems 1
   */
  assemblies: readonly IAutoMovieEnvelopeAssembly[];

  /** Linear thermal bridges; may be empty, ids unique. */
  bridges: readonly IAutoMovieEnvelopeBridge[];

  /** Targets matched against the union of both runs' metric keys. */
  targets: readonly IAutoMovieAnalysisTarget[];
}
