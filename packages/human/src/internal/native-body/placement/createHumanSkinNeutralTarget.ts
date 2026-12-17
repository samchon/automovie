import type { AutoMovieMatrix3Tuple } from "@automovie/interface";

import { HUMAN_SEGMENT_FRAME_IDENTITY } from "../../kinematics/segment-frame/HUMAN_SEGMENT_FRAME_IDENTITY";
import type { IHumanNeutralThumbParams } from "../../limbs/neutral-thumb/IHumanNeutralThumbParams";
import { solveHumanNeutralThumbRotation } from "../../limbs/neutral-thumb/solveHumanNeutralThumbRotation";
import type { IHumanNeutralShoulderAssembly } from "../../trunk-connections/neutral-shoulder/IHumanNeutralShoulderAssembly";
import type { IHumanNeutralShoulderParams } from "../../trunk-connections/neutral-shoulder/IHumanNeutralShoulderParams";
import { computeHumanNeutralShoulderRotation } from "../../trunk-connections/neutral-shoulder/computeHumanNeutralShoulderRotation";
import type { IHumanPlacingTable } from "./IHumanPlacingTable";
import { createHumanNeutralTarget } from "./createHumanNeutralTarget";
import { resolveHumanPlacementFrame } from "./resolveHumanPlacementFrame";
import { resolveHumanPlacementPoint } from "./resolveHumanPlacementPoint";

/**
 * Resolve Neutral-0 skin clearance on demand for a single placed assembly.
 * The CMC and index ray use that assembly's segment-local landmarks in mm.
 * The shoulder clears the leg after returning its hip to identity. Both
 * rigid solves read the same unmodified skin, independently of query order.
 */
export function createHumanSkinNeutralTarget(
  built: IHumanNeutralShoulderAssembly,
  table: IHumanPlacingTable,
  bound: readonly string[],
  layerMm: number,
  thumb: IHumanNeutralThumbParams,
  shoulder: IHumanNeutralShoulderParams,
): (name: string) => AutoMovieMatrix3Tuple {
  function adduct(): AutoMovieMatrix3Tuple {
    type Digit = IHumanNeutralShoulderAssembly["digits"][number];
    const digit: Digit | undefined = built.digits.find(
      (item: Digit): boolean =>
        item.limb === "arm" && item.family.name === thumb.thumbDigitName,
    );
    if (!digit)
      throw new Error("assembly has no thumb digit " + thumb.thumbDigitName);
    return solveHumanNeutralThumbRotation({
      thumbFamily: digit.family,
      handFamily: built.body.hand,
      handFrame: resolveHumanPlacementFrame(thumb.handFrameName, built.frames),
      thumbFrame: resolveHumanPlacementFrame(thumb.thumbFrameName, built.frames),
      landmarks: {
        cmcOrigin: resolveHumanPlacementPoint(table, "thumb1", built.frames),
        mcpOrigin: resolveHumanPlacementPoint(table, "thumb2", built.frames),
        handOrigin: resolveHumanPlacementPoint(table, "hand", built.frames),
        indexMcpOrigin: resolveHumanPlacementPoint(
          table,
          "index1",
          built.frames,
        ),
      },
      layerPitchMm: layerMm,
      params: thumb,
    });
  }
  return createHumanNeutralTarget(
    table.chain,
    bound,
    new Map<string, () => AutoMovieMatrix3Tuple>([
      [thumb.thumbFrameName, adduct],
      [
        "humerus",
        (): AutoMovieMatrix3Tuple =>
          computeHumanNeutralShoulderRotation(
            built,
            HUMAN_SEGMENT_FRAME_IDENTITY,
            layerMm,
            shoulder,
          ),
      ],
    ]),
  );
}
