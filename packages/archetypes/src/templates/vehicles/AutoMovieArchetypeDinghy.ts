import type { AutoMovieModelUnit, IAutoMovieModelValue, IAutoMoviePartAssembly } from "@automovie/interface";

import {
  DINGHY_BANDS,
  DINGHY_BUILD,
  DINGHY_COLORS,
  DINGHY_REFERENCE,
  DINGHY_UNITS,
  declareDinghyPart,
  type DinghyAffordance,
  type DinghyColored,
  type DinghyDimension,
  type IDinghyBuild,
  type IDinghyPartInput,
} from "../../internal/templates/dinghy/declareDinghyPart";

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
