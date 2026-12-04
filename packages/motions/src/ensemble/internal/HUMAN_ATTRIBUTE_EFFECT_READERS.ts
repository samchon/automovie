import { HUMAN_ATTRIBUTE_EFFECTS } from "../../internal/ensemble/HUMAN_ATTRIBUTE_EFFECTS";
import { HumanAttribute } from "./HumanAttribute";

/*
 * Each effect of the table prepared once, to read at an attribute's value and
 * the value an absent attribute reads as (`HumanAttribute.prepareEffect`).
 */
export const HUMAN_ATTRIBUTE_EFFECT_READERS: IHumanAttributeEffectReaders = {
  lock: HumanAttribute.prepareEffect(HUMAN_ATTRIBUTE_EFFECTS.discipline.lock),
  correction: HumanAttribute.prepareEffect(
    HUMAN_ATTRIBUTE_EFFECTS.discipline.correction,
  ),
  dress: HumanAttribute.prepareEffect(HUMAN_ATTRIBUTE_EFFECTS.discipline.dress),
  pace: HumanAttribute.prepareEffect(HUMAN_ATTRIBUTE_EFFECTS.fatigue.pace),
  latency: HumanAttribute.prepareEffect(HUMAN_ATTRIBUTE_EFFECTS.morale.latency),
  speed: HumanAttribute.prepareEffect(HUMAN_ATTRIBUTE_EFFECTS.morale.speed),
  herding: HumanAttribute.prepareEffect(HUMAN_ATTRIBUTE_EFFECTS.morale.herding),
  fluctuation: HumanAttribute.prepareEffect(
    HUMAN_ATTRIBUTE_EFFECTS.morale.fluctuation,
  ),
};

/*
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
