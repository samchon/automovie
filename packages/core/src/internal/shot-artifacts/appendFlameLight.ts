import type {
  IAutoMovieFlameCue,
  IAutoMoviePracticalLightBinding,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import type { IAppendFlameLightContext } from "./IAppendFlameLightContext";
import { sameFlameOnInterval } from "./sameFlameOnInterval";

/**
 * Check a bound cue's `light`: an id no other cue names, and with the caller's
 * context a binding on the cue's node and emitter burning over the same
 * interval, or a light clip of the compiled shot.
 */
export function appendFlameLight(
  cue: IAutoMovieFlameCue,
  light: string,
  path: string,
  context: IAppendFlameLightContext,
  collector: IAutoMovieViolationAppendSink,
): void {
  const binding: IAutoMoviePracticalLightBinding | undefined =
    context.bindings?.get(light);
  if (context.bindings !== undefined && binding === undefined)
    collector.push(
      "type",
      `${path}.light`,
      "must name a practical light binding of the shot",
      light,
    );
  else if (
    binding !== undefined &&
    (binding.prop !== cue.node || binding.emitter !== cue.emitter)
  )
    collector.push(
      "type",
      `${path}.light`,
      "must name a binding on the flame's own node and emitter",
      light,
    );
  else if (
    binding !== undefined &&
    !sameFlameOnInterval(binding.on, cue.on)
  )
    collector.push(
      "type",
      `${path}.on`,
      "a flame and the light it motivates must burn over the same interval",
      cue.on,
    );
  else if (context.lights !== undefined && !context.lights.has(light))
    collector.push(
      "type",
      `${path}.light`,
      "must name a light clip of the shot",
      light,
    );
  else if (context.bound.has(light))
    collector.push(
      "type",
      `${path}.light`,
      "a binding may be named by one flame only",
      light,
    );
  else context.bound.add(light);
}
