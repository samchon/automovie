import type { IHumanDerivedSkinRig } from "../../skin-rig/IHumanDerivedSkinRig";
import type { IHumanJawRig } from "../../skin-rig/IHumanJawRig";
import type { IRegisteredHumanConstruction } from "../../skin-rig/IRegisteredHumanConstruction";
import type { IRegisteredHumanSkinRig } from "../../skin-rig/IRegisteredHumanSkinRig";
import { alignHumanSkinJoints } from "../../skin-rig/alignHumanSkinJoints";
import { deriveHumanJawRig } from "../../skin-rig/deriveHumanJawRig";
import { deriveHumanSkinSkeleton } from "../../skin-rig/deriveHumanSkinSkeleton";
import { registeredHumanSkinRig } from "../../skin-rig/registeredHumanSkinRig";
import { createHumanTubeConstruction } from "./createHumanTubeConstruction";

/**
 * The joints of a small registered body as `prepareHumanSkin` derives them,
 * without its skin.
 *
 * @param turnJaw What changes the jaw before the joints are derived.
 */
export function deriveHumanTubeRig(
  construction: IRegisteredHumanConstruction = createHumanTubeConstruction(),
  turnJaw: (jaw: IHumanJawRig) => IHumanJawRig = (jaw) => jaw,
): IHumanDerivedSkinRig {
  const { skeleton, bind, options } = construction;
  const registered: IRegisteredHumanSkinRig = registeredHumanSkinRig(skeleton, bind, "tube");
  const jaw: IHumanJawRig = deriveHumanJawRig(options.mouth, options.jaw, registered.jointPositions.get("jaw"));
  return alignHumanSkinJoints(
    deriveHumanSkinSkeleton(registered, construction, turnJaw(jaw), options.eyeTurn, options.jointRanges), registered,
  );
}
