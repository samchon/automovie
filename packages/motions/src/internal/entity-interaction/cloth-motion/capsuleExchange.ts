import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type {
  IAutoMovieMotionPose,
  IAutoMovieConstraintError,
  IAutoMovieValidation,
} from "@automovie/interface";

import type { AutoMovieMotionCloth } from "../../../entity/AutoMovieMotionCloth";
import { prepareClothCapsuleExchange } from "../prepareClothCapsuleExchange";

/** Prepare a frictionless exchange between one pinned patch and one capsule. */
export function capsuleExchange<Link extends string>(
  props: AutoMovieMotionCloth.ICapsuleExchange<Link>,
): IAutoMovieValidation<AutoMovieMotionCloth.ICapsuleExchangePlan<Link>, IAutoMovieConstraintError> {
  const prepared: ReturnType<typeof prepareClothCapsuleExchange<Link>> =
    prepareClothCapsuleExchange(props);
  if (!prepared.success) return prepared;
  const { times, frames, rootAt }: typeof prepared.data = prepared.data;
  const after: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      times.length,
      (index: number): number => times[index]!,
    );
  const keyAt = (t: number): number => Math.max(0, after(t) - 1);
  return {
    success: true,
    ...(prepared.warnings === undefined ? {} : { warnings: prepared.warnings }),
    data: {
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
