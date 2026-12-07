import type { AutoMovieEnginePhysicalRootBounds } from "../../physics/AutoMovieEnginePhysicalRootBounds";

/** Bound each leaving and entering limb's contact force by its shares. */
export function boundPhysicalRootForces<Key extends string | number>(
  input: AutoMovieEnginePhysicalRootBounds.IInput<Key>,
): AutoMovieEnginePhysicalRootBounds.IBound<Key>[] {
  const leaving: AutoMovieEnginePhysicalRootBounds.IBound<Key>[] =
    input.requested.map(
      ({
        bone,
        seat,
      }: AutoMovieEnginePhysicalRootBounds.IInputLimb<Key>): AutoMovieEnginePhysicalRootBounds.IBound<Key> => ({
        bone,
        force: Math.max(0, Math.min(1, seat?.bearing ?? 1)) * input.force,
      }),
    );
  const entering: AutoMovieEnginePhysicalRootBounds.IBound<Key>[] =
    input.stance.flatMap(
      ({
        bone,
        seat,
        requested,
      }: AutoMovieEnginePhysicalRootBounds.IInputStanceLimb<Key>): AutoMovieEnginePhysicalRootBounds.IBound<Key>[] => {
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
