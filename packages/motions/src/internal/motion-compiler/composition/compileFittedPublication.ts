import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanComposition,
} from "@automovie/interface";

import { prepareHumanBaseOnly } from "../../part-composition/prepareHumanBaseOnly";
import { prepareHumanBaseWithTail } from "../../part-composition/prepareHumanBaseWithTail";
import { prepareBuiltinMotion } from "../prepareBuiltinMotion";
import type { IHumanCompositionPlan } from "./IHumanCompositionPlan";
import { compileHumanComposition } from "./compileHumanComposition";
import { prepareFittedSupport } from "./prepareFittedSupport";

/**
 * Reuse the prepared, supported and tail programs across fitted sources.
 * Family and event names are occurrence defaults. A policy with owned
 * objects still needs the compiler's independent publication copies.
 */
export function compileFittedPublication(
  timing: "prepared" | "supported",
  tail: "prepared" | undefined,
  policy: IAutoMovieMotionHumanComposition["policy"],
): IHumanCompositionPlan<string, never>["prepare"] {
  type Prepare = IHumanCompositionPlan<string, never>["prepare"];
  const keys: string[] = Object.keys(policy);
  if ((timing === "prepared" || tail === undefined) &&
      keys.every((key: string): boolean => key === "family" || key === "decisive")) {
    const publish: Prepare = timing === "supported"
      ? prepareFittedSupport
      : tail === undefined
        ? prepareHumanBaseOnly
        : prepareHumanBaseWithTail;
    if (keys.length === 0) return publish;
    return prepareBuiltinMotion<string>((): Prepare => {
      const { family, decisive }: typeof policy = policy;
      return (
        context: IAutoMovieMotionHumanActionContext,
        binding?: IAutoMovieMotionHumanBinding,
      ): ReturnType<Prepare> => {
        const live: IAutoMovieMotionHumanBinding & {
          family?: string;
          decisive?: string;
        } = { ...binding };
        live.family ??= family;
        live.decisive ??= decisive;
        return publish(context, live);
      };
    });
  }
  return prepareBuiltinMotion<string>((): Prepare =>
    compileHumanComposition<string>({
      type: "human",
      timing: { type: timing, index: 0 },
      base: { type: "prepared", index: 0 },
      parts: [],
      ...(tail !== undefined && { tail: { type: tail, index: 0 } }),
      policy,
    }),
  );
}
