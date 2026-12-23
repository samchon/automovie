import {
  AutoMovieSkinJoint,
  IAutoMovieMeshSkin,
  IAutoMovieSkinRollHelper,
  type IAutoMovieViolationAppendRangeSink,
} from "@automovie/interface";

import { validateBufferLength } from "./validateBufferLength";
import { validateSkinCorrectives } from "./validateSkinCorrectives";
import { validateSkinInfluences } from "./validateSkinInfluences";

/**
 * Require declared unique joints (humanoid bones, declared roll helpers or
 * skeleton helpers), optional strain or correctives, and the influence
 * packing `validateSkinInfluences` judges.
 *
 * J joints and I influences are scanned linearly; one joint seen set shares
 * duplicate lookup for this skin, and current buffers are not cached.
 */
export function validateMeshSkin(
  skin: IAutoMovieMeshSkin,
  vertexCount: number,
  path: string,
  boneNames: ReadonlySet<string>,
  collector: IAutoMovieViolationAppendRangeSink,
  skeletonHelperNames: ReadonlySet<string> = new Set<string>(),
): void {
  const stride: number = skin.influences ?? 4;
  const countable: boolean = Number.isInteger(stride) && stride > 0;
  if (!countable)
    collector.push(
      "range",
      `${path}.influences`,
      `skin influences per vertex must be a positive integer, but was ${stride}`,
      stride,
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
  const helperNames: Set<string> = new Set<string>();
  const helpers: readonly IAutoMovieSkinRollHelper[] = skin.rollHelpers ?? [];
  for (let i: number = 0; i < helpers.length; ++i) {
    const helper: IAutoMovieSkinRollHelper = helpers[i]!;
    const hp: string = `${path}.rollHelpers[${i}]`;
    if (boneNames.has(helper.name))
      collector.push(
        "type",
        `${hp}.name`,
        `roll helper "${helper.name}" collides with a skeleton bone`,
        helper.name,
      );
    if (skeletonHelperNames.has(helper.name))
      collector.push(
        "type",
        `${hp}.name`,
        `roll helper "${helper.name}" collides with a skeleton helper`,
        helper.name,
      );
    if (helperNames.has(helper.name))
      collector.push(
        "type",
        `${hp}.name`,
        `roll helper "${helper.name}" is duplicated`,
        helper.name,
      );
    helperNames.add(helper.name);
    if (!boneNames.has(helper.parent))
      collector.push(
        "type",
        `${hp}.parent`,
        `roll helper parent "${helper.parent}" is not a bone of this model's skeleton`,
        helper.parent,
      );
    if (!boneNames.has(helper.source))
      collector.push(
        "type",
        `${hp}.source`,
        `roll helper source "${helper.source}" is not a bone of this model's skeleton`,
        helper.source,
      );
    collector.range(`${hp}.weight`, helper.weight, -1, 1, "roll helper weight");
  }
  if (skin.correctives !== undefined)
    validateSkinCorrectives(
      skin.correctives,
      vertexCount,
      `${path}.correctives`,
      boneNames,
      new Set([...boneNames, ...helperNames, ...skeletonHelperNames]),
      collector,
    );
  if (skin.correctives !== undefined && skin.strain !== undefined)
    collector.push(
      "type",
      `${path}.correctives`,
      "a skin takes either strain or correctives",
      skin.strain,
    );

  const seen: Set<string> = new Set<string>();
  for (let i: number = 0; i < skin.joints.length; ++i) {
    const joint: AutoMovieSkinJoint = skin.joints[i]!;
    if (
      !boneNames.has(joint) &&
      !helperNames.has(joint) &&
      !skeletonHelperNames.has(joint)
    )
      collector.push(
        "type",
        `${path}.joints[${i}]`,
        `skin joint "${joint}" is not a bone of this model's skeleton`,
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

  if (countable)
    validateSkinInfluences(
      skin,
      skin.joints.length,
      vertexCount,
      path,
      collector,
      stride,
    );
}
