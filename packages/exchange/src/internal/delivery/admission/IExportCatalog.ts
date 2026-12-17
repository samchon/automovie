import type {
  IAutoMovieExportResource,
  IAutoMovieExportSource,
  IAutoMovieModel,
  IAutoMovieScene,
} from "@automovie/interface";

import type { IExportAppearance } from "./IExportAppearance";

/** Admission indices borrowed by every shot, released before asynchronous I/O. */
export interface IExportCatalog {
  /** Models and prop models by scoped identifier. */
  readonly models: Map<string, IAutoMovieModel>;
  /** Staged scenes in production identity space. */
  readonly scenes: Map<string, IAutoMovieScene>;
  /** One composed evaluator per clip. */
  readonly clips: Map<string, IAutoMovieExportSource.IClip>;
  /** Permitted source resource metadata by identity. */
  readonly resources: Map<string, IAutoMovieExportResource>;
  /** Material and image lookup private to each selected model. */
  readonly appearances: Map<IAutoMovieModel, IExportAppearance>;
}
