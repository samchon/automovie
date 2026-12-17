import type {
  IAutoMovieMotionAnimalDraft,
  IAutoMovieMotionLegged,
} from "@automovie/interface";

import { AutoMovieMotionLegged } from "../../primitives/legged/quadruped/AutoMovieMotionLegged";
import { finishAnimalDraft } from "./finishAnimalDraft";

/** Route the original moving hitch into the cart's tow planner. */
export function prepareAnimalDraft<
  Gait extends string,
  Effector extends string,
  Animal extends string,
  Cart extends string,
>(
  props: IAutoMovieMotionAnimalDraft.IProps<Gait, Effector, Animal, Cart>,
): IAutoMovieMotionAnimalDraft.IResult<Gait, Effector, Animal, Cart> {
  const moved: IAutoMovieMotionLegged.IMoveResult<Gait, Effector, Animal> =
    AutoMovieMotionLegged.move(props.animal);
  return finishAnimalDraft(props.animal, moved, props);
}
