import { HUMAN_ATTRIBUTE_EFFECTS } from "./HUMAN_ATTRIBUTE_EFFECTS";
import { prepareEffect as humanAttributePrepareEffect } from "./human-attribute/prepareEffect";

/**
 * Each effect of the table prepared once, to read at an attribute's value and
 * the value an absent attribute reads as (`HumanAttribute.prepareEffect`).
 */
export const HUMAN_ATTRIBUTE_EFFECT_READERS: IHumanAttributeEffectReaders = {
  lock: humanAttributePrepareEffect(HUMAN_ATTRIBUTE_EFFECTS.discipline.lock),
  correction: humanAttributePrepareEffect(
    HUMAN_ATTRIBUTE_EFFECTS.discipline.correction,
  ),
  dress: humanAttributePrepareEffect(HUMAN_ATTRIBUTE_EFFECTS.discipline.dress),
  pace: humanAttributePrepareEffect(HUMAN_ATTRIBUTE_EFFECTS.fatigue.pace),
  latency: humanAttributePrepareEffect(HUMAN_ATTRIBUTE_EFFECTS.morale.latency),
  speed: humanAttributePrepareEffect(HUMAN_ATTRIBUTE_EFFECTS.morale.speed),
  herding: humanAttributePrepareEffect(HUMAN_ATTRIBUTE_EFFECTS.morale.herding),
  fluctuation: humanAttributePrepareEffect(
    HUMAN_ATTRIBUTE_EFFECTS.morale.fluctuation,
  ),
};

/**
 * The prepared effects, by the row that names them.
 */
interface IHumanAttributeEffectReaders {
  lock: (value: number | undefined, neutral: number) => number;
  correction: (value: number | undefined, neutral: number) => number;
  dress: (value: number | undefined, neutral: number) => number;
  pace: (value: number | undefined, neutral: number) => number;
  latency: (value: number | undefined, neutral: number) => number;
  speed: (value: number | undefined, neutral: number) => number;
  herding: (value: number | undefined, neutral: number) => number;
  fluctuation: (value: number | undefined, neutral: number) => number;
}
