import type {
  IAutoMovieAreaLight,
  IAutoMovieModelDeclaration,
  IAutoMoviePointLight,
  IAutoMovieSpotLight,
} from "@automovie/interface";

import type { IPartPlace } from "./IPartPlace";

/**
 * Light mounted on a member of a mechanism at its rest place, shining along the port's `+Y`.
 */
export interface IPartLight extends Omit<IPartPlace, "accepts"> {
  /** Member that carries the light. Absent, `body`. */
  readonly on?: string;

  /** Light source properties without its anchor port. */
  readonly light: IAutoMovieModelDeclaration.IBind<IPartLight.Spec, string>;
}

export namespace IPartLight {
  /** Point, spot or area light specification without scene id or transform. */
  export type Spec =
    | Omit<IAutoMoviePointLight, "id" | "transform">
    | Omit<IAutoMovieSpotLight, "id" | "transform">
    | Omit<IAutoMovieAreaLight, "id" | "transform">;
}
