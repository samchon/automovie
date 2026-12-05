import type {
  IAutoMovieHumanFootPart,
  IAutoMovieHumanSectionSource,
  IAutoMovieHumanSiteControls,
  IAutoMovieHumanSourceDefinition,
  IAutoMovieHumanSourceRealization,
} from "@automovie/interface";

import { humanFootPartControls } from "../internal/foot/foot-part/humanFootPartControls";
import { humanFootPartCreate } from "../internal/foot/foot-part/humanFootPartCreate";
import { humanFootPartDefine } from "../internal/foot/foot-part/humanFootPartDefine";
import { humanFootPartSource } from "../internal/foot/foot-part/humanFootPartSource";

/**
 * One foot's body as a part lofted from its views (#3049): straight along the
 * foot's long axis on the floor, its sections the vertical planes square to
 * that axis, closed by a G2 dome at the heel (pternion) and at the forefoot's
 * distal cap past the metatarsal heads, which the toes merge onto and whose
 * skin between them is the webs' blends.
 *
 * Views. The top view (the sole's outline) gives each site's lateral and medial
 * edges; the side view the dorsum above and the plantar edge below. The axis
 * stands at the caller's height over the floor (a height inside every site's
 * box), so a site's lower edge is minus that height where the sole bears on the
 * floor and the sole stands on the floor by construction; the medial arch is
 * the plantar-medial quarter's own shoulder, a sourced departure, never a
 * lifted edge.
 *
 * Sites: the caller's laws by name at their shares of the foot's length from
 * pternion (the heel's breadth, the ankle's front under the malleoli, the
 * instep, the ball at the metatarsal heads with the foot's breadth, the
 * forefoot's end), each with its box and its owner (a tape where one is an
 * input, a sourced shoulder elsewhere). The shank's walk merges onto this part
 * from above (the leg is the part, the foot the host).
 */
export namespace AutoMovieHumanFootPart {
  /**
   * Build and loft the foot.
   *
   * @param input The heel, the axis, the length, the poles and the sites.
   * @returns The part, its loft and the diagnostics.
   */
  export function create(
    input: IAutoMovieHumanFootPart.IInput,
  ): IAutoMovieHumanSourceRealization {
    return humanFootPartCreate(input);
  }

  /**
   * Prepare the final original part; preserve every unmodified edge function
   * when dorsal-only stations are added. The optional base must be the
   * unmodified preparation of this same input.
   *
   * @evidence contracts/common.md#principled-implementation Replaces only front.positive on the original prepared part; emission stations union the old layers and dorsal knots without resampling any other original.
   * @evidence contracts/common.md#clear-and-simple-design One final part and its matching canonical-axis view serve parent readings, metrics and lofting.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts Does not add global sites, rerun lateral/medial interpolation or use a mesh to infer the replacement.
   * @evidence contracts/common.md#meaningful-documentation States same-input base ownership and the distinction between edge source knots and emission stations.
   * @evidence contracts/performance.md#efficient-algorithms Performs one shared definition preparation unless supplied, then O(n log n) finite station union and view unit conversion.
   * @evidence contracts/performance.md#reuse-equivalent-work Reuses the same-input base when the dorsal author already needed it; the returned final preparation owns subsequent source reads and loft.
   * @evidence contracts/performance.md#bound-retention-and-release-resources Returns call-owned final records and borrows unchanged edge objects from the same original definition; no persistent cache exists.
   */
  export function define(
    input: IAutoMovieHumanFootPart.IInput,
    base?: IAutoMovieHumanSourceDefinition,
  ): IAutoMovieHumanSourceDefinition {
    return humanFootPartDefine(input, base);
  }

  /**
   * Author the shared local scalar/section/frame declaration directly. Dorsal
   * replacement preserves the original side/plantar/fullness objects and their
   * parameter; station union affects only observation density. No completed
   * foot or raw surface supplies the toe boundary.
   */
  export function controls(
    input: IAutoMovieHumanFootPart.IInput,
    base?: IAutoMovieHumanSiteControls.IOutput,
  ): IAutoMovieHumanSiteControls.IOutput {
    return humanFootPartControls(input, base);
  }

  /**
   * The base site declaration. define owns the final optional dorsal
   * replacement while preserving these complete independent side and plantar
   * sources.
   *
   * @evidence contracts/common.md#principled-implementation Converts the actual foot's fixed floor frame, named edge laws, jets, ranges and closing planes into its single production source declaration.
   * @evidence contracts/common.md#clear-and-simple-design Separates the existing declaration from realization so input dimensions can read the same source.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts Does not sample a section, rebuild a curve from skin or invent an observational geometry path.
   * @evidence contracts/common.md#meaningful-documentation States the shared declaration boundary and the left/right chart conversion.
   * @evidence contracts/performance.md#efficient-algorithms Copies n sites in O(n) time and space without solving fullness or lofting.
   * @evidence contracts/performance.md#reuse-equivalent-work Construction and source-dimension queries consume this identical owner.
   * @evidence contracts/performance.md#bound-retention-and-release-resources The caller owns returned arrays; no cache, sampler or realized surface is retained.
   */
  export function source(
    input: IAutoMovieHumanFootPart.IInput,
  ): IAutoMovieHumanSectionSource {
    return humanFootPartSource(input);
  }
}
