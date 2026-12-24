import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieGarmentControl,
  IAutoMovieCompilerMotion as Motion,
} from "@automovie/interface";
import { AutoMoviePhysicsGarmentMotion as Garment } from "@automovie/physics";

import type { installPerformance } from "../performance/installPerformance";
import type { IReplayInput } from "./IReplayInput";
import type { installReplay } from "./installReplay";
import { layGarment } from "./layGarment";
import { prepareGarmentLevels } from "./prepareGarmentLevels";

/**
 * Register the certificate of a coarser solve and bind the levels of a performer's outfit.
 *
 * The certificate is a tracked value, so a level that is not drawn costs no solve once it
 * has been certified.
 */
export function installGarmentLevels(
  registry: IAutoMovieCompilerRegistry,
  replay: ReturnType<typeof installReplay>,
): (
  request: IAutoMovieCompilerRequest,
  prepare: ReturnType<ReturnType<typeof installPerformance>>["prepare"],
) => Motion["physics"]["prepareGarmentLevels"] {
  const certify = registry.register<IPair, IAutoMovieGarmentControl.ICertificate | string, string, "content">({
    name: "motion.garmentCertificate", keying: "content",
    execute(context, { input: { full, coarse } }) {
      const lay = (input: IReplayInput): Garment.ILayer | string => {
        const solved = replay(context, { type: "content", input });
        if (!solved.success) return solved.errors[0]!.reason;
        return solved.value.success ? layGarment(input, solved.value.value)! : solved.value.errors[0]!.reason;
      };
      const below: Garment.ILayer[] = [];
      for (let one = coarse.under; one; one = one.under) {
        const layer = lay(one);
        if (typeof layer === "string") return { success: true, value: layer };
        below.push(layer);
      }
      const [reference, shown] = [lay(full), lay(coarse)];
      if (typeof reference === "string")
        return { success: true, value: reference };
      if (typeof shown === "string") return { success: true, value: shown };
      const { domain, boundaries, worn } = coarse;
      if (domain.type !== "indexed-cloth" || !worn?.control)
        return { success: true, value: "The solve has no coarser mesh." };
      const result = Garment.certify(domain, boundaries, { ...worn, control: worn.control },
        reference.history, shown.history, below);
      return { success: true, value: result.success ? result.value : result.errors[0]!.reason };
    },
  });
  return (request, prepare) => ({ performance, ...props }) => {
    const reader = prepare(performance);
    if (!reader.success) return reader;
    return prepareGarmentLevels(reader.value, props, {
      solve: (input) =>
        request.run({}, (context) =>
          replay(context, { type: "content", input }),
        ),
      certify: (full, coarse) =>
        request.run({}, (context) =>
          certify(context, { type: "content", input: { full, coarse } }),
        ),
    });
  };
}

/** One garment's full solve and a coarser one of it. */
interface IPair {
  readonly full: IReplayInput;
  readonly coarse: IReplayInput;
}
