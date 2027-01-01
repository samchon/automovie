import { SHOWCASE_MODELS } from "../../internal/templates/showcase/SHOWCASE_MODELS";
import { SHOWCASE_REFERENCE } from "../../internal/templates/showcase/SHOWCASE_REFERENCE";
import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareShowcasePart } from "../../internal/templates/showcase/declareShowcasePart";

/** Constructs a glass display counter that the clerk opens from behind. */
export namespace AutoMovieArchetypeShowcase {
  /** Econoco Full Vision display cases by catalogue id, or the author's own. */
  export type Model = "PW/SC482" | "PW/SC702" | "specimen";

  /** The sizes of a case, metres unless stated otherwise. */
  export type Dimension =
    | "length"
    | "height"
    | "depth"
    | "base"
    | "post"
    | "glass"
    | "shelfDepth"
    | "overlap"
    | "trackGap"
    | "slotWidth"
    | "slotHeight"
    | "slotInset"
    | "mass";

  /** The parts that have a color of their own. */
  export type Colored = "base" | "frame" | "glass";

  /** The authored colors of a showcase whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = {
    base: "#5a4a3c",
    frame: "#b9bcc2",
    glass: "#d9e4e8",
  };

  /** The unit of each dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    length: "m",
    height: "m",
    depth: "m",
    base: "m",
    post: "m",
    glass: "m",
    shelfDepth: "m",
    overlap: "m",
    trackGap: "m",
    slotWidth: "m",
    slotHeight: "m",
    slotInset: "m",
    mass: "kg",
  };

  /** Recorded Econoco Full Vision length and mass pairs in SI units. */
  export const MODELS: Readonly<
    Record<Exclude<Model, "specimen">, Readonly<Record<"length" | "mass", number>>>
  > = SHOWCASE_MODELS;

  /** The sizes that no model fixes, until an author states others. */
  export const REFERENCE: Readonly<Record<Exclude<Dimension, "length" | "mass">, number>> = SHOWCASE_REFERENCE;

  /** The affordance ids. */
  export type Affordance =
    | "top"
    | "edge"
    | "inside"
    | `shelf${number}`
    | "leftDoor"
    | "rightDoor"
    | "leftPull"
    | "rightPull";

  /** The names a caller may choose from. */
  export const CHOICES = { model: ["PW/SC482", "PW/SC702"] as const } as const;

  /** What a showcase part is made to. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<Dimension, "mass">, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    readonly model?: Model;
    readonly shelves?: number;
    readonly mass?: number;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /** Declare a display case as a part whose controls, ports and sites carry the names of {@link Affordance}. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareShowcasePart(params);
  }
}
