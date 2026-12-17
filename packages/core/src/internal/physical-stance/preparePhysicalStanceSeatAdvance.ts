import type { AutoMovieCorePhysicalStanceSeat } from "../../physics/dynamics/AutoMovieCorePhysicalStanceSeat";
import { PHYSICAL_STANCE_BALANCE_DWELL } from "./PHYSICAL_STANCE_BALANCE_DWELL";
import { PHYSICAL_STANCE_BALANCE_FADE } from "./PHYSICAL_STANCE_BALANCE_FADE";
import { PHYSICAL_STANCE_BALANCE_LIFT } from "./PHYSICAL_STANCE_BALANCE_LIFT";
import { PHYSICAL_STANCE_BALANCE_RELEASE } from "./PHYSICAL_STANCE_BALANCE_RELEASE";
import { PHYSICAL_STANCE_BALANCE_RESEAT } from "./PHYSICAL_STANCE_BALANCE_RESEAT";
import { preparePhysicalStanceSeatLowPass } from "./preparePhysicalStanceSeatLowPass";
import { preparePhysicalStanceSeatToward } from "./preparePhysicalStanceSeatToward";

export function preparePhysicalStanceSeatAdvance(
  prepared: AutoMovieCorePhysicalStanceSeat.IPrepareInput,
): (
  input: AutoMovieCorePhysicalStanceSeat.IInput,
) => AutoMovieCorePhysicalStanceSeat.IResult {
  const lowPass: (previous: number, measured: number) => number =
    preparePhysicalStanceSeatLowPass(prepared.dt);
  const toward: (share: number, target: number) => number = preparePhysicalStanceSeatToward(
    prepared.dt / PHYSICAL_STANCE_BALANCE_FADE,
  );
  const released: number =
    PHYSICAL_STANCE_BALANCE_RELEASE * prepared.weight;
  return (
    input: AutoMovieCorePhysicalStanceSeat.IInput,
  ): AutoMovieCorePhysicalStanceSeat.IResult => {
    const { seat, t } = input;

    // The sole's own relief is latched when its stance begins, so a curved
    // sole is not read as lifted; an edge lifting raises the spread past it.
    const lift: number = Math.max(
      0,
      input.spread - (seat.relief ?? input.spread),
    );
    const opposite: boolean = seat.seated
      ? lift > PHYSICAL_STANCE_BALANCE_LIFT
      : lift < PHYSICAL_STANCE_BALANCE_RESEAT;
    const turned: boolean =
      opposite && t - seat.start >= PHYSICAL_STANCE_BALANCE_DWELL;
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
