import type { IAutoMovieSolidAtlas } from "./IAutoMovieSolidAtlas";

/** An atlas of faces as the host. */
export interface IAutoMovieSolidHostAtlas {
  /** Discriminator of an atlas host. */
  type: "atlas";

  /** The host atlas. */
  atlas: IAutoMovieSolidAtlas;
}
