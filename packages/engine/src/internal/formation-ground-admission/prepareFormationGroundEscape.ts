import { IAutoMovieSpace, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineSpace } from "../../space/AutoMovieEngineSpace";
import { FORMATION_GROUND_SINK_TOLERANCE_METRES } from "./FORMATION_GROUND_SINK_TOLERANCE_METRES";
import type { IFormationCarry } from "../validation-shared/IFormationCarry";

/**
 * Query heightAt and return a void or a sink beyond1mm, otherwise null.
 *
 * The height owner decides authored support and this helper owns the sinking
 * policy.
 *
 * Standing above support is allowed; a scalar query does not prove whole-body
 * contact.
 *
 * Carried null means void and a numeric carried height identifies sinking.
 *
 * Cost follows heightAt's surface/ring/lattice queries; local arithmetic is
 * constant.
 *
 * All measured members share the canonical height query rather than another
 * polygon classifier.
 *
 * Only a small fault description returns; space and point references are not
 * retained.
 */
export function prepareFormationGroundEscape(
  space: IAutoMovieSpace,
): (place: IAutoMovieVector3) => IFormationCarry | null {
  const height = AutoMovieEngineSpace.prepareHeightAt(space);
  return (place): IFormationCarry | null => {
    const carried = height(place.x, place.z);
    if (carried === null) return { carried: null };
    return place.y < carried - FORMATION_GROUND_SINK_TOLERANCE_METRES
      ? { carried }
      : null;
  };
}
