import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHangingContact } from "./IHangingContact";
import type { ILineStop } from "./ILineStop";

/** Fixed per-side support geometry prepared once across outer updates of `hangSupportedSpan`. */
export interface IPreparedHangingContact {
  /** Original contact record with its round support. */
  readonly contact: IHangingContact;

  /** Round support body on this side. */
  readonly body: ILineStop.IRound;

  /** Outward unit normal of the support at `contact.point`. */
  readonly normal: IAutoMovieVector3;

  /** Centre of the support cross section passing through `contact.point`. */
  readonly center: IAutoMovieVector3;
}
