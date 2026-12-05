/** Stance contact force bounds through support changes. */
export namespace AutoMovieEnginePhysicalRootBounds {
  /**
   * Bound each limb's contact force through support changes.
   *
   * A limb asked to step is bounded by its bearing share of the force,
   * ramping to zero before it lifts (Herzog et al. 2016, Section 5.3). A foot
   * entering the holds ramps in by the lesser of its bearing and entry
   * shares; a foot fully in has no bound.
   *
   * @param input The stance's vertical force and its limbs.
   * @returns The leaving limbs' bounds, then the entering ones'.
   */
  export function set<Key extends string | number>(
    input: IInput<Key>,
  ): AutoMovieEnginePhysicalRootBounds.IBound<Key>[] {
    const leaving: AutoMovieEnginePhysicalRootBounds.IBound<Key>[] =
      input.requested.map(
        ({
          bone,
          seat,
        }: IInputLimb<Key>): AutoMovieEnginePhysicalRootBounds.IBound<Key> => ({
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
        }: IInputStanceLimb<Key>): AutoMovieEnginePhysicalRootBounds.IBound<Key>[] => {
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

  /** Inputs for one root-bound evaluation. */
  export interface IInput<Key extends string | number = string> {
    /** Requested total vertical force in newtons. */
    force: number;
    /** Limbs requested to leave their stance. */
    requested: readonly IInputLimb<Key>[];
    /** Limbs in stance order. */
    stance: readonly IInputStanceLimb<Key>[];
  }

  /** One limb and its foot's bearing and entry shares. */
  export interface IInputLimb<Key extends string | number = string> {
    /** The limb's endpoint bone name or prepared place. */
    bone: Key;

    /** Its foot's shares; absent counts as fully in. */
    seat?: IInputSeatingEntry;
  }

  /** One stance limb. */
  export interface IInputStanceLimb<
    Key extends string | number = string,
  > extends IInputLimb<Key> {
    /** Whether it is among the limbs requested to leave. */
    requested: boolean;
  }

  /** One limb's bound on its contacts' total normal force. */
  export interface IBound<Key extends string | number = string> {
    /** The limb's endpoint bone name or prepared place. */
    bone: Key;
    /** The bound, newtons. */
    force: number;
  }

  /** The `seat` of `IInputLimb`. */
  export interface IInputSeatingEntry {
    /** The bearing share in [0, 1], toward grounded; omitted counts as one. */
    bearing?: number;
    /**
     * The entry share in [0, 1]; omitted counts as one.
     *
     * Zero while the foot is unloaded and out of contact, ramping in once it
     * touches again.
     */
    entry?: number;
  }
}
