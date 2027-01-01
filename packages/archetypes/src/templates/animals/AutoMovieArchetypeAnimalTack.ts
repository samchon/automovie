import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { declareQuadrupedEquipmentPart } from "../../internal/templates/fauna/animal-parts/declareQuadrupedEquipmentPart";
import { declareQuadrupedLeadPart } from "../../internal/templates/fauna/animal-parts/declareQuadrupedLeadPart";
import { declareHalterPart } from "../../internal/templates/equid/animal-parts/declareHalterPart";
import { declareHobblePart } from "../../internal/templates/equid/animal-parts/declareHobblePart";
import { declarePackLoadPart } from "../../internal/templates/pack-load/declarePackLoadPart";
import type { AutoMovieArchetypeQuadrupedEquipment } from "./AutoMovieArchetypeQuadrupedEquipment";
import type { AutoMovieArchetypeQuadrupedLead } from "./AutoMovieArchetypeQuadrupedLead";
import type { AutoMovieArchetypeHalter } from "./AutoMovieArchetypeHalter";
import type { AutoMovieArchetypeHobble } from "./AutoMovieArchetypeHobble";
import type { AutoMovieArchetypePackLoad } from "./AutoMovieArchetypePackLoad";

/** Equipment that can be mounted on an animal or used on its own. */
export namespace AutoMovieArchetypeAnimalTack {
  /** Declare yoke or pack equipment before fitting it. */
  export function equipment(params?: AutoMovieArchetypeQuadrupedEquipment.IPartParams): IAutoMoviePartAssembly {
    return declareQuadrupedEquipmentPart(params);
  }

  /** Declare a lead with its own length and fittings. */
  export function lead(params?: AutoMovieArchetypeQuadrupedLead.IPartParams): IAutoMoviePartAssembly {
    return declareQuadrupedLeadPart(params);
  }

  /** Declare the headgear before locating it on the wearer. */
  export function halter(params?: AutoMovieArchetypeHalter.IPartParams): IAutoMoviePartAssembly {
    return declareHalterPart(params);
  }

  /** Keep the two cuffs and their connecting strap together. */
  export function hobble(params?: AutoMovieArchetypeHobble.IPartParams): IAutoMoviePartAssembly {
    return declareHobblePart(params);
  }

  /** Declare the pair of boxes, allowing either side to be omitted. */
  export function packLoad(params?: AutoMovieArchetypePackLoad.IPartParams): IAutoMoviePartAssembly {
    return declarePackLoadPart(params);
  }
}
