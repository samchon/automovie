import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieMotionHumanPosturalMood as Mood,
  IAutoMovieMotionInterval,
  IAutoMovieResult,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IHumanLayer } from "./IHumanLayer";
import type { ILayerSpan } from "./ILayerSpan";
import { prepareAffect } from "./prepareAffect";
import { prepareBreath } from "./prepareBreath";
import { prepareFixation } from "./prepareFixation";
import { prepareIdle } from "./prepareIdle";
import { preparePosturalMood } from "./preparePosturalMood";

type Prepared = IAutoMovieResult<IHumanLayer | null, Registry.IRelative<string>, null>;

/**
 * Prepare what a performer's carriage and layers add to the body, in the order
 * of the layers. The blinks of an `eyes` layer show on the face and are not
 * among them.
 */
export function prepareHumanLayers(
  { performer, seed, mood, layers, interval }: prepareHumanLayers.IProps,
): IAutoMovieResult<readonly IHumanLayer[], Registry.IRelative<string>, null> {
  const own = { performer, seed, interval };
  function prepare(span: ILayerSpan): Prepared {
    const { layer } = span;
    switch (layer.type) {
      case "affect": return prepareAffect({ ...own, span: { ...span, layer } });
      case "breath": return prepareBreath({ ...own, span: { ...span, layer } });
      case "eyes": return prepareFixation({ ...own, span: { ...span, layer } });
      case "idle": return prepareIdle({ ...own, span: { ...span, layer } });
      case "posturalMood": return preparePosturalMood({ performer, interval, span, mood: layer.mood });
      case "speechCadence":
        return motionFailure("motion.layer", "service", layer.type, "a layer the engine plays",
          `Layer ${span.index} of ${performer} has unsupported type "${layer.type}".`,
          ["performers", performer, "layers", span.index]);
    }
  }

  const prepared: IHumanLayer[] = [];
  if (mood) {
    const worn: Prepared = preparePosturalMood({ performer, interval, mood, span: { index: 0, ...interval, fade: 0 } });
    if (!worn.success) return worn;
    prepared.push(worn.value!);
  }
  for (const span of layers) {
    const built: Prepared = prepare(span);
    if (!built.success) return built;
    if (built.value) prepared.push(built.value);
  }
  return { success: true, value: prepared };
}

export namespace prepareHumanLayers {
  export interface IProps {
    readonly performer: string;
    readonly seed?: number | string;

    /** The carriage of the performer's style, worn over the whole film. */
    readonly mood?: Context.IData<Mood>;
    readonly layers: readonly ILayerSpan[];
    readonly interval: IAutoMovieMotionInterval;
  }
}
