import type {
  IAutoMovieExportAdmission,
  IAutoMovieExportError,
  IAutoMovieExportReport,
  IAutoMovieExportRequest,
  IAutoMovieExportSource,
  IAutoMovieResult,
} from "@automovie/interface";

import { admitExport } from "../internal/delivery/admission/admitExport";

/** Portable delivery of admitted models and staged performances. */
export namespace AutoMovieExport {
  /** The request is serializable. The source owns its immutable inputs. */
  export interface IProps {
    /** One subject and its recipient, clock and loss policy. */
    readonly request: IAutoMovieExportRequest;

    /** Provider scoped to the requested generation. */
    readonly source: IAutoMovieExportSource;
  }

  /**
   * Acquire an immutable generation and check delivery prerequisites.
   *
   * Capture happens synchronously before resource loading. On success dispose
   * the returned admission when finished. Failure releases the generation and
   * returns the partial report with ordered errors. Neither result writes files.
   */
  export function admit(
    props: IProps,
  ): IAutoMovieResult<IAutoMovieExportAdmission, IAutoMovieExportError, IAutoMovieExportReport> {
    return admitExport(props);
  }
}
