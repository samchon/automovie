import { AutoMovieEngineMath } from "@automovie/engine";
import type {
  IAutoMovieBodyMeasure,
  IAutoMovieMotionHumanCustody,
} from "@automovie/interface";

import type { IHaulAngles } from "./IHaulAngles";
import { PULL_ANGLES } from "./PULL_ANGLES";
import { PUSH_ANGLES } from "./PUSH_ANGLES";

/**
 * Reads how far the trunk leans as a load is pushed, pulled or dragged by its
 * handles, as measured of people.
 */
export function custodyHaulLean(
  measure: Pick<IAutoMovieBodyMeasure, "waistHeight" | "shoulderHeight">,
  props: IAutoMovieMotionHumanCustody.IHaulLean,
): number {
  const pulled: boolean = props.way === "pull";
  const { waist, shoulder }: IHaulAngles = (
    pulled ? PULL_ANGLES : PUSH_ANGLES
  )[props.load];
  const share: number = AutoMovieEngineMath.clamp(
    (props.height - measure.waistHeight) /
      (measure.shoulderHeight - measure.waistHeight),
    0,
    1,
  );
  const angle: number = waist + (shoulder - waist) * share;
  return pulled ? -angle : angle;
}
