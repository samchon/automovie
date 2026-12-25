import type {
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import type { ICartBuild } from "./ICartBuild";
import type { ICartFigures } from "./ICartFigures";

/** Everything a carrier's declaration takes besides its author's values. */
export interface ICartDesign {
  /** The option of the draw that this carrier is, kept in its provenance. */
  kind: string;

  /** The model's name. */
  name: string;

  /** What it sounds of when it is struck. */
  acoustic: "metal" | "wood";

  /** What its tyres are made of and rest on, where a source says. */
  rests: AutoMovieArchetypeCart.IRestsEntry;

  /** Its parts and what follows from them. */
  build: ICartBuild;

  /** What the author states. */
  limits: NonNullable<IAutoMovieModelDraw<AutoMovieArchetypeCart.Dimension>["limits"]>;

  /** The sizes it has where the author states none. */
  reference: ICartFigures;

  /** Its published sizes and read models. */
  catalogue: IAutoMovieModelOption<AutoMovieArchetypeCart.Dimension>;
}
