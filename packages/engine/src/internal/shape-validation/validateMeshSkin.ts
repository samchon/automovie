import {
  AutoMovieSkinJoint,
  IAutoMovieMeshSkin,
  IAutoMovieSkinRollHelper,
  type IAutoMovieViolationAppendRangeSink,
} from "@automovie/interface";

import { validateBufferLength } from "./validateBufferLength";

/**
 * Require four references/weights per vertex, declared unique joints (humanoid
 * bones, declared roll helpers or skeleton helpers), dense bounded weights/references and weight
 * sums within 1e-6 of one.
 *
 * Shared length/range owners supply scalar diagnostics while this helper owns
 * skin packing.
 *
 * Zero-valued influences still require valid joint references; sparse holes are
 * diagnosed and excluded from sum evaluation.
 *
 * Four-influence layout and exact joint/reference/weight paths are stated.
 *
 * J joints and I influences are scanned linearly; each vertex checks four
 * values with bounded temporary slices.
 *
 * One joint seen set shares duplicate lookup for this skin; current buffers are
 * not cached.
 *
 * Seen/slice storage releases and the collector owns faults; no skeletal
 * renderer or buffer handle remains.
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
  if (stride !== 4 && stride !== 8)
    collector.push(
      "range",
      `${path}.influences`,
      `skin influences per vertex must be 4 or 8, but was ${stride}`,
      stride,
    );
  const slotCount: number = stride === 8 ? 8 : 4;
  const expectedInfluences: number = vertexCount * slotCount;
  if (skin.strain !== undefined) {
    const { maximum, radii }: IAutoMovieMeshSkin.IStrain = skin.strain;
    collector.range(`${path}.strain.maximum`, maximum, 1, Number.MAX_VALUE, "stretch ratio");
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
  validateBufferLength(
    skin.boneIndices,
    expectedInfluences,
    `${path}.boneIndices`,
    `boneIndices must contain ${slotCount} joint references per position vertex`,
    collector,
  );
  validateBufferLength(
    skin.weights,
    expectedInfluences,
    `${path}.weights`,
    `weights must contain ${slotCount} influence values per position vertex`,
    collector,
  );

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

  for (let i: number = 0; i < skin.boneIndices.length; ++i) {
    const index: number = skin.boneIndices[i]!;
    const valid: boolean =
      Number.isInteger(index) && index >= 0 && index < skin.joints.length;
    if (!valid)
      collector.push(
        "range",
        `${path}.boneIndices[${i}]`,
        `bone index must be an integer skin joint reference in [0, ${skin.joints.length - 1}], but was ${index}`,
        index,
      );
  }

  for (let i: number = 0; i < skin.weights.length; ++i)
    collector.range(`${path}.weights[${i}]`, skin.weights[i]!, 0, 1, "weight");

  for (let vertex: number = 0; vertex < vertexCount; ++vertex) {
    const offset: number = vertex * slotCount;
    const weights: number[] = skin.weights.slice(offset, offset + slotCount);
    if (weights.length === slotCount) {
      const sum: number = weights.reduce(
        (a: number, b: number): number => a + b,
        0,
      );
      if (Math.abs(sum - 1) > 1e-6)
        collector.push(
          "range",
          `${path}.weights[${offset}]`,
          `vertex ${vertex} skin weights must sum to 1, but summed to ${sum}`,
          weights,
        );
    }
  }
}
