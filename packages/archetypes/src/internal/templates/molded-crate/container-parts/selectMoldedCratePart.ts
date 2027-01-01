import type { AutoMovieArchetypeMoldedCrate } from "../../../../templates/props/AutoMovieArchetypeMoldedCrate";
import type { IAutoMoviePartAssembly } from "@automovie/interface";
import { SCENIC_CONTAINER_BANDS } from "../container-geometry/SCENIC_CONTAINER_BANDS";
import { declareMoldedCratePart } from "./declareMoldedCratePart";

export function selectMoldedCratePart(params: AutoMovieArchetypeMoldedCrate.IPartParams = {}): IAutoMoviePartAssembly {
  const { width, height, depth, mass } = SCENIC_CONTAINER_BANDS.moldedCrate;
  return declareMoldedCratePart(params, {
    width: width.value,
    height: height.value,
    depth: depth.value,
    mass: mass.value,
  });
}
