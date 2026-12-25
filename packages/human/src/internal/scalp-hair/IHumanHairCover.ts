import type { IAutoMovieMesh } from "@automovie/interface";

import type { IHumanHairAtlas } from "./IHumanHairAtlas";

/** What draws one cut: a core, strips and strokes for its locks and ribbons for single hairs. */
export interface IHumanHairCover {
  /** Inside of the hair with its streaks, masked toward its hem, null where none closes. */
  readonly core: {
    readonly mesh: IAutoMovieMesh;
    readonly atlas: Pick<IHumanHairAtlas, "flow" | "shade" | "size">;
  } | null;

  /** Blended strips over the locks in the order they are drawn, null for hair without locks. */
  readonly cards: {
    readonly mesh: IAutoMovieMesh;
    readonly atlas: Pick<IHumanHairAtlas, "flow" | "shade" | "size">;
  } | null;

  /** Blended strokes of single hairs over the strips, drawn after them, null without strips. */
  readonly strokes: IAutoMovieMesh | null;

  /** Opaque hairs that lie in no lock, shaded in their vertex colours. */
  readonly ribbons: IAutoMovieMesh;
}
