import type { IHumanTrunk } from "./IHumanTrunk";

/** Points of half a sketch of the trunk, from the back to the front. */
const HALF: number = 37;

/** Keep the tips of a fitted tape and a chord on either side of each.
 * Split the local five-degree interval without doubling every outline.
 */
export function humanTrunkTurns(bust: IHumanTrunk["bust"], mound?: IHumanTrunk["tube"]["mound"]): number[] {
  const step = 180 / (HALF - 1);
  const turns = Array.from({ length: HALF }, (_, i) => -90 + step * i);
  for (const turn of bust ? [bust.side.turn, bust.turn] : []) {
    const i = turns.findIndex((one) => one >= turn);
    if (i <= 0 || turn === 90) continue;
    const nearest = turn - turns[i - 1]! < turns[i]! - turn ? i - 1 : i;
    let at = i;
    if (Math.abs(turns[nearest]! - turn) < step / 4) {
      const knot = turns[nearest]!;
      if (knot === turn) at = nearest;
      else if (knot === 0 || Math.abs(knot) === 90 || knot === bust?.side.turn)
        turns.splice(i, 0, turn);
      else {
        turns[nearest] = turn;
        at = nearest;
      }
    } else turns.splice(i, 0, turn);
    const peak = turns[at]!;
    const upper = turns[at + 1];
    const lower = turns[at - 1];
    // At the front the two chords estimate one nearly level maximum.
    // Give them equal angular spans so the denser side cannot pull the
    // apparent crest towards it. Reuse neighbours within half a step
    // and keep the axes and the neck landmark where they are.
    if (bust && peak === bust.turn && peak > step && peak < 90 - step &&
      Math.abs(peak - bust.side.turn) > step) {
      const first = peak - lower! <= step / 2 ? at - 1 : at;
      const last = upper! - peak <= step / 2 ? at + 1 : at;
      turns.splice(first, last - first + 1, peak - step / 3, peak, peak + step / 3);
      continue;
    }
    if (upper !== undefined && upper - peak > step / 2)
      turns.splice(at + 1, 0, (peak + upper) / 2);
    if (lower !== undefined && peak - lower > step / 2)
      turns.splice(at, 0, (peak + lower) / 2);
  }
  if (mound && mound.height > 0) {
    // The tape endpoint constrains breadth. The maximum projection
    // can lie on another ray, especially when the sternum is oblique.
    // Keep both plus the attachment limits in the same wall drawing.
    for (const turn of [mound.direction - mound.half, mound.direction, mound.direction + mound.half]) {
      if (turn <= -90 || turn >= 90) continue;
      const i = turns.findIndex((one) => one >= turn);
      if (turns[i] !== turn) turns.splice(i, 0, turn);
    }
  }
  return turns;
}
