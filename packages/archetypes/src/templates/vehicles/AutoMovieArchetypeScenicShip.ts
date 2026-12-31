import type { IAutoMoviePartAssembly } from "@automovie/interface";

import {
  SCENIC_SHIP_BUILD,
  SCENIC_SHIP_COLORS,
  SCENIC_SHIP_FORMS,
  SCENIC_SHIP_HULL_COLORS,
  SCENIC_SHIP_KINDS,
  declareScenicShipPart,
  type IScenicShipPartInput,
  type IShipBuild,
  type IShipForm,
  type IShipMast,
  type IShipSailBuild,
  type ScenicShipAffordance,
  type ScenicShipColored,
  type ScenicShipDimension,
  type ScenicShipKind,
  type ScenicShipSide,
} from "../../internal/templates/scenicShip/declareScenicShipPart";

/** A fictional scenic ship with lofted hull, rails, boarding gap, helm, and oars, square sails or wheelhouse. */
export namespace AutoMovieArchetypeScenicShip {
  export type Kind = ScenicShipKind;
  export type Side = ScenicShipSide;
  export type Affordance = ScenicShipAffordance;
  export type Dimension = ScenicShipDimension;
  export type Colored = ScenicShipColored;
  export type IForm = IShipForm;
  export type IMast = IShipMast;
  export type ISailBuild = IShipSailBuild;
  export type IBuild = IShipBuild;
  export type IPartParams = IScenicShipPartInput;

  export const KINDS: readonly Kind[] = SCENIC_SHIP_KINDS;
  export const CHOICES = { kind: KINDS } as const;
  export const FORMS = SCENIC_SHIP_FORMS;
  export const BUILD: Readonly<IBuild> = SCENIC_SHIP_BUILD;
  export const HULL_COLORS: Readonly<Record<IForm["built"], string>> = SCENIC_SHIP_HULL_COLORS;
  export const COLORS: Readonly<Record<Exclude<Colored, "hull">, string>> = SCENIC_SHIP_COLORS;

  /** Declare the scenic ship part on its waterline with bow toward `+Z` and port toward `+X`. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareScenicShipPart(params);
  }
}
