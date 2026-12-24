import type { IAutoMovieColor } from "../color/IAutoMovieColor";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieProceduralPattern } from "./IAutoMovieProceduralPattern";

/**
 * How use, weather and growth have changed an object's surface: layers laid
 * over it one after another, each where its rule places it. Paint chips off
 * convex edges, dirt gathers in concave creases, dust and snow lie on what looks
 * up, and burns, damp or moss stand in patches anywhere.
 *
 * Each layer mixes the base colour and roughness toward its own by a weight at
 * each fragment. With `n` the layer's `noise`, mapped to [0, 1] and read at the
 * bind-pose point over `width` under `seed`:
 *
 * - `convex` and `concave`: `smoothstep(1 − amount, 1, 1 − d / width) × n`, with
 *   `d` the distance to the nearest feature edge of that sign
 *   (`measureFeatureEdges`), so that a face of many triangles wears like one
 *   quad.
 * - `facing`: `smoothstep(1 − amount, 1, m · toward) × n`, with `m` the normal.
 * - `everywhere`: `smoothstep(1 − amount, 1, n)`, so that the noise alone draws
 *   the patches.
 *
 * A skinned mesh is measured and sampled in its bind pose, so that a layer stays
 * on the same surface points as it bends. Contact darkening between separate
 * objects belongs to ambient occlusion, not here.
 */
export interface IAutoMovieMaterialWear {
  /**
   * Seed of the noise, a safe integer within [0, 2³² − 1].
   *
   * @type uint32
   */
  seed: number;

  /**
   * Least turn of the surface across a feature edge, degrees between the normals
   * of its two faces. The facets of a round part turn by less than this, and the
   * corners that wear turn by more.
   *
   * @exclusiveMinimum 0
   * @exclusiveMaximum 180
   */
  angle: number;

  /**
   * Layers from the lowest to the uppermost.
   *
   * @minItems 1
   */
  layers: readonly IAutoMovieMaterialWear.ILayer[];
}

export namespace IAutoMovieMaterialWear {
  /** One layer's place, look and extent. */
  export interface ILayer {
    /** Where the layer lies. */
    at: "convex" | "concave" | "facing" | "everywhere";

    /**
     * Unit direction that a `facing` layer looks to, in the frame of the mesh at
     * rest. Omitted is up, +Y. No other layer reads it.
     */
    toward?: IAutoMovieVector3;

    /** Linear colour the layer shows at full weight. */
    color: IAutoMovieColor;

    /**
     * Roughness the layer shows at full weight, within [0, 1].
     *
     * @minimum 0
     * @maximum 1
     */
    roughness: number;

    /**
     * Size of the layer's patches in metres, finite and above zero. A layer on
     * edges fades out at this distance from them.
     *
     * @exclusiveMinimum 0
     */
    width: number;

    /**
     * How much of its place the layer covers, within (0, 1]: one reaches its
     * outer limit, smaller values keep it to the very edge, to what looks straight
     * along `toward`, or to the peaks of the noise.
     *
     * @exclusiveMinimum 0
     * @maximum 1
     */
    amount: number;

    /**
     * Octaves of the noise that breaks the layer up: more of them, or a gain
     * nearer to one, fray its edge like rust, and a single one leaves it as smooth
     * as damp. Layers of one `layer` number break up in the same places. Absent,
     * four octaves of stream 1, each of twice the frequency and half the amplitude
     * of the one before.
     */
    noise?: IAutoMovieProceduralPattern.IFractal;
  }
}
