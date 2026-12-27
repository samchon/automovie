import type { IAutoMovieHumanPreparedSkin } from "@automovie/interface";

import type { IHumanHairBody } from "../hair-style/IHumanHairBody";
import { prepareHumanHairBody } from "../hair-style/prepareHumanHairBody";
import type { IHumanHairCranium } from "../hair-surface/IHumanHairCranium";
import { prepareHumanHairCranium } from "../hair-surface/prepareHumanHairCranium";
import type { IHumanHairPreparedSurface } from "./IHumanHairPreparedSurface";
import type { IHumanHairShell } from "./IHumanHairShell";
import type { IHumanHairlineSkin } from "./IHumanHairlineSkin";
import { prepareHumanHairShell } from "./prepareHumanHairShell";

/**
 * Precompute the immutable head shell and upper-body collision tables for one skin.
 *
 * Indexes the cranium once, builds the spherical head shell and torso maps, and drops
 * the temporary cranial BVH so callers switching cuts on the same skin reuse only the
 * compact clearance tables.
 *
 * @param skin Immutable prepared rest body in figure metres.
 */
export function prepareHumanHairSurface(
  skin: IHumanHairlineSkin & Pick<IAutoMovieHumanPreparedSkin, "restBones">,
): IHumanHairPreparedSurface {
  const cranium: IHumanHairCranium = prepareHumanHairCranium(skin);
  const shell: IHumanHairShell = prepareHumanHairShell(cranium);
  const body: IHumanHairBody = prepareHumanHairBody(
    skin,
    cranium.centre,
    cranium.neck,
  );
  return {
    centre: cranium.centre,
    height: cranium.height,
    neck: cranium.neck,
    shell,
    body,
  };
}
