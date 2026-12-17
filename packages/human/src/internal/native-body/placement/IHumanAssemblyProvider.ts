import type { realizeHumanMouthPieces } from "../../head/mouth-construction/realizeHumanMouthPieces";
import type { IHumanConstructionTopology } from "../body-construction/IHumanConstructionTopology";
import type { buildHumanBodyConstruction } from "../body-construction/buildHumanBodyConstruction";
import type { IHumanBodyConstructionParams } from "../construction-params/IHumanBodyConstructionParams";
import type { IHumanBodyAssembly } from "./IHumanBodyAssembly";
import type { readHumanFaceLandmarks } from "./readHumanFaceLandmarks";

/** One prepared source and its defaults. Archive calls supply their serialized parameters. */
export interface IHumanAssemblyProvider extends IHumanBodyAssembly {
  /** Identity of the immutable source, reference frames and construction topology. */
  readonly sourceDigest: () => string;
  readonly topology: IHumanConstructionTopology;
  readonly params: IHumanBodyConstructionParams;
  readonly construct: typeof buildHumanBodyConstruction;
  readonly mouthPieces: typeof realizeHumanMouthPieces;
  readonly faceLandmarks: typeof readHumanFaceLandmarks;
}
