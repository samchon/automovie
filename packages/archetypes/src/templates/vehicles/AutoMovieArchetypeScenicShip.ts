import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { IScenicShipPartInput } from "../../internal/templates/scenicShip/IScenicShipPartInput";
import type { IShipBuild } from "../../internal/templates/scenicShip/IShipBuild";
import type { IShipForm } from "../../internal/templates/scenicShip/IShipForm";
import type { IShipMast } from "../../internal/templates/scenicShip/IShipMast";
import type { IShipSailBuild } from "../../internal/templates/scenicShip/IShipSailBuild";
import { SCENIC_SHIP_BUILD } from "../../internal/templates/scenicShip/SCENIC_SHIP_BUILD";
import { SCENIC_SHIP_COLORS } from "../../internal/templates/scenicShip/SCENIC_SHIP_COLORS";
import { SCENIC_SHIP_FORMS } from "../../internal/templates/scenicShip/SCENIC_SHIP_FORMS";
import { SCENIC_SHIP_HULL_COLORS } from "../../internal/templates/scenicShip/SCENIC_SHIP_HULL_COLORS";
import { SCENIC_SHIP_KINDS } from "../../internal/templates/scenicShip/SCENIC_SHIP_KINDS";
import type { ScenicShipAffordance } from "../../internal/templates/scenicShip/ScenicShipAffordance";
import type { ScenicShipColored } from "../../internal/templates/scenicShip/ScenicShipColored";
import type { ScenicShipDimension } from "../../internal/templates/scenicShip/ScenicShipDimension";
import type { ScenicShipKind } from "../../internal/templates/scenicShip/ScenicShipKind";
import type { ScenicShipSide } from "../../internal/templates/scenicShip/ScenicShipSide";
import { declareScenicShipPart } from "../../internal/templates/scenicShip/declareScenicShipPart";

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
