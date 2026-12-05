import type { IHumanVoiceStrum as IPrepareHumanVoiceStrumHumanVoiceStrum } from "./IHumanVoiceStrum";
import type { IHumanVoiceStrumTail as IPrepareHumanVoiceStrumHumanVoiceStrumTail } from "./IHumanVoiceStrumTail";
import { badStrum as prepareHumanVoiceStrumBadStrum } from "./badStrum";

/** Admit the envelope after crossing times are known, including adjacent default strums. */
export function checkHumanVoiceStrum(
  envelope: IPrepareHumanVoiceStrumHumanVoiceStrum | undefined,
  first: number,
  last: number,
  previous: IPrepareHumanVoiceStrumHumanVoiceStrumTail | undefined,
): IPrepareHumanVoiceStrumHumanVoiceStrumTail {
  if (envelope !== undefined && !(envelope.start < first && last < envelope.end))
    throw prepareHumanVoiceStrumBadStrum(`strums[${envelope.index}]`, [envelope.start, first, last, envelope.end],
      "the strum must start before its first crossing and finish after its last crossing");
  const authored: IPrepareHumanVoiceStrumHumanVoiceStrum | undefined = envelope ?? previous?.envelope;
  if (authored !== undefined && previous !== undefined) {
    const next: number = envelope?.start ?? first;
    const end: number = previous.envelope?.end ?? previous.crossing;
    if (next <= end)
      throw prepareHumanVoiceStrumBadStrum(`strums[${authored.index}]`, [end, next], "the same sounding finger needs time between consecutive strums");
  }
  return { crossing: last, envelope };
}
