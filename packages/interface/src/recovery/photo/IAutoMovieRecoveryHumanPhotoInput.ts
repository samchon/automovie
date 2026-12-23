import type { IAutoMovieHumanBodyAnatomy } from "../../human/body/IAutoMovieHumanBodyAnatomy";
import type { IAutoMovieRecoveryPhotoView } from "./IAutoMovieRecoveryPhotoView";

/**
 * Photos of one person and the person's stature when known.
 *
 * A known `stature`, with its definition and range from
 * `IAutoMovieHumanBodyAnatomy`, scales every photo without a reference.
 */
export interface IAutoMovieRecoveryHumanPhotoInput extends Pick<
  IAutoMovieHumanBodyAnatomy,
  "stature"
> {
  /** Photos in any number and order. Several may face the same way. */
  views: IAutoMovieRecoveryPhotoView[];
}
