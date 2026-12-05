import type { IHumanVoiceStrum as IPrepareHumanVoiceStrumHumanVoiceStrum } from "./IHumanVoiceStrum";

/** The preceding sounding stroke and its optional authored end. */
export interface IHumanVoiceStrumTail {
  crossing: number;
  envelope: IPrepareHumanVoiceStrumHumanVoiceStrum | undefined;
}
