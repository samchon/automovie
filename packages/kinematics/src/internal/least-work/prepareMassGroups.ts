import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { massGroup } from "../frame-reading/massGroup";
import type { IMeasureBound } from "../motion-measuring/IMeasureBound";
import { BOUND_ROUNDING } from "../staged-motion/BOUND_ROUNDING";
import { bindLead } from "../staged-motion/bindLead";
import type { prepareRelations } from "../statement-measuring/prepareRelations";

/**
 * Prepare to list some bodies with all that they carry over a part without the begin or the end of a relation.
 *
 * A relation carries its second side while its lead is above 0, and its first side while it is below 1. So a
 * lead that changes keeps the group while it stays between both, however it goes. The group is asked twice,
 * once with what surely carries all along the part and once with all that can carry in it. Where both are the
 * same, the group stands.
 *
 * @param relationsAt Gives the relations that hold at a second.
 * @returns The group, `shorter` where a shorter part from the same begin has one, and `null` where a lead lets a
 *   body go or takes it up right behind the begin.
 */
export function prepareMassGroups(
  staging: IAutoMovieResolvedStaging,
  seconds: Float64Array,
  relationsAt: ReturnType<typeof prepareRelations>,
): (bodies: Int32Array, part: IAutoMovieMotionInterval) => readonly number[] | "shorter" | null {
  /** The leads that change, by the first side of their relation. One without a key that comes stays as it is read. */
  const leads: Map<IAutoMovieResolvedFrame, IMeasureBound> = new Map();
  for (const resolved of staging.statements) {
    const { statement, frames } = resolved;
    if (statement.type !== "relation" || typeof statement.lead !== "object") continue;
    const lead: IMeasureBound | null = bindLead(resolved, statement.lead, seconds);
    if (lead !== null) leads.set(frames[0]!, lead);
  }
  return (bodies, part) => {
    const sure: AutoMovieKinematicsFrameReading.IRelation[] = [];
    const possible: AutoMovieKinematicsFrameReading.IRelation[] = [];
    let begins: boolean = true;
    for (const one of relationsAt(part.start, "right")) {
      const lead: IMeasureBound | undefined = leads.get(one.a);
      if (lead === undefined) {
        sure.push(one);
        possible.push(one);
        continue;
      }
      const { least, greatest } = rangeOf(lead, part);
      // A lead that eases to a key can miss its value by the rounding of the cubic.
      const near: number = least === greatest ? 0 : BOUND_ROUNDING;
      sure.push(...carrying(one, least > near, greatest < 1 - near));
      possible.push(...carrying(one, greatest > 0, least < 1));
      const [, ...rates]: readonly number[] = Array.from(lead.from(part.start));
      begins &&= (one.lead > near && one.lead < 1 - near) || rates.every((rate: number): boolean => rate === 0);
    }
    const group: readonly number[] = massGroup(possible, bodies);
    if (massGroup(sure, bodies).length === group.length) return group;
    return begins ? "shorter" : null;
  };
}

/** State a relation by a lead that carries its second side, its first side or both, or leave it out. */
function carrying(
  { a, b }: AutoMovieKinematicsFrameReading.IRelation,
  second: boolean,
  first: boolean,
): readonly AutoMovieKinematicsFrameReading.IRelation[] {
  return second || first ? [{ a, b, lead: second ? (first ? 1 / 2 : 1) : 0 }] : [];
}

/** The extremes of a lead over a part, cubic by cubic. */
function rangeOf(
  { cuts, from }: IMeasureBound,
  { start, end }: IAutoMovieMotionInterval,
): { readonly least: number; readonly greatest: number } {
  const seconds: readonly number[] = [start, ...cuts.filter((cut: number): boolean => cut > start && cut < end), end];
  let [least, greatest]: [number, number] = [Infinity, -Infinity];
  for (let piece: number = 1; piece < seconds.length; ++piece) {
    const [begin, finish]: readonly [number, number] = [seconds[piece - 1]!, seconds[piece]!];
    const range = AutoMovieGeometryCubicPieceOperations.cubicRange(from(begin), 0, 0, finish - begin, 0);
    least = Math.min(least, range.least);
    greatest = Math.max(greatest, range.greatest);
  }
  return { least, greatest };
}
