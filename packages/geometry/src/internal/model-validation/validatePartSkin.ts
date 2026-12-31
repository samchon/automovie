import type {
  IAutoMovieMeshSkin,
  IAutoMovieModelPart,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IViolationAppendRotationSink } from "../validation-diagnostics/IViolationAppendRotationSink";
import { validateTransformScalars } from "./validateTransformScalars";

/**
 * Admit the references of a part skin, one that has `binds`, within its model: the
 * skinned part attaches to no bone, every joint names, once, a rigid sibling part, one
 * whose geometry binds through no skin of its own, and each joint has one invertible
 * bind, a unit rotation and a positive scale. A joint's model-space placement is then
 * its own transform chain, so `P(t)·B⁻¹` is the rigid motion the skin blends. What only
 * a skeleton can give is told where it is stated.
 *
 * The four-influence packing is `validateMesh`'s.
 *
 * @param part The part whose mesh carries the part skin.
 * @param skin That mesh's part skin.
 * @param binds The placement at rest of each joint of the skin.
 * @param parts The model's parts, in authored order.
 * @param path The caller-relative path of the part, such as
 *   `$input.parts[3]`.
 * @param collector The caller's collector; each fault is appended at the
 *   offending field.
 */
export function validatePartSkin(
  part: IAutoMovieModelPart,
  skin: IAutoMovieMeshSkin,
  binds: readonly IAutoMovieTransform[],
  parts: readonly IAutoMovieModelPart[],
  path: string,
  collector: IViolationAppendRotationSink,
  partsById?: ReadonlyMap<string, IAutoMovieModelPart>,
): void {
  const skinPath: string = `${path}.geometry.mesh.skin`;
  if (binds.length !== skin.joints.length)
    collector.push(
      "type",
      `${skinPath}.binds`,
      `a part skin needs one bind per joint (${skin.joints.length}), but has ${binds.length}`,
      binds.length,
    );
  binds.forEach((bind: IAutoMovieTransform, i: number): void =>
    validateTransformScalars({
      transform: bind,
      path: `${skinPath}.binds[${i}]`,
      label: "part skin bind",
      collector,
    }),
  );
  for (const key of ["strain", "correctives"] as const)
    if (skin[key] !== undefined)
      collector.push(
        "type",
        `${skinPath}.${key}`,
        `a skin over the parts of its model has no skeleton for its ${key}`,
        skin[key],
      );
  if (part.attachedBone !== null)
    collector.push(
      "type",
      `${path}.attachedBone`,
      "a part-skinned part follows its joint parts and attaches to no bone",
      part.attachedBone,
    );
  const byId: ReadonlyMap<string, IAutoMovieModelPart> =
    partsById ??
    new Map(
      parts.map((p: IAutoMovieModelPart): [string, IAutoMovieModelPart] => [
        p.id,
        p,
      ]),
    );
  const seen: Set<string> = new Set<string>();
  skin.joints.forEach((joint: string, i: number): void => {
    const jp: string = `${skinPath}.joints[${i}]`;
    const target: IAutoMovieModelPart | undefined = byId.get(joint);
    if (seen.has(joint))
      collector.push(
        "type",
        jp,
        `skin joint part "${joint}" is duplicated`,
        joint,
      );
    seen.add(joint);
    if (target === undefined)
      collector.push(
        "type",
        jp,
        `skin joint part "${joint}" is not a part of this model`,
        joint,
      );
    else if (target === part)
      collector.push(
        "type",
        jp,
        `skin joint part "${joint}" is the skinned part itself`,
        joint,
      );
    else if (
      target.geometry.type === "mesh" &&
      target.geometry.mesh.skin !== null
    )
      collector.push(
        "type",
        jp,
        `skin joint part "${joint}" deforms by its own skin; a joint part must be rigid`,
        joint,
      );
  });
}
