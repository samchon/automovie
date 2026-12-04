import { AutoMovieEngineMotionOrbit } from "@automovie/engine";
import type { AutoMovieMotionSpacecraft } from "../../../entity/AutoMovieMotionSpacecraft";
import { orbit } from "./orbit";

/**
 * Stage an orbital coast from an authored position and velocity.
 *
 * Use it to begin a shot at the state after a separately staged burn.
 * The coast begins at `epoch`, with the apsis cues of the resulting orbit.
 *
 * @param props The craft, central-body gravity and orbital entry state.
 * @returns The coast or the element conversion or orbit refusal.
 * @see AutoMovieEngineMotionOrbit.prepareElements
 */
export function orbitFromState<Link extends string>(
  props: AutoMovieMotionSpacecraft.IStateOrbit<Link>,
): AutoMovieMotionSpacecraft.IResult<Link> {
  const { entity, epoch, mu, state }: AutoMovieMotionSpacecraft.IStateOrbit<Link> = props;
  const readElements: ReturnType<typeof AutoMovieEngineMotionOrbit.prepareElements> =
    AutoMovieEngineMotionOrbit.prepareElements(mu);
  const elements: ReturnType<typeof readElements> = readElements(state);
  return elements.success
    ? orbit({ entity, course: { epoch, mu, elements: elements.value } })
    : elements;
}
