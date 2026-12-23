import type { IAutoMovieStagedMotion } from "@automovie/interface";

import { AutoMovieKinematicsMotionWriting } from "../../services/AutoMovieKinematicsMotionWriting";
import { acceptStaged } from "./acceptStaged";
import { raiseBoom } from "./raiseBoom";

/** The motion of `raiseBoom` with what it was written from. */
export function writeBoom(highest: number): AutoMovieKinematicsMotionWriting.IProps & { readonly motion: IAutoMovieStagedMotion } {
  const { staging, schedule, pieces } = raiseBoom(highest);
  const props: AutoMovieKinematicsMotionWriting.IProps = { staging, schedule, pieces, masses: [], loose: [], events: [] };
  return { ...props, motion: acceptStaged(AutoMovieKinematicsMotionWriting.write(props)) };
}
