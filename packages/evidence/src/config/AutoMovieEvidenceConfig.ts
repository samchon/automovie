import type { IEvidenceConfig } from "@wrtnlabs/evidence";

import { createEvidenceConfiguration } from "../internal/configuration/createEvidenceConfiguration";
import type { IAutoMovieEvidenceConfigProps } from "./IAutoMovieEvidenceConfigProps";

/** Builds the native Evidence configuration for an AutoMovie production. */
export namespace AutoMovieEvidenceConfig {
  /**
   * Assembles the selected production claims without running the checks.
   *
   * Engineering claims apply by default. Enable narrative, development or
   * research checks through their options. The short route includes research
   * when it has a study beyond the index, unless research is disabled.
   *
   * Bundled contracts resolve under the shared skills directory. Local work and
   * language contracts resolve under `docs/contracts` in the production.
   * Additional claims keep their supplied roots and are copied into the
   * result.
   *
   * @param props Absolute production location and optional contract selection.
   * @returns Native Evidence configuration for the selected production
   *   contracts.
   * @throws If the path, required contract layout or pilot part name is
   *   invalid.
   */
  export function create(
    props: IAutoMovieEvidenceConfigProps,
  ): IEvidenceConfig {
    return createEvidenceConfiguration(props);
  }
}
