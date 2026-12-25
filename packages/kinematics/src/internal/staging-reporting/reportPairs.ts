import type { IAutoMovieStagingReportPair } from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { IPairTable } from "../clearance-measuring/IPairTable";
import { preparePairTable } from "../clearance-measuring/preparePairTable";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import type { IAskedPair } from "./IAskedPair";
import type { IPairFinding } from "./IPairFinding";
import type { ISolidUnit } from "./ISolidUnit";
import { boundLinks } from "./boundLinks";
import { findPassages } from "./findPassages";
import { findRigRules } from "./findRigRules";
import { joinPairs } from "./joinPairs";
import { listedGap } from "./listedGap";
import { placeUnits } from "./placeUnits";
import { readPairs } from "./readPairs";
import { recallPair } from "./recallPair";

/**
 * Tell which bodies came too near to each other, which touch as they are stated to, which could
 * not be decided and of which nobody looked at the distance.
 *
 * Every two bodies that exist at one time are a pair, and each body with itself. Two that both
 * never move are left out, because nothing in the staging changes them. What a pair has to
 * keep changes with time, so the time is cut wherever that can change, and each part is read
 * for itself.
 *
 * What the last check has read of a pair is taken from there. A stated touch is read here,
 * because the check does not keep when it begins and ends.
 *
 * @param near Whether pairs are told that came near and kept their distance all the same.
 *   Then every pair is read here, up to that distance.
 * @param measured What the last check read of the same movement.
 */
export function reportPairs(
  context: IMeasureContext,
  near: boolean,
  measured: readonly AutoMovieKinematicsClearanceMeasuring.IMeasured[],
): readonly IAutoMovieStagingReportPair[] {
  const { motion, staging } = context;
  const { time } = staging.staging.tolerance;
  const { all, during, meetings, moves, times }: IPairTable = preparePairTable(
    context,
    staging.bodies.map(({ rig }) => findRigRules(rig)),
  );

  const findings: readonly IPairFinding[] = times.flatMap((interval) => {
    const { lawOf, present, units }: IPairTable.IDuring = during(interval);
    const untested = (
      a: number,
      b: number,
      part: string | null,
      missing: string,
    ): IPairFinding => ({
      a, b, statement: -1, part, interval, least: null, worst: null, outcome: { type: "untested", missing },
    });
    const missing: IPairFinding[] = [];
    for (const [index, a] of present.entries())
      for (const b of present.slice(index + 1)) {
        const empty: number | undefined = [a, b].find((body) => !units.some((
          unit,
        ) => unit.body === body));
        if (empty !== undefined && (moves[a] || moves[b]))
          missing.push(untested(a, b, null, `solids of ${staging.bodies[empty]!.id}`));
      }

    const distance = boundLinks(motion, present, interval);
    const asked: IAskedPair[] = [];
    const recalled: IPairFinding[] = [];
    // The units stand in the order of the bodies, so the first one of a pair is of the lower body.
    for (const [a, one] of units.entries())
      for (const [step, other] of units.slice(a + 1).entries()) {
        if (!moves[one.body] && !moves[other.body]) continue;
        const law = lawOf(one, other);
        if (typeof law === "string")
          missing.push(untested(one.body, other.body, null, law));
        else if (
          law && (law.type === "inside" || distance(one.body, one.link, other.body, other.link) <= listedGap(law, near))
        ) {
          const known = near || law.type === "inside" || (law.type === "solid" && law.statement >= 0)
            ? null
            : recallPair(measured, law, one, other, interval);
          if (known === null) asked.push({ a, b: a + 1 + step, law });
          else
            recalled.push(...known.map((found): IPairFinding => ({
              a: one.body, b: other.body, statement: law.statement, part: nameLinks(context, all, one, other), ...found,
            })));
        }
      }
    if (asked.length === 0) return [...missing, ...recalled];
    // Filter `units` to only those referenced by `asked` so placeUnits never prepares unasked bodies.
    const usedIndex: Map<number, number> = new Map();
    const askedUnits: ISolidUnit[] = [];
    const remap = (index: number): number => {
      const hit: number | undefined = usedIndex.get(index);
      if (hit !== undefined) return hit;
      const next: number = askedUnits.length;
      usedIndex.set(index, next);
      askedUnits.push(units[index]!);
      return next;
    };
    const remappedAsked: readonly IAskedPair[] = asked.map(({ a, b, law }) => ({
      a: remap(a),
      b: remap(b),
      law,
    }));
    const placed = placeUnits(motion, askedUnits, interval);
    const nameOf = ({ a, b }: IAskedPair): string | null => nameLinks(context, all, askedUnits[a]!, askedUnits[b]!);
    return [
      ...missing,
      ...recalled,
      ...readPairs(placed, remappedAsked, interval, near).map((
        { pair, ...found },
      ): IPairFinding => ({
        a: askedUnits[pair.a]!.body, b: askedUnits[pair.b]!.body, statement: pair.law.statement,
        // What is only told is told once for both bodies. What is wrong names its links.
        part: found.outcome.type === "met" ? null : nameOf(pair),
        ...found,
      })),
    ];
  });
  return joinPairs([...findings, ...findPassages(context, meetings)], time).map(
    ({ a, b, interval, least, outcome, part, statement, worst }) => ({
      a: staging.bodies[a]!.id,
      b: staging.bodies[b]!.id,
      meeting: statement < 0 ? null : staging.statements[statement]!.address,
      least: least === null ? null : { value: least, unit: "m" },
      answer: { interval, part, outcome, worst },
    }),
  );
}

/** The ids of both links, or `null` where each body has solids on one link alone. */
function nameLinks(
  { staging }: IMeasureContext,
  all: readonly ISolidUnit[],
  a: ISolidUnit,
  b: ISolidUnit,
): string | null {
  const isSingle = ({ body, link }: ISolidUnit): boolean => all.every(
    (unit) => unit.body !== body || unit.link === link,
  );
  if (isSingle(a) && isSingle(b)) return null;
  const nameOf = ({ body, link }: ISolidUnit): string => staging.bodies[body]!.rig.links[link]!.id;
  return `${nameOf(a)} and ${nameOf(b)}`;
}
