import type { IAutoMovieAnalysisRun } from "./IAutoMovieAnalysisRun";
import type { IAutoMovieEnvelopeRequest } from "./IAutoMovieEnvelopeRequest";

/**
 * Inputs and paired heat/moisture artifacts for the steady-state envelope
 * analysis.
 */
export namespace IAutoMovieAnalyzeEnvelope {
  /**
   * One borrowed envelope study for `AutoMovieEngineAnalysis.envelope`.
   * `resolveEnvelopeRequest` admits the request before arithmetic; malformed
   * requests throw.
   *
   * Series resistance is Rsi+sum(thickness/conductivity)+Rse, U=1/R, and
   * interior surface temperature is Ti-U_Rsi_(Ti-Te). Fabric and bridge losses
   * are sum(U_A)_(Ti-Te) and sum(psi_L)_(Ti-Te). Surface moisture compares that
   * temperature to the Magnus dew point; its approximate -45..60 degrees
   * Celsius fitted range is not an admission bound.
   */
  export interface IProps {
    /**
     * Study read without mutation; request admission checks its assemblies,
     * environment references and settings before solving.
     */
    request: IAutoMovieEnvelopeRequest;
  }

  /**
   * Separately sealed thermal and moisture runs over one request and settings
   * digest; both are `not-run` when no exterior air temperature resolves.
   *
   * Mutating covered content can invalidate the returned digests.
   */
  export interface IResult {
    /**
     * Run id request.id+".thermal", with transmittance, heat-loss and related
     * thermal metrics, or a not-run outcome for missing exterior temperature.
     */
    thermal: IAutoMovieAnalysisRun;

    /**
     * Run id request.id+".moisture", with interior surface/dew-point margins
     * and explicit unsupported interstitial-condensation scope, or the same
     * missing-boundary not-run reason.
     */
    moisture: IAutoMovieAnalysisRun;
  }
}
