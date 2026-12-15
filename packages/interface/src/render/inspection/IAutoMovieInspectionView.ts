import type { IAutoMovieInspectionViewFilm } from "./IAutoMovieInspectionViewFilm";
import type { IAutoMovieInspectionViewFixed } from "./IAutoMovieInspectionViewFixed";
import type { IAutoMovieInspectionViewNamed } from "./IAutoMovieInspectionViewNamed";

/**
 * A view of an inspection as its text says it, before anything is fitted: the
 * subject's own delivery camera, a fixed camera, or a name with the switches a
 * fitted view takes.
 *
 * `parseInspectionView` writes it and `AutoMovieRenderInspectionCamera.resolveView`
 * turns it into a camera. A name is resolved there, because whether it names
 * one of the subject's views or a named viewpoint depends on the subject.
 */
export type IAutoMovieInspectionView =
  | IAutoMovieInspectionViewFilm
  | IAutoMovieInspectionViewFixed
  | IAutoMovieInspectionViewNamed;
