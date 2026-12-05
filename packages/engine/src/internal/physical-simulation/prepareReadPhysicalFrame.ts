import type {
  IAutoMoviePhysicalFrame,
  IAutoMoviePhysicalSegmentState,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import type {
  IAutoMovieEnginePhysicalBinding,
} from "../../physics/IAutoMovieEnginePhysicalBinding";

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
                  : read(rigid);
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

/**
 * One segment's state.
 */
function read(
  body: AutoMovieEngineXpbdBody,
): IAutoMoviePhysicalSegmentState {
  const position: IAutoMovieVector3 = { ...body.translation() };
  return {
    position,
    rotation: { ...body.rotation() },
    velocity: { ...body.velocityAtPoint(position) },
    angularVelocity: { ...body.angvel() },
  };
}
