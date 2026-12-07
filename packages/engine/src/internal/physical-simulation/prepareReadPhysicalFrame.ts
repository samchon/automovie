import type {
  IAutoMoviePhysicalFrame,
  IAutoMoviePhysicalSegmentState,
} from "@automovie/interface";

import type { IAutoMovieEnginePhysicalBinding } from "../../physics/IAutoMovieEnginePhysicalBinding";
import { readPhysicalFrame } from "./readPhysicalFrame";

/**
 * Prepare a bound world's frames, each a copy of the display state at its second
 * without retaining solver bodies or changing solver order.
 */
export function prepareReadPhysicalFrame(
  bound: IAutoMovieEnginePhysicalBinding,
  settled?: IAutoMovieEnginePhysicalBinding["settled"],
): (t: number) => IAutoMoviePhysicalFrame {
  return (t: number): IAutoMoviePhysicalFrame => {
    const bodies: IAutoMoviePhysicalFrame["bodies"] = Object.fromEntries(
      bound.segments.map((segments, at) => {
        const bones: readonly string[] = bound.bones[at]!;
        const held: Record<string, IAutoMoviePhysicalSegmentState> | undefined =
          settled?.[at];
        const states: Record<string, IAutoMoviePhysicalSegmentState> =
          Object.fromEntries(
            segments.map((rigid, segment) => {
              const bone: string = bones[segment]!;
              const state: IAutoMoviePhysicalSegmentState =
                held !== undefined && Object.hasOwn(held, bone)
                  ? structuredClone(held[bone]!)
                  : readPhysicalFrame(rigid);
              return [bone, state] as const;
            }),
          );
        if (held !== undefined)
          for (const [bone, state] of Object.entries(held))
            if (!Object.hasOwn(states, bone)) states[bone] = structuredClone(state);
        return [bound.ids[at]!, states] as const;
      }),
    );
    return { time: t, bodies };
  };
}
