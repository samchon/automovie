import type { IModelLoad } from "./IModelLoad";

/**
 * Weigh each part that is of another's material by that part's mass per volume.
 *
 * `mjCGeom::Compile` of MuJoCo `da8449a12f` (`src/user/user_objects.cc`) turns a
 * stated mass into the density `mass / GetVolume()` and weighs by density times
 * `GetVolume()`; here the other part's volume takes the place of its own in the
 * second step.
 *
 * @param loads The loads, their groups' masses and shares already divided.
 * @throws {Error} If the other part is none with a volume of its own, or takes
 *   its weight from a third.
 */
export function likenModelLoads(
  loads: readonly IModelLoad[],
): readonly IModelLoad[] {
  if (loads.every(({ like }: IModelLoad): boolean => like === null))
    return loads;
  const known: Map<string, IModelLoad> = new Map(
    loads.map((load: IModelLoad): [string, IModelLoad] => [load.id, load]),
  );
  return loads.map((load: IModelLoad): IModelLoad => {
    if (load.like === null) return load;
    const other: IModelLoad | undefined = known.get(load.like);
    if (other === undefined || other.solids.length === 0)
      throw new Error(
        `"${load.id}" weighs as "${load.like}", which is no solid part of its own`,
      );
    if (other.like !== null)
      throw new Error(
        `"${load.id}" weighs as "${load.like}", which itself weighs as "${other.like}"`,
      );
    const ratio: number = load.volume / other.volume;
    return {
      ...load,
      weight: other.weight * ratio,
      mass: other.mass === null ? null : other.mass * ratio,
      share: other.share === null ? null : other.share * ratio,
    };
  });
}
