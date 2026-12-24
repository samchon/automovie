import type { IAutoMoviePatternTextureTransform } from "../architecture/IAutoMoviePatternTextureTransform";
import type { IAutoMovieColor } from "../color/IAutoMovieColor";
import type { IAutoMovieProceduralPattern } from "./IAutoMovieProceduralPattern";

/**
 * A surface whose colour, roughness and relief are generated in code from a
 * seed: a solid texture, evaluated at a point in space rather than read from an
 * image (Peachey 1985, "Solid texturing of complex surfaces", SIGGRAPH).
 *
 * The pattern gives one value `v` within [0, 1] at the sample point.
 * Base colour and roughness interpolate linearly from the first to the second
 * entry of {@link colors} and {@link roughness} by `v`, and the surface height
 * is `v × relief`, which the renderer turns into a normal perturbation (Blinn
 * 1978, "Simulation of wrinkled surfaces", SIGGRAPH). Lattice values come from
 * the PCG3D integer hash of the seed and the cell (Jarzynski and Olano 2020,
 * "Hash functions for GPU rendering", JCGT 9(3)), so the engine's CPU reference
 * the procedural surface sampler and the renderer's fragment shader compute the
 * same values.
 *
 * The pattern reads the sample point divided by {@link scale}. Without
 * {@link piece} the sample point is the object-space position in
 * metres, so no UVs are needed; a skinned mesh samples its bind-pose position,
 * and the pattern moves with the skin. With `piece` the sample point is in the
 * surface-pattern sheet's own space, as
 * {@link IAutoMovieProceduralSurface.IPiece} states.
 *
 * Engine model admission refuses it together with `baseColorTexture` or
 * `metallicRoughnessTexture`, which would state the same channels, and owns
 * every range stated below.
 */
export interface IAutoMovieProceduralSurface {
  /** The pattern, clamped to [0, 1] where it leaves that range. */
  pattern: IAutoMovieProceduralPattern;

  /**
   * Pattern seed, a safe integer within [0, 2³² − 1].
   *
   * @type uint32
   */
  seed: number;

  /**
   * The length in metres of one unit of the pattern's space, finite and above
   * zero, such as a ring spacing, a cell size or a thread spacing.
   *
   * @exclusiveMinimum 0
   */
  scale: number;

  /** Linear base colours at pattern values zero and one. */
  colors: [IAutoMovieColor, IAutoMovieColor];

  /** Roughness at pattern values zero and one, each within [0, 1]. */
  roughness: IAutoMovieProceduralSurface.IRoughness;

  /**
   * Bump height in metres at pattern value one, finite and at least zero.
   *
   * @minimum 0
   */
  relief: number;

  /**
   * Present only on the material of one occurrence of a laid surface pattern:
   * how that piece cuts the sheet. Absent, the surface samples object space.
   */
  piece?: IAutoMovieProceduralSurface.IPiece;
}

/** A laid piece's place on the surface's sheet. */
export namespace IAutoMovieProceduralSurface {
  /** Roughness endpoints of the generated pattern. */
  export interface IRoughness {
    /** Roughness at pattern value zero. */
    atZero: number;

    /** Roughness at pattern value one. */
    atOne: number;
  }

  /**
   * One laid piece's place on the material's sheet.
   *
   * The sample point is in sheet space, in metres: the piece's UV0 mapped by
   * {@link transform} into sheet turns (`diag(scale) · R(−rotationDeg) · uv +
   * offset`), times {@link tile}, with the third coordinate the point's offset
   * along its own surface normal, `dot(position, normal)` in object space at
   * bind pose, which is constant over a flat face. The pattern's directions are read in
   * that space (sheet U, sheet V, normal), so a grain follows the piece's
   * `grainDeg` through the transform. Every part citing such a material must be a mesh
   * with UV0.
   *
   * Under `"module"` every piece is centred on the same sheet point, so the
   * sample point also adds a sheet-space offset hashed from the seed and the
   * occurrence `transform.id`: pieces differ as separately made tiles do, and
   * one occurrence always samples the same values. Under `"face"` nothing is
   * added, because the transforms already place every piece on one sheet
   * measured from its origin, and the pattern runs on across joints.
   */
  export interface IPiece {
    /**
     * The pattern's sheet kind, as `IAutoMoviePatternTextureSheet.kind` states
     * it.
     */
    sheet: "module" | "face";

    /**
     * Metres one sheet turn covers along its own U and V, each finite and above
     * zero.
     */
    tile: IPieceTile;

    /**
     * The UV transform for this occurrence, filled in exactly as an image
     * binding's `transform` is.
     */
    transform: IAutoMoviePatternTextureTransform;
  }

  /** The tile object of {@link IPiece}. */
  export interface IPieceTile {
    /** Metres per turn along sheet U. */
    u: number;

    /** Metres per turn along sheet V. */
    v: number;
  }
}
