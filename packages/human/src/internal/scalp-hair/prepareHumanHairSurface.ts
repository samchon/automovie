import type { IAutoMovieHumanHairDesign, IAutoMovieHumanPreparedSkin } from "@automovie/interface";

import type { IHumanHairBody } from "../hair-style/IHumanHairBody";
import type { IHumanHairGrowth } from "../hair-style/IHumanHairGrowth";
import { prepareHumanHairBody } from "../hair-style/prepareHumanHairBody";
import type { IHumanHairCranium } from "../hair-surface/IHumanHairCranium";
import { prepareHumanHairCranium } from "../hair-surface/prepareHumanHairCranium";
import type { IHumanHairPreparedSurface } from "./IHumanHairPreparedSurface";
import type { IHumanHairRoots } from "./IHumanHairRoots";
import type { IHumanHairShell } from "./IHumanHairShell";
import type { IHumanHairlineSkin } from "./IHumanHairlineSkin";
import { prepareHumanFollicles } from "./prepareHumanFollicles";
import { prepareHumanHairShell } from "./prepareHumanHairShell";

/**
 * Prepare the head shell and body clearance queries for one skin.
 *
 * Indexes the cranium once, builds the spherical head shell and drops the
 * temporary cranial BVH. Torso maps are built on first contact query. Cuts on this skin share the clearance tables and the
 * last planting while the density, seed and hairline agree.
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
  const { bodyMesh, coordinates, owners, restBones, model, mouth }: typeof skin = skin;
  const plant = prepareHumanFollicles(skin, cranium.centre, cranium.height);
  let last: {
    readonly roots: IHumanHairRoots;
    readonly count: number;
    readonly design: IAutoMovieHumanHairDesign;
    readonly draw: IHumanHairGrowth;
  } | undefined;
  return {
    ribbons(roots, count, design, points, length, helix, fibre, make) {
      if (last?.roots === roots && last.count === count && last.design === design)
        return last.draw(points, length, helix, fibre);
      return make((draw: IHumanHairGrowth): void => {
        last = { roots, count, design, draw };
      });
    },
    matches: (next: typeof skin): boolean =>
      next.bodyMesh === bodyMesh && next.restBones === restBones &&
      next.coordinates === coordinates && next.owners === owners &&
      next.model.rig === model.rig && next.mouth.menton === mouth.menton,
    plant(line, raised, density, seed) {
      const roots: IHumanHairRoots = plant(line, raised, density, seed);
      if (last?.roots !== roots) last = undefined;
      return roots;
    },
    centre: cranium.centre,
    height: cranium.height,
    neck: cranium.neck,
    shell,
    body,
  };
}
