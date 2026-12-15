import type {
  IAutoMovieGeometryError,
  IAutoMovieHumanEar,
  IAutoMovieHumanHeadComposer,
  IAutoMovieHumanHeadLayout,
  IAutoMovieHumanPair,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanHeadComposerCompose } from "../../../internal/head/head-composer/humanHeadComposerCompose";
import { humanHeadComposerDefine } from "../../../internal/head/head-composer/humanHeadComposerDefine";
import { humanHeadComposerPrepare } from "../../../internal/head/head-composer/humanHeadComposerPrepare";

/**
 * The head subtree's parts placed: the head mass authored from its views
 * (`AutoMovieHumanHeadMassPart`), and every face part drawn from its own
 * (`AutoMovieHumanHeadFeatures` and kin), each in the anatomical frame its own
 * generating curves define. The joins are not made here: the construction tree
 * (`AutoMovieHumanHeadTree`) names each merge and diff, and the engine realizes
 * them (`realizeConstruction`). A join's search may locate an
 * intersection, but cannot move a whole anatomical part or redefine an
 * independently supplied distance.
 */
export namespace AutoMovieHumanHeadComposer {
  /**
   * Prepare the canonical mass and neck before any regional source is
   * requested.
   */
  export function prepare(
    skeleton: IAutoMovieHumanHeadLayout,
    ears: IAutoMovieHumanPair<IAutoMovieHumanEar>,
    neckBase?: number,
    places?: IAutoMovieHumanHeadComposer.IPlaces,
  ): IAutoMovieResult<IAutoMovieHumanHeadComposer.IBase, IAutoMovieGeometryError, null> {
    return humanHeadComposerPrepare(skeleton, ears, neckBase, places);
  }

  /**
   * Author actual regional originals and collect every Dome before lofting.
   */
  export function define(
    base: IAutoMovieHumanHeadComposer.IBase,
    ears: IAutoMovieHumanPair<IAutoMovieHumanEar>,
    places?: IAutoMovieHumanHeadComposer.IPlaces,
  ): IAutoMovieHumanHeadComposer.IDefinition {
    return humanHeadComposerDefine(base, ears, places);
  }

  /**
   * Compose the head.
   *
   * @param skeleton The landmark skeleton, the vault exponent solved.
   * @param ears The two auricles' inputs, world mm.
   * @param neckBase The original neck scaffold's bottom mean, calibration mm,
   *   locating an internal body overlap; absent, the layout's top mean. This is
   *   not a named base-tape point.
   * @param places Heights the published laws give, calibration mm; absent, the
   *   skeleton's own.
   */
  export function compose(
    skeleton: IAutoMovieHumanHeadLayout,
    ears: IAutoMovieHumanPair<IAutoMovieHumanEar>,
    neckBase?: number,
    places?: IAutoMovieHumanHeadComposer.IPlaces,
    prepared?: IAutoMovieHumanHeadComposer.IBase,
    originals?: IAutoMovieHumanHeadComposer.IDefinition,
  ): IAutoMovieResult<IAutoMovieHumanHeadComposer.IOutput, IAutoMovieGeometryError, null> {
    return humanHeadComposerCompose(
      skeleton,
      ears,
      neckBase,
      places,
      prepared,
      originals,
    );
  }
}
