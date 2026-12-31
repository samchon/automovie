import type {
  IAutoMovieFilmView,
  IAutoMovieTextureClosureInput,
} from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";

/** Image bindings accumulated while preparing the plays of one edit. */
export interface ITextureUses {
  model(source: IAutoMovieTextureClosureInput.IModel): number;
  visual(
    shot: IBinding["shot"],
    view: Pick<IAutoMovieFilmView, "draws" | "instances" | "lighting">,
  ): void;
  snapshot(): IAutoMovieTextureClosureInput.IInventory;
}
