import type {
  IAutoMovieHumanPigmentation,
  IAutoMovieHumanSkinAppearance,
} from "@automovie/interface";

import type { IHumanSkinRegionPigment } from "./IHumanSkinRegionPigment";
import type { IHumanSkinSurface } from "./IHumanSkinSurface";

/**
 * One region of the skin that departs from the ordinary colour. Every region is a value of
 * this type, and the code that colours the skin knows none of them.
 */
export interface IHumanSkinRegion {
  /** Name, by which the tone and a finding speak of it. */
  readonly name: string;

  /**
   * Factors on the person's own pigments, or the pigments themselves as they follow from
   * them, prepared for one eumelanin share.
   */
  readonly pigment:
    | IHumanSkinRegionPigment
    | ((eumelaninShare: number) => (
        person: Pick<IAutoMovieHumanPigmentation, "haemoglobin" | "melanin">,
      ) => Pick<IAutoMovieHumanPigmentation, "haemoglobin" | "melanin"> & {
        readonly epidermis?: number;
      });

  /** Linear RGB that scales the colour of these pigments. Omitted, one. */
  readonly reflectance?: readonly [number, number, number];

  /** Share of the person that scales the whole region, one half for the usual one. Omitted, none does. */
  readonly control?: keyof Pick<IAutoMovieHumanSkinAppearance, "eyeShade" | "flush">;

  /** Order over the ordinary skin. What hides covers every lower layer. */
  readonly layer: number;

  /** Whether the region covers the lower layers by its weight, as a nail does the skin under it. */
  readonly hides: boolean;

  /** Whether no mark and no pore lies in the region. Omitted, they do. */
  readonly clear?: boolean;

  /**
   * Region whose colour the vertices keep where an image over the skin draws this one, or
   * null for the ordinary skin. Omitted, the vertices draw it.
   */
  readonly imaged?: string | null;

  /**
   * Weigh the region at every vertex, at most one. Only an uneven tone falls below zero.
   *
   * @returns One weight per vertex, or null where the landmarks that place it are missing.
   */
  readonly weigh: (surface: IHumanSkinSurface) => Float32Array | null;
}
