import type { IAutoMovieMeshSkin } from "@automovie/interface";

import type { IViolationAppendRangeSink } from "../validation-diagnostics/IViolationAppendRangeSink";

import { validateBufferLength } from "./validateBufferLength";
import { validateSkinCorrectives } from "./validateSkinCorrectives";
import { validateSkinInfluences } from "./validateSkinInfluences";
import { validateSkinWidth } from "./validateSkinWidth";

/**
 * Require that the joints name links of the rig, each once, and check optional
 * strain and correctives and the influence packing `validateSkinInfluences` judges.
 *
 * J joints and I influences are scanned linearly; one joint seen set shares
 * duplicate lookup for this skin, and current buffers are not cached.
 */
export function validateMeshSkin(
  skin: IAutoMovieMeshSkin,
  vertexCount: number,
  path: string,
  boneNames: ReadonlySet<string>,
  collector: IViolationAppendRangeSink,
): void {
  const stride: number | null = validateSkinWidth(
    skin.influences,
    path,
    collector,
  );
  if (skin.strain !== undefined) {
    const { maximum, radii }: IAutoMovieMeshSkin.IStrain = skin.strain;
    collector.range(
      `${path}.strain.maximum`,
      maximum,
      1,
      Number.MAX_VALUE,
      "stretch ratio",
    );
    validateBufferLength(
      radii,
      skin.joints.length,
      `${path}.strain.radii`,
      "strain needs one radius per joint",
      collector,
    );
    for (let i: number = 0; i < radii.length; ++i)
      collector.range(`${path}.strain.radii[${i}]`, radii[i]!, 0, Number.MAX_VALUE, "radius");
  }
  if (skin.correctives !== undefined)
    validateSkinCorrectives(
      skin.correctives,
      vertexCount,
      `${path}.correctives`,
      boneNames,
      collector,
    );

  const seen: Set<string> = new Set<string>();
  for (let i: number = 0; i < skin.joints.length; ++i) {
    const joint: string = skin.joints[i]!;
    if (!boneNames.has(joint))
      collector.push(
        "type",
        `${path}.joints[${i}]`,
        `skin joint "${joint}" is not a link of this model's rig`,
        joint,
      );
    if (seen.has(joint))
      collector.push(
        "type",
        `${path}.joints[${i}]`,
        `skin joint "${joint}" is duplicated`,
        joint,
      );
    seen.add(joint);
  }

  if (stride !== null)
    validateSkinInfluences(
      skin,
      skin.joints.length,
      vertexCount,
      path,
      collector,
      stride,
    );
}
