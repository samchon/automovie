import type { IAutoMovieMaterial } from "../material/IAutoMovieMaterial";
import type { IAutoMovieModelPart } from "../model/IAutoMovieModelPart";
import type { IAutoMovieViolationAppendRangeItemsSink } from "./IAutoMovieViolationAppendRangeItemsSink";

/** Data and callback contracts shared by the ValidateMaterialLobes operations. */
export namespace IAutoMovieValidateMaterialLobes {
  /**
   * Admit the optional anisotropy, fibre, sheen and specular-intensity lobes of one
   * material: record shapes, `[0, 1]` strengths and roughness, a rotation, a
   * linear sheen colour, and fibres that have a direction and a spread.
   *
   * Absent lobes are left alone, because omission is the renderer's neutral
   * response. The anisotropy direction image is admitted with every other
   * binding by `materialTextureSlots`, and a part citing an anisotropic
   * material must be a mesh carrying UV0, because the highlight direction is
   * measured in that tangent frame and tessellated primitives emit no texture
   * coordinates.
   */
  export interface IProps {
    /** The material whose lobes are admitted. */
    material: IAutoMovieMaterial;

    /** Diagnostic path of the material. */
    path: string;

    /** The model's parts, searched for meshes that cite the material. */
    parts: readonly IAutoMovieModelPart[];

    /** Diagnostic path of the parts list. */
    partsPath: string;

    /** Collector receiving findings. */
    collector: IAutoMovieViolationAppendRangeItemsSink;
  }
}
