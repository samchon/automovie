/** The bounds {@link physicalRootBounds} sets. */
export namespace AutoMovieEnginePhysicalRootBounds {
  /**
   * The force bounds of the stance's contacts through support changes: each
   * limb asked to step keeps its contacts held while its bearing share of the
   * vertical force bounds their total, ramping to zero before it lifts (Herzog
   * et al. 2016, Section 5.3), both feet of a diagonal pair alike; a foot
   * entering the holds, landed or touching again after it left them, has its
   * bound ramp in with the lesser of its bearing and entry shares, mirrored at
   * lift-off. A foot fully in has none.
   *
   * @param input The vertical force the stance is asked for, newtons, positive;
   *   the limbs asked to step that have not lifted, in request order; and the
   *   stance limbs, in pattern order; each with its foot's seating shares.
   * @returns The bounds by limb: the leaving limbs' first, then the entering
   *   ones'.
   */
  export function set(
    input: IInput,
  ): AutoMovieEnginePhysicalRootBounds.IBound[] {
    const leaving: AutoMovieEnginePhysicalRootBounds.IBound[] =
      input.requested.map(
        ({
          bone,
          seat,
        }: IInputLimb): AutoMovieEnginePhysicalRootBounds.IBound => ({
          bone,
          force: Math.max(0, Math.min(1, seat?.bearing ?? 1)) * input.force,
        }),
      );
    const entering: AutoMovieEnginePhysicalRootBounds.IBound[] =
      input.stance.flatMap(
        ({
          bone,
          seat,
          requested,
        }: IInputStanceLimb): AutoMovieEnginePhysicalRootBounds.IBound[] => {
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
  export interface IInput {
    /** Requested total vertical force in newtons. */
    force: number;
    /** Limbs requested to leave their stance. */
    requested: readonly IInputLimb[];
    /** Limbs in stance order. */
    stance: readonly IInputStanceLimb[];
  }

  /** One limb and its foot's bearing and entry shares. */
  export interface IInputLimb {
    /** The limb's endpoint bone. */
    bone: string;

    /** Its foot's shares; absent counts as fully in. */
    seat?: IInputSeatingEntry;
  }

  /** One stance limb. */
  export interface IInputStanceLimb extends IInputLimb {
    /** Whether it is among the limbs requested to leave. */
    requested: boolean;
  }

  /** One limb's bound on its contacts' total normal force. */
  export interface IBound {
    /** The limb's endpoint bone. */
    bone: string;
    /** The bound, newtons. */
    force: number;
  }

  /** The `seat` of `IInputLimb`. */
  export interface IInputSeatingEntry {
    /**
     * The bearing share in [0, 1], ramping toward whether the foot is grounded;
     * omitted counts as one.
     */
    bearing?: number;
    /**
     * The entry share in [0, 1]: zero while the foot is out of contact and
     * unloaded, ramping in once it touches again; omitted counts as one.
     */
    entry?: number;
  }
}
