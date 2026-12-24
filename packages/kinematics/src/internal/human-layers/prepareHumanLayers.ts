import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionInterval,
  IAutoMovieResult,
  IAutoMovieMotionHumanPosturalMood as Mood,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import type { ISpokenLine } from "../human-speech/ISpokenLine";
import { spokenPhrases } from "../human-speech/spokenPhrases";
import { motionFailure } from "../motion/motionFailure";
import type { FaceSeen } from "./FaceSeen";
import type { IHumanLayer } from "./IHumanLayer";
import type { ILayerSpan } from "./ILayerSpan";
import type { ILedGaze } from "./ILedGaze";
import type { ISpokenBreath } from "./ISpokenBreath";
import { breathDemand } from "./breathDemand";
import { holdsWhole } from "./holdsWhole";
import { prepareAffect } from "./prepareAffect";
import { prepareBreath } from "./prepareBreath";
import { prepareFixation } from "./prepareFixation";
import { prepareIdle } from "./prepareIdle";
import { preparePosturalMood } from "./preparePosturalMood";
import { prepareSpeechCadence } from "./prepareSpeechCadence";
import { scheduleSpokenBreaths } from "./scheduleSpokenBreaths";

/**
 * Prepare what a performer's carriage and layers add to the body, in the order
 * of the layers. The blinks of an `eyes` layer, the brows of a `speechCadence`
 * layer and the tension of a carriage show on the face and are not among them.
 */
export function prepareHumanLayers(
  { performer, seed, mood, layers, lines = [], led, seen, interval }: prepareHumanLayers.IProps,
): IAutoMovieResult<readonly IHumanLayer[], Registry.IRelative<string>, null> {
  const own = { performer, seed, interval };
  const cadences: readonly ILayerSpan[] = layers.filter(
    ({ layer }) => layer.type === "speechCadence",
  );
  for (const [i, { index, start, end }] of cadences.entries())
    if (
      cadences.slice(0, i).some((other) => start < other.end && other.start < end)
    )
      return motionFailure("motion.layer", "conflict", index, "one cadence of speech at a time",
        `Two layers of ${performer} follow the same speech.`, ["performers", performer, "layers", index]);

  // A line that leads the breath leads it in every layer that breathes.
  const taken: readonly ISpokenBreath[] = cadences.length ? scheduleSpokenBreaths(spokenPhrases(lines), (
    second,
  ) =>
    Math.max(1, ...layers.map(({ layer, start, end }) => layer.type === "breath" && second >= start && second <= end
      ? breathDemand(layer.exertion ?? [], second).depth : 1))) : [];
  function breaths(span: ILayerSpan): readonly ISpokenBreath[] {
    return span.layer.type === "speechCadence" && span.layer.breathCoupling
      ? taken.filter((breath) => holdsWhole(span, interval, breath))
      : [];
  }
  const spoken: readonly ISpokenBreath[] = cadences.flatMap(breaths).sort(
    (a, b) => a.start - b.start,
  );
  function prepare(span: ILayerSpan): Prepared {
    const { layer } = span;
    switch (layer.type) {
      case "affect":
        return prepareAffect({ ...own, span: { ...span, layer } });
      case "breath":
        return prepareBreath({
          ...own,
          spoken,
          span: { ...span, layer },
        });
      case "eyes":
        return prepareFixation({
          ...own,
          led,
          seen,
          span: { ...span, layer },
        });
      case "idle":
        return prepareIdle({ ...own, span: { ...span, layer } });
      case "posturalMood":
        return preparePosturalMood({
          performer,
          interval,
          span,
          mood: layer.mood,
        });
      case "speechCadence":
        return { success: true, value:
        prepareSpeechCadence({ performer, interval, lines, breaths: breaths(span), span: { ...span, layer } }) };
    }
  }

  const prepared: IHumanLayer[] = [];
  if (mood) {
    const worn: Prepared = preparePosturalMood({
      performer,
      interval,
      mood,
      span: { index: 0, ...interval, fade: 0 },
    });
    if (!worn.success) return worn;
    if (worn.value) prepared.push(worn.value);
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

    /** The performer's lines in time order. Absent: they say nothing. */
    readonly lines?: readonly ISpokenLine[];

    /** The spans over which an action or a gaze alternation leads the performer's gaze. */
    readonly led: readonly ILedGaze[];

    /** How the performer sees the faces of the others. */
    readonly seen: FaceSeen;
    readonly interval: IAutoMovieMotionInterval;
  }
}

type Prepared = IAutoMovieResult<IHumanLayer | null, Registry.IRelative<string>, null>;
