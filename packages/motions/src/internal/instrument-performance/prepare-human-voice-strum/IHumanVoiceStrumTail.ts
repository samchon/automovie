import type { IHumanVoiceStrum } from "./IHumanVoiceStrum";

/** The preceding sounding stroke and its optional authored end. */
export interface IHumanVoiceStrumTail {
  crossing: number;
  envelope: IHumanVoiceStrum | undefined;
}
