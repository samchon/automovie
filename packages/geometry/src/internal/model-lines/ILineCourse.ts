import type { IHangingStretch } from "./IHangingStretch";
import type { ILineContact } from "./ILineContact";
import type { ILineSpan } from "./ILineSpan";

/** How a line lies, before anything of it is drawn. */
export interface ILineCourse {
  /** Length of the tight line, metres. */
  readonly taut: number;

  /**
   * What it is made of, in order. An arc that the slack lengthens stands beside the tight one as
   * a contact of its own on the same body.
   */
  readonly pieces: readonly (ILineContact | ILineSpan | IHangingStretch)[];
}
