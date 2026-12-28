import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeShear } from "../../models/props/tool/AutoMovieArchetypeShear";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { fingerRing } from "./fingerRing";

/** An open ring for a finger, whose port `base` is the front of its rim. */
export function declareRingHandlePart(
  params: AutoMovieArchetypeShear.IRingHandleParams,
): IAutoMoviePartAssembly {
  const { piece, site }: ReturnType<typeof fingerRing> = fingerRing(params, [0, 0, 0]);
  const own: IObjectPart.IPiece = params.kg !== undefined ? { ...piece, kg: params.kg } : piece;
  return declareObjectPart({
    pieces: { ring: own },
    sites: { grip: site },
    ports: { mount: {} },
  });
}
