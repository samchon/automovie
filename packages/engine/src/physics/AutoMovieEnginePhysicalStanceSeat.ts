import type { IAutoMoviePhysicalRecoveryState } from "@automovie/interface";

import { AutoMovieEnginePhysicalStanceBalance } from "./AutoMovieEnginePhysicalStanceBalance";

/** The seat and the load filter of {@link AutoMovieEnginePhysicalStanceSeat}. */
export namespace AutoMovieEnginePhysicalStanceSeat {
  /**
   * Prepare a body's seating, which advances one stance foot's seat by one
   * substep.
   *
   * - Seated: its sole's far edge rises by the outline's span times the sine of
   *   its turn from the plant; it leaves seated above
   *   `AutoMovieEnginePhysicalStanceBalance.LIFT` and returns below `RESEAT`,
   *   each held for `DWELL` (Coros, Beaudoin and van de Panne 2010, Section
   *   3.3).
   * - Load: the floor's measured normal force, low-passed over `LOAD_SECONDS`; it
   *   decides lift-off and touchdown only.
   * - Bearing: whether the foot can carry the centre of pressure is geometry, a
   *   sole point within the contact skin of the floor, never its measured load,
   *   which is itself the result of where the command put the centre of
   *   pressure: a foot the command left unloaded could otherwise never be
   *   commanded again. A grounded foot's share ramps toward one over `FADE`, so
   *   a foot that touches down joins the support continuously (Kim, Jorgensen
   *   and Sentis 2018); a lifted one bears nothing at once.
   * - Flatness: its share ramps toward whether it is grounded and seated.
   * - Entry: a foot out of contact, no floor constraint on it and its load under
   *   `RELEASE` of the weight, has left the holds, and its share is zero; once
   *   it touches again the share ramps toward one over `FADE`, the upper bound
   *   of its normal force ramping in with it, mirrored at lift-off, and the
   *   foot is added with zero error at the pose it touched in (Herzog et al. 2016, Section 5.3).
   *
   * @param prepared The body's weight, newtons, and the substep, seconds.
   * @returns From the seat, the sole's present height spread, metres, the
   *   floor's measured normal force on the foot this substep, newtons, whether
   *   the foot is grounded, whether a floor constraint touches it this substep
   *   and the present local time, the seat after the substep and whether the
   *   foot touched again this substep after it had left the holds, so its
   *   anchor is latched where it stands.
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
      const bearing: number = input.grounded
        ? toward(seat.bearing ?? 1, 1)
        : 0;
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
   * Prepare the low pass of a load over
   * `AutoMovieEnginePhysicalStanceBalance.LOAD_SECONDS`, so a single substep's
   * contact flicker does not decide it.
   *
   * @param dt The substep, seconds.
   * @returns From the filtered load so far and this substep's load, newtons, the
   *   filtered load, newtons.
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

/*
 * Prepare a share's ramp, which moves it toward its target by at most one
 * substep's step.
 */
function prepareToward(
  step: number,
): (share: number, target: number) => number {
  return (share: number, target: number): number =>
    share + Math.max(-step, Math.min(step, target - share));
}
