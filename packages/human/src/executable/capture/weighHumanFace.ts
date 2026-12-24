import { HUMAN_EXPRESSIONS } from "../../internal/face-channels/HUMAN_EXPRESSIONS";

/** The channels that a named expression moves, each by its share of the strength. */
export function weighHumanFace(
  expression: string,
  strength: number = 1,
): Readonly<Record<string, number>> {
  return Object.fromEntries(
    (HUMAN_EXPRESSIONS[expression] ?? []).map(([channel, share]) => [channel, share * strength]),
  );
}
