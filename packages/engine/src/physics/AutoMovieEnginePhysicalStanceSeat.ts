import type { IAutoMoviePhysicalRecoveryState } from "@automovie/interface";

import { AutoMovieEnginePhysicalStanceBalance } from "./AutoMovieEnginePhysicalStanceBalance";

/** A stance foot's seat and load filter. */
export namespace AutoMovieEnginePhysicalStanceSeat {
  /**
   * Prepare one stance foot's seat advance by a substep.
   *
   * - Seated: the sole's far edge rises by span times the sine of its turn;
   *   it unseats above `LIFT` and reseats below `RESEAT`, each for `DWELL`
   *   (Coros et al. 2010, 3.3).
   * - Load: the measured normal force, low-passed over `LOAD_SECONDS`; it
   *   decides lift-off and touchdown only.
   * - Bearing: geometry, a sole point within the contact skin, never the
   *   load the command itself caused, or an unloaded foot could never be
   *   commanded again. A grounded share ramps in over `FADE` (Kim et al.
   *   2018); a lifted one bears nothing at once.
   * - Flatness: the share ramps toward grounded and seated.
   * - Entry: a foot with no floor constraint and load under `RELEASE` has
   *   left the holds, share zero; on touching again it ramps in over `FADE`
   *   with its force bound, joining at its touch pose with zero error
   *   (Herzog et al. 2016, 5.3).
   *
   * @param prepared The body's weight, newtons, and the substep, seconds.
   * @returns From the seat, height spread, measured force, grounding, floor
   *   constraint and local time, the next seat and whether the foot touched
   *   again after leaving the holds, latching its anchor.
   */
  export function prepareAdvance(
    prepared: IPrepareInput,
  ): (input: AutoMovieEnginePhysicalStanceSeat.IInput) => IResult {
    const lowPass: (previous: number, measured: number) => number =
      prepareLowPass(prepared.dt);
    const toward: (share: number, target: number) => number = prepareToward(
      prepared.dt / AutoMovieEnginePhysicalStanceBalance.FADE,
    );
    const released: number =
      AutoMovieEnginePhysicalStanceBalance.RELEASE * prepared.weight;
    return (input: AutoMovieEnginePhysicalStanceSeat.IInput): IResult => {
      const { seat, t } = input;

      // The sole's own relief is latched when its stance begins, so a curved
      // sole is not read as lifted; an edge lifting raises the spread past it.
      const lift: number = Math.max(
        0,
        input.spread - (seat.relief ?? input.spread),
      );
      const opposite: boolean = seat.seated
        ? lift > AutoMovieEnginePhysicalStanceBalance.LIFT
        : lift < AutoMovieEnginePhysicalStanceBalance.RESEAT;
      const turned: boolean =
        opposite && t - seat.start >= AutoMovieEnginePhysicalStanceBalance.DWELL;
      const seated: boolean = turned ? !seat.seated : seat.seated;
      const since: number = !opposite || turned ? t : seat.start;
      const load: number = lowPass(seat.load ?? 0, input.load);
      const bearing: number = input.grounded ? toward(seat.bearing ?? 1, 1) : 0;
      const flat: number = toward(
        seat.flat ?? 1,
        input.grounded && seated ? 1 : 0,
      );
      const left: boolean = !input.touching && load < released;
      return {
        seat: {
          ...seat,
          seated,
          start: since,
          load,
          bearing,
          flat,
          entry: left ? 0 : toward(seat.entry ?? 1, 1),
        },
        entered: seat.entry === 0 && !left,
      };
    };
  }

  /** What every substep of a body's seating shares. */
  export interface IPrepareInput {
    /** The body's weight, newtons. */
    weight: number;

    /** The substep, seconds. */
    dt: number;
  }

  /** One foot's seat after a substep. */
  export interface IResult {
    /** The seat after the substep. */
    seat: ISeat;

    /**
     * Whether the foot touched again this substep after it had left the holds.
     */
    entered: boolean;
  }

  /** One substep's seat, sole spread, floor load and clock. */
  export interface IInput {
    /** The foot's seat before the substep. */
    seat: ISeat;

    /** The sole's present height spread, metres. */
    spread: number;

    /** The floor's measured normal force on the foot this substep, newtons. */
    load: number;

    /** Whether the foot is grounded. */
    grounded: boolean;

    /** Whether a floor constraint touches the foot this substep. */
    touching: boolean;

    /** The present local time, seconds. */
    t: number;
  }

  /** One stance foot's seating, as the recovery state keeps it. */
  export type ISeat = NonNullable<
    IAutoMoviePhysicalRecoveryState["seating"]
  >[string];

  /**
   * Prepare a load's low pass over `LOAD_SECONDS`.
   *
   * One substep's contact flicker then decides nothing.
   *
   * @param dt The substep, seconds.
   * @returns From the filtered load so far and this substep's load, newtons,
   *   the filtered load.
   */
  export function prepareLowPass(
    dt: number,
  ): (previous: number, measured: number) => number {
    const weight: number = Math.min(
      1,
      dt / AutoMovieEnginePhysicalStanceBalance.LOAD_SECONDS,
    );
    return (previous: number, measured: number): number =>
      previous + (measured - previous) * weight;
  }
}

/** Prepare a share's ramp toward its target by at most one substep's step. */
function prepareToward(
  step: number,
): (share: number, target: number) => number {
  return (share: number, target: number): number =>
    share + Math.max(-step, Math.min(step, target - share));
}
