import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeGardenTool } from "../../models/props/tool/AutoMovieArchetypeGardenTool";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { declareHandTrowelPart } from "./declareHandTrowelPart";
import { declarePruningShearsPart } from "./declarePruningShearsPart";
import { nurseryPot } from "./nurseryPot";
import { rootedShoot } from "./rootedShoot";

/** The garden tool or the plant of the asked kind. */
export function declareGardenToolPart(
  params: AutoMovieArchetypeGardenTool.IPartParams,
  reference: typeof AutoMovieArchetypeGardenTool.REFERENCE,
  forms: AutoMovieArchetypeGardenTool.IForms,
): IAutoMoviePartAssembly {
  switch (params.kind) {
    case undefined:
    case "handTrowel":
      return declareHandTrowelPart(params, reference.handTrowel, forms.handTrowel);
    case "pruningShears":
      return declarePruningShearsPart(params, reference.pruningShears, forms.pruningShears);
    case "nurseryPot": {
      const { size, kg } = ownSizes(reference.nurseryPot, params);
      const { pieces, sites, room } = nurseryPot(size, forms.nurseryPot.rim);
      return declareObjectPart({
        kg,
        pieces,
        sites: {
          ...sites,
          potInside: {
            at: [0, room.floor, 0],
            surface: { type: "round", radius: room.bottomRadius },
            height: difference<string>(size.potHeight, room.floor),
            matter: "plastic",
          },
        },
      });
    }
    case "seedling": {
      const { size, kg } = ownSizes(reference.seedling, params);
      const pot = nurseryPot(size, forms.seedling.rim);
      const shoot = rootedShoot(pot.room, size, forms.seedling);
      return declareObjectPart({
        kg,
        pieces: { ...pot.pieces, ...shoot.pieces },
        sites: { ...pot.sites, ...shoot.sites },
      });
    }
    case "seedlingPlug": {
      const { size, kg } = ownSizes(reference.seedlingPlug, params);
      const { rootHeight } = size;
      const soil = {
        floor: 0,
        top: rootHeight,
        bottomRadius: scaled<string>(0.5, size.rootBottomDiameter),
        topRadius: scaled<string>(0.5, size.rootTopDiameter),
      };
      const { pieces, sites } = rootedShoot(soil, size, forms.seedlingPlug);
      return declareObjectPart({
        kg,
        pieces,
        sites: {
          ...sites,
          rootGrip: bodyGrip(
            [0, scaled<string>(0.5, rootHeight), 0],
            "y-x",
            rootHeight,
            scaled<string>(0.5, sum<string>(soil.bottomRadius, soil.topRadius)),
            { matter: "foam" },
          ),
        },
      });
    }
  }
}
