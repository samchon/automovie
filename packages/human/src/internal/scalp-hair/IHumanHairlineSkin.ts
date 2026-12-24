import type { IAutoMovieHumanPreparedSkin } from "@automovie/interface";

import type { ILinkTree } from "../skin-rig/ILinkTree";

/** What a hairline reads of a prepared skin. */
export interface IHumanHairlineSkin extends Pick<
  IAutoMovieHumanPreparedSkin,
  "bodyMesh" | "coordinates" | "owners"
> {
  /** The links by what they hang on. */
  readonly model: { readonly rig?: { readonly rig: ILinkTree } };
  /** The chin, which closes the head from below. */
  readonly mouth: Pick<IAutoMovieHumanPreparedSkin["mouth"], "menton">;
}
