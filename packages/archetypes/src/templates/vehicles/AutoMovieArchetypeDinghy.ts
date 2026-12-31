import type { AutoMovieModelUnit, IAutoMovieModelValue, IAutoMoviePartAssembly } from "@automovie/interface";

import { DINGHY_BANDS } from "../../internal/templates/dinghy/DINGHY_BANDS";
import { DINGHY_BUILD } from "../../internal/templates/dinghy/DINGHY_BUILD";
import { DINGHY_COLORS } from "../../internal/templates/dinghy/DINGHY_COLORS";
import { DINGHY_REFERENCE } from "../../internal/templates/dinghy/DINGHY_REFERENCE";
import { DINGHY_UNITS } from "../../internal/templates/dinghy/DINGHY_UNITS";
import type { DinghyAffordance } from "../../internal/templates/dinghy/DinghyAffordance";
import type { DinghyColored } from "../../internal/templates/dinghy/DinghyColored";
import type { DinghyDimension } from "../../internal/templates/dinghy/DinghyDimension";
import type { IDinghyBuild } from "../../internal/templates/dinghy/IDinghyBuild";
import type { IDinghyPartInput } from "../../internal/templates/dinghy/IDinghyPartInput";
import { declareDinghyPart } from "../../internal/templates/dinghy/declareDinghyPart";

/** A two-person sailing dinghy with daggerboard, rudder/tiller extension, mainsheet and optional jib. */
export namespace AutoMovieArchetypeDinghy {
  export type Affordance = DinghyAffordance;
  export type Dimension = DinghyDimension;
  export type Colored = DinghyColored;
  export type IBuild = IDinghyBuild;
  export type IPartParams = IDinghyPartInput;

  /** Estimated length of the tiller extension from its joint to its tip, metres. */
  export const EXTENSION: number = DINGHY_REFERENCE.extension!;
  export const COLORS: Readonly<Record<Colored, string>> = DINGHY_COLORS;
  export const BUILD: Readonly<IBuild> = DINGHY_BUILD;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = DINGHY_UNITS;
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>> = DINGHY_BANDS;
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = DINGHY_REFERENCE;

  /** Declare the sailing dinghy assembly on its waterline with bow toward `+Z`. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareDinghyPart(params);
  }
}
