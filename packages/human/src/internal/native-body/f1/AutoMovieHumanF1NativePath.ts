import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieViewAxis,
} from "@automovie/interface";

import type { AutoMovieHumanMaterialPath } from "../../../generation/body/surface/AutoMovieHumanMaterialPath";
import type { IAutoMovieHumanF1Placement } from "../f1-contracts/IAutoMovieHumanF1Placement";
import { humanF1NativePathTrunk } from "../f1-native-path/humanF1NativePathTrunk";
import { humanF1NativePathUnchanged } from "../f1-native-path/humanF1NativePathUnchanged";
import { mapHumanMaterialAxis } from "../native-scaling/mapHumanMaterialAxis";

/**
 * How a person's segment lengths enter the native path's families: through each family's path, never through its stations.
 *
 * The person's chain moves the joint centres (`AutoMovieHumanF1SegmentLengths.chain`) and the assembly places every path's centres on
 * it. A family then keeps the reference's knots, tips, relief windows, rails, sites and scale profiles as stations of one material
 * coordinate, and its path is the placed path read through the material map of its runs (`AutoMovieHumanMaterialPath`): the run
 * between two joint centres stretches with its bone and the next run translates. At f1's own lengths every map is the shared identity
 * and every path is the placed path object itself.
 */
export namespace AutoMovieHumanF1NativePath {
  /**
   * A family's path at the person in the reference's material stations.
   *
   * @param prior The reference family, whose path defines the material stations.
   * @param placed The same family placed on the person's chain: its centres at the person, its turns' half lengths keeping their set-backs.
   * @param hold The root its host owns (`AutoMovieHumanMaterialPath.IHold`); absent, the first run stretches from its first centre.
   */
  export function create(
    prior: IAutoMovieHumanConicLoft.IFamily,
    placed: IAutoMovieHumanConicLoft.IFamily,
    hold?: AutoMovieHumanMaterialPath.IHold,
  ): IAutoMovieViewAxis.IAxis {
    return mapHumanMaterialAxis(prior, placed, hold);
  }

  /**
   * Whether a family's runs at the person are the reference's, number for number: its path is then the placed path itself.
   */
  export function unchanged(
    prior: IAutoMovieHumanConicLoft.IFamily,
    placed: IAutoMovieHumanConicLoft.IFamily,
  ): boolean {
    return humanF1NativePathUnchanged(prior, placed);
  }

  /**
   * The trunk's path at the person in f1's material stations: the placed straight path read through the trunk's own map
   * (`AutoMovieHumanF1TrunkLength.map`), which stretches the trunk between the hip centres and suprasternale as its landmarks covary, the
   * neck from suprasternale to the side of the head's underside, and translates the head above it. The neck's oblique top is the trunk's
   * reliefs (`AutoMovieHumanF1TrunkLength.reliefs`).
   *
   * @param placed The trunk family placed on the person's chain.
   * @param frames The person's segment frames.
   * @returns The path in material stations; the placed path itself at f1's trunk.
   */
  export function trunk(
    placed: IAutoMovieHumanConicLoft.IFamily,
    frames: IAutoMovieHumanF1Placement.IFrames,
  ): IAutoMovieViewAxis.IAxis {
    return humanF1NativePathTrunk(placed, frames);
  }
}
