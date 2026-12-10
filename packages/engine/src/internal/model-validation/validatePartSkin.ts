import type {
  IAutoMovieMeshPartSkin,
  IAutoMovieModelPart,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

/**
 * Admit a part skin's references within its model: the skinned part attaches
 * to no bone, and every joint names, once, a rigid sibling part, one whose
 * geometry binds through no skin of its own. A joint's model-space placement
 * is then its own transform chain, so `P(t)·P(rest)⁻¹` is the rigid motion
 * the skin blends.
 *
 * The four-influence packing is `validateMesh`'s.
 *
 * @param part The part whose mesh carries the part skin.
 * @param skin That mesh's part skin.
 * @param parts The model's parts, in authored order.
 * @param path The caller-relative path of the part, such as
 *   `$input.parts[3]`.
 * @param collector The caller's collector; each fault is appended at the
 *   offending field.
 */
export function validatePartSkin(
  part: IAutoMovieModelPart,
  skin: IAutoMovieMeshPartSkin,
  parts: readonly IAutoMovieModelPart[],
  path: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  if (part.attachedBone !== null)
    collector.push(
      "type",
      `${path}.attachedBone`,
      "a part-skinned part follows its joint parts and attaches to no bone",
      part.attachedBone,
    );
  const byId: Map<string, IAutoMovieModelPart> = new Map(
    parts.map((p: IAutoMovieModelPart): [string, IAutoMovieModelPart] => [
      p.id,
      p,
    ]),
  );
  const seen: Set<string> = new Set<string>();
  skin.joints.forEach((joint: string, i: number): void => {
    const jp: string = `${path}.geometry.mesh.partSkin.joints[${i}]`;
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
      (target.geometry.mesh.skin !== null ||
        target.geometry.mesh.partSkin !== undefined)
    )
      collector.push(
        "type",
        jp,
        `skin joint part "${joint}" deforms by its own skin; a joint part must be rigid`,
        joint,
      );
  });
}
