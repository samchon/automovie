import { AutoMovieEngineSwivelJointReadings } from "@automovie/engine";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { IHumanBendStrainHalves } from "../bend-strain/IHumanBendStrainHalves";
import { humanBendStrainHalvesOf } from "../bend-strain/humanBendStrainHalvesOf";
import type { IArc } from "./IArc";
import type { IHumanBendBoundProps } from "./IHumanBendBoundProps";
import type { IPremised } from "./IPremised";
import type { IReadings } from "./IReadings";
import type { ITerm } from "./ITerm";
import { NONE } from "./NONE";
import { preparePremised } from "./preparePremised";
import { prepareTerm } from "./prepareTerm";

/**
 * Prepare the shoulder's share bounded over a branch's arcs, or 0 where it is
 * not certified.
 */
export function prepareShoulder(
  props: IHumanBendBoundProps,
): (
  upper: (swivel: number) => IAutoMovieQuaternion,
) => (low: number, high: number) => number {
  const [flexion, abduction, twist]: IHumanBendStrainHalves =
    humanBendStrainHalvesOf(props.range);
  const { basis, neutral, frame } = props;
  const premised: IPremised = preparePremised(basis);
  const readingsOf: ReturnType<typeof AutoMovieEngineSwivelJointReadings.prepareOf> =
    AutoMovieEngineSwivelJointReadings.prepareOf(basis);
  const flexed: ITerm = prepareTerm(neutral.flexion, frame?.flexion, flexion);
  const abducted: ITerm = prepareTerm(
    neutral.abduction,
    frame?.abduction,
    abduction,
  );
  const twisted: ITerm = prepareTerm(neutral.twist, frame?.twist, twist);
  return (
    upper: (swivel: number) => IAutoMovieQuaternion,
  ): ((low: number, high: number) => number) => {
    const readings: IReadings = readingsOf(upper);
    if (!premised(upper, readings)) return NONE;
    const flex: IArc = flexed(readings.flexion);
    const abduct: IArc = abducted(readings.abduction);
    const turn: IArc = twisted(readings.twist);
    return (low: number, high: number): number => {
      const a: number | null = flex(low, high);
      if (a === null) return 0;
      const b: number | null = abduct(low, high);
      if (b === null) return 0;
      const c: number | null = turn(low, high);
      return c === null ? 0 : a + b + c;
    };
  };
}
