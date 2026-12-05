import type { IAutoMovieMotionLegged, IAutoMovieMotionLeggedFailure } from "@automovie/interface";
import { readLeggedTable } from "../leggedTable-operations/readLeggedTable";
import { planFootfalls } from "./planFootfalls";

/** Plan the footfalls of a legged entity along a trajectory. */
export function plan<Gait extends string, Effector extends string>(
  props: IAutoMovieMotionLegged.IProps<Gait, Effector, string>,
):
  | IAutoMovieMotionLegged.ISuccess<Gait, Effector>
  | IAutoMovieMotionLeggedFailure {
  return planFootfalls(props, readLeggedTable(props));
}
