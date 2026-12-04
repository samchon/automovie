import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type {
  IAutoMovieMotionPose,
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieValidationFailure,
} from "@automovie/interface";
import { prepareClothCapsuleExchange } from "../prepareClothCapsuleExchange";
import type { AutoMovieMotionCloth } from "../../../entity/AutoMovieMotionCloth";

/**
 * Prepare a frictionless exchange between one pinned patch and one capsule.
 *
 * Each fixed step advances the prop from its current rates, then the Engine
 * solves the cloth against the resulting capsule placement. The opposite
 * normal particle impulse changes the next linear velocity. When rotation
 * is enabled, the first step uses the authored angular velocity. The contact
 * moment about the center of mass changes the rate around the fixed world
 * axis for the next step. An unauthored center is the capsule midpoint.
 * Pins follow the supplied positions. Preparation refuses particle overlap
 * at entry and pin overlap at any step. Contacts are discrete and act on
 * particles. No prop forces other than the normal impulses are integrated.
 * Both clear playback modes require a separation certificate for every step
 * and refuse contact projection. They evaluate the prepared rates over the
 * corresponding fraction of the fixed step, keeping the stored poses at
 * exact keys. The cloth holds each completed state.
 *
 * @param props The patch, consecutive targets for the same nonempty pin set,
 *   and finite-mass scene prop at the authored film cue.
 * @returns Coupled cloth samples and a prop plan or located input violations.
 */
export function capsuleExchange<Link extends string>(
  props: AutoMovieMotionCloth.ICapsuleExchange<Link>,
):
  | IAutoMovieMotionPreparationSuccess<AutoMovieMotionCloth.ICapsuleExchangePlan<Link>>
  | IAutoMovieValidationFailure {
  const prepared: ReturnType<typeof prepareClothCapsuleExchange<Link>> =
    prepareClothCapsuleExchange(props);
  if (!prepared.success) return prepared;
  const { times, frames, rootAt }: typeof prepared.value = prepared.value;
  const after: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      times.length,
      (index: number): number => times[index]!,
    );
  const keyAt = (t: number): number => Math.max(0, after(t) - 1);
  return {
    success: true,
    value: {
      prop: {
        entity: props.prop,
        start: times[0]!,
        end: times[times.length - 1]!,
        cycles: [],
        instants: [],
        pose: (t: number): IAutoMovieMotionPose<Link> => ({
          root: rootAt(keyAt(t), t),
          links: {},
          travels: {},
        }),
        rate: (): null => null,
      },
      indices: Object.freeze([...props.domain.indices]),
      at: (t: number): AutoMovieMotionCloth.ICapsuleExchangeSample => frames[keyAt(t)]!.cloth,
    },
  };
}
