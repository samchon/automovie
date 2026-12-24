import { AutoMovieGeometryText } from "@automovie/geometry";
import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import { ImportFault } from "../../fault/ImportFault";
import { takePart } from "../../fault/takePart";
import { integerIndex } from "../properties/integerIndex";
import { object } from "../properties/object";
import { HUMANOID_BONES } from "./HUMANOID_BONES";
import type { IHumanoidSlot } from "./IHumanoidSlot";

/**
 * Reads the `humanoid.humanBones` member that `VRMC_vrm` and
 * `VRMC_vrm_animation` share, in code-unit order of the bone names.
 *
 * A bone that VRM does not define, or one without a node, is left out with a
 * finding.
 */
export function readVrmHumanBones(
  extension: Record<string, unknown>,
  name: "VRMC_vrm" | "VRMC_vrm_animation",
  nodeCount: number,
  findings: IAutoMovieGltfInspection.IFinding[],
): IHumanoidSlot[] {
  const path: string = `extensions.${name}.humanoid`;
  return Object.entries(
    takePart(
      findings,
      (): Record<string, unknown> =>
        object(object(extension.humanoid, path).humanBones, `${path}.humanBones`),
      {},
      "No bone was read.",
    ),
  )
    .sort(([left]: [string, unknown], [right]: [string, unknown]): number =>
      AutoMovieGeometryText.compareCodeUnits(left, right),
    )
    .flatMap(([bone, value]: [string, unknown]): IHumanoidSlot[] =>
      takePart(
        findings,
        (): IHumanoidSlot[] => {
          const place: string = `${path}.humanBones.${bone}`;
          if (Object.hasOwn(HUMANOID_BONES, bone) === false)
            throw new ImportFault(place, "VRM defines no such bone.");
          const { node }: Record<string, unknown> = object(value, place);
          integerIndex(node, nodeCount, `${place}.node`, true);
          return [{ bone: bone as AutoMovieHumanoidBone, node: node as number }];
        },
        [],
        "The bone was left out.",
      ),
    );
}
