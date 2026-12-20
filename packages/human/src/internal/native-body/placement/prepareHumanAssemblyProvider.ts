import type { IHumanAuricleParams } from "../../head/auricle/IHumanAuricleParams";
import { buildHumanAuricleFamily } from "../../head/auricle/buildHumanAuricleFamily";
import { realizeHumanMouthPieces } from "../../head/mouth-construction/realizeHumanMouthPieces";
import { digestSkinArgument } from "../../skin-rig/archive/digestSkinArgument";
import type { IHumanConstructionTopology } from "../body-construction/IHumanConstructionTopology";
import { buildHumanBodyConstruction } from "../body-construction/buildHumanBodyConstruction";
import type { IHumanBodyConstructionParams } from "../construction-params/IHumanBodyConstructionParams";
import type { IHumanAssemblyProvider } from "./IHumanAssemblyProvider";
import type { IHumanAssemblySource } from "./IHumanAssemblySource";
import { prepareHumanAssembly } from "./prepareHumanAssembly";
import { readHumanFaceLandmarks } from "./readHumanFaceLandmarks";

/** Keep construction and posed port placement on the same nasal rails. */
export function prepareHumanAssemblyProvider(
  source: IHumanAssemblySource | IHumanAssemblySource<IHumanAuricleParams>,
  stations: Omit<IHumanConstructionTopology, "noseRailsMm">,
  params: IHumanBodyConstructionParams,
): IHumanAssemblyProvider {
  const topology: IHumanConstructionTopology = {
    ...stations,
    noseRailsMm: source.noseRailsMm,
  };
  // The superior relief evaluates sin and tanh. Node and Chromium can
  // disagree in their final bits, so key the authored controls that
  // determine this loft, including each relief grid and the pole law.
  const { reference } = source;
  const { ear } = reference.body;
  const body = {
    ...reference.body,
    ear: "conchaFloor" in ear ? buildHumanAuricleFamily(ear) : ear,
  };
  let digest: string | undefined;
  return {
    ...prepareHumanAssembly({ ...source, reference: { ...reference, body } }),
    topology,
    // Capture the supplied frame map as ordered entries. JSON would discard
    // its contents. The wire spec keys the effective construction settings.
    sourceDigest(): string {
      digest ??= digestSkinArgument({
        ...source,
        reference: { ...source.reference, reference: [...source.reference.reference] },
        topology,
      });
      return digest;
    },
    params,
    construct: buildHumanBodyConstruction,
    mouthPieces: realizeHumanMouthPieces,
    faceLandmarks: readHumanFaceLandmarks,
  };
}
