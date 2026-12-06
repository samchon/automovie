import type {
  IAutoMovieFlameCue,
  IAutoMoviePracticalLightBinding,
  IAutoMovieSceneNode,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { validateColor } from "../validation-diagnostics/validateColor";
import { appendFlameLight } from "./appendFlameLight";
import { appendFlamePlace } from "./appendFlamePlace";
import { appendFlameSize } from "./appendFlameSize";
import type { FlameEmitterModel } from "./FlameEmitterModel";
import type { IAppendFlamesArtifactContext } from "./IAppendFlamesArtifactContext";

/**
 * Check a shot's flame cues, appending findings under `$input.flames`.
 *
 * Every cue has an id unique in the shot, a staged node, a nonnegative
 * safe-integer seed and a positive size; an open fire also needs a
 * diameter of at least 0.04 m and a positive Heskestad height. An `on` interval
 * is `0 <= start < end <= duration`. `emission`, a positive luminance
 * with a valid colour, is present exactly when `light` is absent, and no two
 * cues name one `light`.
 *
 * `context` adds what only the caller holds. With `models`, the node's model
 * must be registered and the emitter must be a fixed affordance of it. With
 * `bindings`, the shot's practical light bindings, `light` must name one on the
 * cue's own node and emitter whose `on` equals the cue's. With `lights`, the
 * ids of the shot's light clips, `light` must name one, since a compiled shot
 * carries each binding as the clip of its id. Absent, those references are not
 * resolved.
 */
export function appendFlamesArtifact(
  flames: readonly IAutoMovieFlameCue[] | undefined,
  sceneNodes: readonly Pick<IAutoMovieSceneNode, "id" | "model">[],
  duration: number,
  collector: IAutoMovieViolationAppendSink.IPositiveRangeItems,
  context: IAppendFlamesArtifactContext = {},
): void {
  const root: string = "$input.flames";
  if (flames === undefined) return;

  const staged: Map<string, string> = new Map(
    sceneNodes.map(
      (node: Pick<IAutoMovieSceneNode, "id" | "model">): [string, string] => [
        node.id,
        node.model,
      ],
    ),
  );
  const models: Map<string, FlameEmitterModel> | undefined =
    context.models === undefined
      ? undefined
      : new Map(
          context.models.map(
            (model: FlameEmitterModel): [string, FlameEmitterModel] => [
              model.id,
              model,
            ],
          ),
        );
  const bindings: Map<string, IAutoMoviePracticalLightBinding> | undefined =
    context.bindings === undefined
      ? undefined
      : new Map(
          context.bindings.map(
            (
              binding: IAutoMoviePracticalLightBinding,
            ): [string, IAutoMoviePracticalLightBinding] => [
              binding.id,
              binding,
            ],
          ),
        );
  const ids: Set<string> = new Set();
  const bound: Set<string> = new Set();

  flames.forEach((cue: IAutoMovieFlameCue, index: number): void => {
    const path: string = `${root}[${index}]`;
    if (ids.has(cue.id))
      collector.push(
        "type",
        `${path}.id`,
        "flame id must be unique in the shot",
        cue.id,
      );
    else ids.add(cue.id);

    appendFlamePlace(cue, path, staged, models, collector);
    if (cue.seed < 0)
      collector.push(
        "range",
        `${path}.seed`,
        "flame seed must be a nonnegative safe integer",
        cue.seed,
      );
    appendFlameSize(cue.size, `${path}.size`, collector);

    const on: IAutoMovieFlameCue["on"] = cue.on;
    if (
      on !== undefined &&
      (0 > on.start || on.start >= on.end || on.end > duration)
    )
      collector.push(
        "range",
        `${path}.on`,
        "flame interval must satisfy 0 <= start < end <= duration",
        on,
      );

    if (cue.light !== undefined) {
      appendFlameLight(
        cue,
        cue.light,
        path,
        { bindings, lights: context.lights, bound },
        collector,
      );
      if (cue.emission !== undefined)
        collector.push(
          "type",
          `${path}.emission`,
          "a flame bound to a light takes its emission from that light; omit emission",
          cue.emission,
        );
    } else if (cue.emission === undefined)
      collector.push(
        "type",
        `${path}.emission`,
        "a flame without a light needs an emission",
        cue.emission,
      );
    else {
      collector.positive(
        `${path}.emission.luminance`,
        cue.emission.luminance,
        "flame luminance (cd/m²)",
      );
      validateColor(cue.emission.color, `${path}.emission.color`, collector);
    }
  });
}
