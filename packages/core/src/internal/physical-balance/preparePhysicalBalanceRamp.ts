import type { IAutoMoviePhysicalRecoveryState } from "@automovie/interface";

import type { AutoMovieCorePhysicalBalance } from "../../physics/dynamics/AutoMovieCorePhysicalBalance";
import type { AutoMovieCorePhysicalBalanceTypes } from "../../physics/dynamics/AutoMovieCorePhysicalBalanceTypes";
import type { AutoMovieCorePhysicalStanceSeat } from "../../physics/dynamics/AutoMovieCorePhysicalStanceSeat";
import { preparePhysicalStanceSeatAdvance } from "../physical-stance/preparePhysicalStanceSeatAdvance";

export function preparePhysicalBalanceRamp(
  fixed: Pick<
    AutoMovieCorePhysicalBalanceTypes.ISense,
    "limbs" | "weight" | "dt"
  >,
): (
  input: AutoMovieCorePhysicalBalance.IRampInput,
) => IAutoMoviePhysicalRecoveryState {
  /*
   * The balance controller's landing-ramp phase (`advancePhysicalBalance`): each
   * stance foot's seating advanced by one substep (`AutoMovieCorePhysicalStanceSeat`), its
   * sole's seating, its low-passed measured load, which decides lift-off and
   * touchdown, and its bearing, flatness and entry shares by geometry, each
   * ramping over `AutoMovieCorePhysicalStanceBalance.FADE`; a landed foot starts full, as
   * both of IHMC 201903's controllers seat it at touchdown,
   * and a foot seated anew otherwise ramps in from nothing here. A first stance
   * starts borne and flat. A foot's world
   * orientation is latched where it actually stands when its stance begins, at
   * the first step or on landing, its planted-foot hold
   * (`AutoMovieCorePhysicalStanceJointTarget`), and latched again when it touches again after
   * leaving the holds, added with zero error where it stands as a landed foot is
   * (design-4017-qp3, Section 3, rules 2 and 3).
   *
   * The sole's spread is how far the highest of the main foot carrier's sole
   * vertices stands above the lowest, actual heights only, the toes (a jointed
   * segment of their own) left out: a flat foot's sole lies level, an edge
   * lifting raises the spread (Coros, Beaudoin and van de Panne 2010, Section
   * 3.3). The plant only names which vertices form the sole.
   * @param fixed The body's limbs and weight and the substep.
   * @returns The reader of the state with every limb not asked to step seated, a
   * new one, or the input itself when every limb is asked to step; the input is
   * never written.
   */
  const share: number = fixed.weight / fixed.limbs.length;
  const seat: ReturnType<
    typeof AutoMovieCorePhysicalStanceSeat.prepareAdvance
  > = preparePhysicalStanceSeatAdvance({
    weight: fixed.weight,
    dt: fixed.dt,
  });
  const bones: string[] = fixed.limbs.map(
    ({ bone }: AutoMovieCorePhysicalBalanceTypes.ILimb): string => bone,
  );
  return (
    input: AutoMovieCorePhysicalBalance.IRampInput,
  ): IAutoMoviePhysicalRecoveryState => {
    const { state, sense, steps } = input;
    const first: boolean = state.seating === undefined;
    let seating: IAutoMoviePhysicalRecoveryState["seating"] = state.seating;
    for (const [place, bone] of bones.entries()) {
      if (
        steps.some((
        { limb }: AutoMovieCorePhysicalBalance.ILimbStep,
      ): boolean => limb === place)
      )
        continue;
      const spread: number = sense.spread(place);
      const existing: AutoMovieCorePhysicalStanceSeat.ISeat | undefined =
      seating !== undefined && Object.hasOwn(seating, bone)
        ? seating[bone]
        : undefined;
      const advanced: AutoMovieCorePhysicalStanceSeat.IResult = seat({
      seat: existing ?? {
        seated: first,
        start: sense.time,
        bearing: first ? 1 : 0,
        flat: first ? 1 : 0,
        load: first ? share : 0,
        entry: first ? 1 : 0,
        relief: spread,
        anchor: sense.latch(place),
      },
      spread,
      load: sense.load(place),
      grounded: sense.grounded(place),
      touching: sense.touching(place),
      t: sense.time,
    });
      if (seating === state.seating)
      seating = Object.assign(Object.create(null), seating);
      seating![bone] = advanced.entered
      ? { ...advanced.seat, anchor: sense.latch(place) }
      : advanced.seat;
    }
    return seating === state.seating ? state : { ...state, seating };
  };
}
