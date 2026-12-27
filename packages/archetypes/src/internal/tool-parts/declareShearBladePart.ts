import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeShear } from "../../models/props/tool/AutoMovieArchetypeShear";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { shearHalf } from "./shearHalf";

/** One half of a pair of shears by itself, whose port `base` is the pivot. */
export function declareShearBladePart(
  params: AutoMovieArchetypeShear.IBladeParams,
): IAutoMoviePartAssembly {
  const { pieces, sites, mount } = shearHalf(params);
  return declareObjectPart({
    pieces,
    sites,
    ports: { pivot: {}, handleMount: { at: mount } },
  });
}
