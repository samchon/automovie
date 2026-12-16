import { realizeHumanMouthPieces } from "../../head/mouth-construction/realizeHumanMouthPieces";
import type { IHumanConstructionTopology } from "../body-construction/IHumanConstructionTopology";
import { buildHumanBodyConstruction } from "../body-construction/buildHumanBodyConstruction";
import type { IHumanBodyConstructionParams } from "../construction-params/IHumanBodyConstructionParams";
import type { IHumanAssemblyProvider } from "./IHumanAssemblyProvider";
import type { IHumanAssemblySource } from "./IHumanAssemblySource";
import { prepareHumanAssembly } from "./prepareHumanAssembly";
import { readHumanFaceLandmarks } from "./readHumanFaceLandmarks";

/** Keep construction and posed port placement on the same nasal rails. */
export function prepareHumanAssemblyProvider(
  source: IHumanAssemblySource,
  stations: Omit<IHumanConstructionTopology, "noseRailsMm">,
  params: IHumanBodyConstructionParams,
): IHumanAssemblyProvider {
  return {
    ...prepareHumanAssembly(source),
    topology: { ...stations, noseRailsMm: source.noseRailsMm },
    params,
    construct: buildHumanBodyConstruction,
    mouthPieces: realizeHumanMouthPieces,
    faceLandmarks: readHumanFaceLandmarks,
  };
}
