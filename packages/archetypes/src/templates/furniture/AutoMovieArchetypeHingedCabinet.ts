import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareHingedCabinetPart } from "../../internal/templates/hinged-cabinet/declareHingedCabinetPart";

/** Constructs wardrobes and lockers whose doors swing and carry pulls. */
export namespace AutoMovieArchetypeHingedCabinet {
  /** The storage family's sizes that a hinged cabinet has. */
  export type Dimension = SharedDimension | "legs" | "legWidth" | "shelfHeight";

  /** The sizes both kinds have. */
  export type SharedDimension =
    | "depth"
    | "height"
    | "leaf"
    | "mass"
    | "panel"
    | "pullClearance"
    | "pullDiameter"
    | "pullHeight"
    | "pullInset"
    | "pullLength"
    | "swing"
    | "width";

  /** The affordance ids. */
  export type Affordance =
    | "door"
    | "doorPull"
    | "leftDoor"
    | "leftPull"
    | "push"
    | "rightDoor"
    | "rightPull"
    | `shelf${number}`
    | "top";

  /** Wardrobe hinge models. */
  export type Hinge = "CLIP top 95" | "CLIP top 110" | "specimen";

  /** Single-tier locker sizes. */
  export type LockerSize = "12x12" | "12x15" | "12x18" | "15x18" | "18x18" | "18x21" | "specimen";

  /** Kind union. */
  export type Kind = "wardrobe" | "locker";

  /** Lists the two kind values accepted. */
  export const KINDS: readonly Kind[] = ["wardrobe", "locker"];

  /** The names a caller may choose from. */
  export const CHOICES = { kind: KINDS } as const;

  /** Reference measurements for each kind, in metres and kilograms. */
  export const REFERENCE = {
    wardrobe: { mass: 70, height: 2 },
    locker: { mass: 35 },
  } as const;

  /** Unit of each dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    depth: "m",
    height: "m",
    leaf: "m",
    mass: "kg",
    panel: "m",
    pullClearance: "m",
    pullDiameter: "m",
    pullHeight: "m",
    pullInset: "m",
    pullLength: "m",
    swing: "degrees",
    width: "m",
    legs: "m",
    legWidth: "m",
    shelfHeight: "m",
  };

  /** What a cabinet part is made to. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<Dimension, "mass">, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    readonly kind?: Kind;
    readonly model?: Exclude<Hinge | LockerSize, "specimen">;
    readonly mass?: number;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /** Declare a wardrobe or a locker as a part whose controls, ports and sites carry the names of {@link Affordance}. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareHingedCabinetPart(params);
  }
}
