import type { AutoMovieArchetypeBag } from "../../models/props/container/AutoMovieArchetypeBag";
import type { IObjectPart } from "../object-parts/IObjectPart";

/** The sizes and the build that every fragment of a bag reads. */
export interface IBagPartBuild {
  /** The outside of the body and the thickness of its handles and straps, metres. */
  readonly size: Readonly<Record<"width" | "height" | "depth" | "handleDiameter", IObjectPart.Measure>>;
  readonly build: AutoMovieArchetypeBag.IBuild;

  /** What its walls are made of. */
  readonly matter: IObjectPart.Matter;

  readonly sheet?: AutoMovieArchetypeBag.IPartParams["sheet"];
  readonly cord?: AutoMovieArchetypeBag.IPartParams["cord"];

  /** Radius of its handles and straps, metres. */
  readonly bar: IObjectPart.Measure;
}
