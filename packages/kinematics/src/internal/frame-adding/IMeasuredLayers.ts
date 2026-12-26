import type { IAutoMovieResolvedPieces } from "@automovie/interface";

import type { ILocked } from "../joint-keeping/ILocked";
import type { IAddedLayer } from "./IAddedLayer";

/** The played curves and the layers that introduced their drawing knots. */
export interface IMeasuredLayers {
  readonly pieces: readonly IAutoMovieResolvedPieces[];
  readonly added: Pick<IAddedLayer, "parts">;
  /** Bases and the approaches drawn between their declared targets. */
  readonly stated?: readonly IAutoMovieResolvedPieces[];
  readonly corrections?: readonly IAutoMovieResolvedPieces[];
  readonly raised?: readonly IAutoMovieResolvedPieces[];
  readonly locks?: readonly ILocked[];
}
