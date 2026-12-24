import type { IStagedCase } from "./IStagedCase";
import { playRows } from "./playRows";
import { standingCase } from "./standingCase";
import { shoulders } from "../../../internal/expression/shoulders";

/**
 * A laugh shakes the chest and opens the mouth twice, a scream and a shout open it once and lay
 * the head back.
 *
 * All weights, degrees and seconds are chosen.
 */
export function voiceCases(): readonly IStagedCase[] {
  const laughs = (jawOpen: number, chest: number): playRows.IShown => ({ jawOpen, "chest.flexion": chest, ...shoulders({ up: 1.5 * chest }) });
  return [
    standingCase("expression-laugh", 1.7, () => [playRows("voice", 0.3, [
      [0, laughs(0, 0)], [0.2, laughs(0.1, 0)], [0.15, laughs(0.5, 4)], [0.2, laughs(0.1, 0)], [0.15, laughs(0.4, 3)], [0.2, laughs(0.1, 0)], [0.3, laughs(0, 0)],
    ])]),
    ...([["scream", 0.85, -10], ["shout", 0.6, -6]] as const).map(([kind, jawOpen, head]) => {
      const [still, voiced] = [{ jawOpen: 0, "head.flexion": 0, ...shoulders({}) }, { jawOpen, "head.flexion": head, ...shoulders({ up: -head }) }];
      return standingCase(`expression-vocalize-${kind}`, 1.8, () => [playRows("voice", 0.3, [[0, still], [0.25, voiced], [0.6, voiced], [0.35, still]])]);
    }),
  ];
}
