import type { IBoneTree } from "../part-templates/IBoneTree";
import { tinted } from "../part-templates/tinted";
import type { IQuadrupedFitting } from "./IQuadrupedFitting";

/**
 * What an animal bears in one color, and its steel in another.
 *
 * @param fitting A solid of it with a color of its own keeps that.
 * @param color `#rrggbb`.
 * @param metal Color of what is made of steel; that of the rest when absent.
 */
export function tintedFitting(
  fitting: IQuadrupedFitting,
  color: string,
  metal?: string,
): IQuadrupedFitting {
  const painted = <Bone extends Pick<IBoneTree.IBone, "solids" | "solidGroups">>(
    bones: Readonly<Record<string, Bone>>,
  ): Record<string, Bone> =>
    Object.fromEntries(
      Object.entries(bones).map(([name, bone]) => [
        name,
        {
          ...bone,
          solids: tinted(bone.solids ?? {}, color, metal),
          ...(bone.solidGroups && {
            solidGroups: bone.solidGroups.map((group) => ({
              ...group,
              ...(group.solids && { solids: tinted(group.solids, color, metal) }),
              ...(group.atFirst && { atFirst: tinted(group.atFirst, color, metal) }),
              ...(group.even && { even: tinted(group.even, color, metal) }),
              ...(group.odd && { odd: tinted(group.odd, color, metal) }),
            })),
          }),
        },
      ]),
    );
  return {
    ...fitting,
    ...(fitting.on !== undefined ? { on: painted(fitting.on) } : {}),
    ...(fitting.bones !== undefined ? { bones: painted(fitting.bones) } : {}),
  };
}
