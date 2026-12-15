import type { AutoMovieCorePhysicalRootBounds } from "../../physics/constraint/AutoMovieCorePhysicalRootBounds";

/** Bound each leaving and entering limb's contact force by its shares. */
export function boundPhysicalRootForces<Key extends string | number>(
  input: AutoMovieCorePhysicalRootBounds.IInput<Key>,
): AutoMovieCorePhysicalRootBounds.IBound<Key>[] {
  const leaving: AutoMovieCorePhysicalRootBounds.IBound<Key>[] =
    input.requested.map(
      ({
        bone,
        seat,
      }: AutoMovieCorePhysicalRootBounds.IInputLimb<Key>): AutoMovieCorePhysicalRootBounds.IBound<Key> => ({
        bone,
        force: Math.max(0, Math.min(1, seat?.bearing ?? 1)) * input.force,
      }),
    );
  const entering: AutoMovieCorePhysicalRootBounds.IBound<Key>[] =
    input.stance.flatMap(
      ({
        bone,
        seat,
        requested,
      }: AutoMovieCorePhysicalRootBounds.IInputStanceLimb<Key>): AutoMovieCorePhysicalRootBounds.IBound<Key>[] => {
        if (requested) return [];
        const ramp: number = Math.max(
          0,
          Math.min(1, seat?.bearing ?? 1, seat?.entry ?? 1),
        );
        return ramp < 1 ? [{ bone, force: ramp * input.force }] : [];
      },
    );
  return [...leaving, ...entering];
}
