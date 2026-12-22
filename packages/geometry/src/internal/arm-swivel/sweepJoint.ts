import type { ArmSwivelArcs } from "./ArmSwivelArcs";
import type { IArmSwivelLimit } from "./IArmSwivelLimit";
import type { IArmSwivelRefusal } from "./IArmSwivelRefusal";
import type { IArmSwivelUndecided } from "./IArmSwivelUndecided";
import type { ISweptJoint } from "./ISweptJoint";
import type { ISwivelBreak } from "./ISwivelBreak";

/**
 * Read one joint once in every piece of the turn between two breaks.
 *
 * Admission cannot change inside a piece, so its middle decides it. Refused
 * neighbours are joined, since a break may be no crossing at all.
 */
export function sweepJoint(joint: ISweptJoint): ArmSwivelArcs.ISwept {
  const breaks: ISwivelBreak[] = joint.breaks
    .flatMap(({ from, to, bound }): ISwivelBreak[] => {
      const turn: number = 360 * Math.floor(from / 360);
      return to - turn <= 360
        ? [{ from: from - turn, to: to - turn, bound }]
        : [
            { from: from - turn, to: 360, bound },
            { from: 0, to: to - turn - 360, bound },
          ];
    })
    .sort((a, b) => a.from - b.from);
  const refused: IArmSwivelRefusal[] = [];
  const undecided: IArmSwivelUndecided[] = [];
  let cursor: number = 0;
  for (const { from, to, bound } of [
    ...breaks,
    { from: 360, to: 360, bound: 0 },
  ]) {
    if (from > cursor) {
      const limits: IArmSwivelLimit[] = joint.read((cursor + from) / 2);
      const last: IArmSwivelRefusal | undefined = refused[refused.length - 1];
      if (limits.length !== 0)
        if (last !== undefined && last.to === cursor)
          refused[refused.length - 1] = {
            ...last,
            to: from,
            limits: joined(last.limits, limits),
          };
        else refused.push({ joint: joint.bone, from: cursor, to: from, limits });
    }
    if (to > from)
      undecided.push({ joint: joint.bone, from, to, boundDegrees: bound });
    cursor = Math.max(cursor, to);
  }
  return { refused, undecided };
}

/** The greatest excess of each axis in either list. */
function joined(
  a: readonly IArmSwivelLimit[],
  b: readonly IArmSwivelLimit[],
): IArmSwivelLimit[] {
  const greatest = new Map<IArmSwivelLimit["axis"], IArmSwivelLimit>();
  for (const limit of [...a, ...b])
    if (limit.excessDegrees > (greatest.get(limit.axis)?.excessDegrees ?? 0))
      greatest.set(limit.axis, limit);
  return [...greatest.values()];
}
