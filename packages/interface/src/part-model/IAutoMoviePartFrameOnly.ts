import type { IAutoMovieModelDeclaration } from "../model/declaration/IAutoMovieModelDeclaration";
import type { IAutoMoviePartPort } from "./IAutoMoviePartPort";
import type { IAutoMoviePartSurface } from "./IAutoMoviePartSurface";

/**
 * Empty coordinate frame with no geometry, mass or collider.
 *
 * Carries local ports and optional usable sites so joints, mounts or installation
 * openings can attach without requiring solid geometry.
 */
export interface IAutoMoviePartFrameOnly {
  readonly type: "frame";

  /** Local ports defined on this frame, keyed by local port name. */
  readonly ports: Readonly<Record<string, IAutoMoviePartPort>>;

  /** Optional usable contact or passage sites declared on this frame. */
  readonly sites?: Readonly<Record<string, IAutoMovieModelDeclaration.IBind<IAutoMoviePartSurface, string>>>;
}
