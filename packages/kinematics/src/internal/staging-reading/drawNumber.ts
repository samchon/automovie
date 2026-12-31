import {
  AutoMovieGeometryRandom,
  AutoMovieGeometryMath,
  AutoMovieGeometryRigReadingOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieNumberDrawn,
  IAutoMovieStagingManner,
} from "@automovie/interface";

import { drawCutNormal } from "../normal-drawing/drawCutNormal";
import { BESIDE_PASSES } from "./BESIDE_PASSES";
import type { IDrawOrigin } from "./IDrawOrigin";
import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import type { IReadingScope } from "./IReadingScope";
import { admitManner } from "./admitManner";
import { canonicalValue } from "./canonicalValue";
import { findManners } from "./findManners";
import { numberBodyIds } from "./numberBodyIds";

/**
 * Draw a number by its law.
 *
 * The draw depends on the seed, on the key and on the occurrence or the body, so no other
 * statement changes it. A number of a manner is drawn for the statement that asks for it.
 *
 * @param entry The occurrence for which it is drawn.
 * @param segments Where the number is written, in the statement or in a manner.
 * @param origin The moment in which it is written. Absent, it stands in none.
 * @returns Its mean without a seed, and `null` with the fault in the report.
 */
export function drawNumber(
  reading: IReading,
  entry: IReadingEntry,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  value: IAutoMovieNumberDrawn,
  origin?: IDrawOrigin,
): number | null {
  const { report } = reading;
  const { law, mean, deviation, most = Infinity, per } = value;
  const sound: readonly boolean[] = [
    AutoMovieGeometryRigReadingOperations.checkNumber(report, [...segments, "deviation"], deviation, {
      least: 0,
    }),
    AutoMovieGeometryRigReadingOperations.checkNumber(report, [...segments, "most"], value.most, { least: 0 }),
    law !== "lognormal" || AutoMovieGeometryRigReadingOperations.checkNumber(report, [...segments, "mean"], mean, { above: 0 }),
  ];
  if (sound.includes(false)) return null;
  const holder: IReadingEntry = holds(entry)
    ? entry
    : reading.manners.find(holds)!;
  const seeded: readonly IReadingEntry[] = holder.node.type === "manner"
    ? [holder]
    : value.seed === undefined
      ? findManners(
          reading,
          entry,
          ({ seed: own }): boolean => own !== undefined,
          numberBodyIds,
        )
      : [];
  const manner: IReadingEntry | null = holder.node.type === "manner"
    ? holder
    : admitManner(reading, entry, segments, "a seed", seeded);
  const { seed: general, body } = (manner?.node ??
    {}) as Partial<IAutoMovieStagingManner>;
  const seed: number | undefined = value.seed ?? general;
  if (seed === undefined) return mean;
  const key: string = value.key ??
    (origin === undefined
      ? segments.slice(holder.segments.length)
      : [canonicalValue(reading, origin.moment), ...segments.slice(origin.depth)]
    ).join(".");
  const names: readonly string[] | null = per === "body"
    ? bodyNames(body)
    : per === "pass"
      ? passNames()
      : [...entry.address.path, ...entry.address.passes.map(String)];
  if (names === null) return null;
  if (deviation === 0 || most === 0) return mean;
  const draw: number = AutoMovieGeometryRandom.createRandom(AutoMovieGeometryRandom.deriveSeed(String(seed), ...names, key)).float(
    0,
  );
  if (law === "even") return mean + Math.min(deviation, most) * (2 * draw - 1);
  if (law === "normal") {
    const limit: number = most / deviation;
    return mean + deviation * drawCutNormal(draw, -limit, limit);
  }
  const least: number = most >= mean
    ? -Infinity
    : AutoMovieGeometryMath.log((mean - most) / mean) / deviation;
  const upper: number = most === Infinity
    ? Infinity
    : AutoMovieGeometryMath.log((mean + most) / mean) / deviation;
  const drawn: number = mean *
    AutoMovieGeometryMath.exp(deviation * drawCutNormal(draw, least, upper));
  return Math.min(mean + most, Math.max(mean - most, drawn));

  function holds({ segments: own }: IReadingEntry): boolean {
    return own.every(
      (step: string | number, index: number): boolean => segments[index] === step,
    );
  }

  /** The pass of the innermost cycle around the occurrence, or the staging outside every cycle. */
  function passNames(): readonly string[] {
    let scope: IReadingScope | null = entry.scope;
    while (scope !== null && scope.cycle === null) scope = scope.parent;
    if (scope === null) return ["pass"];
    const { address } = scope.cycle!.entry;
    return [
      "pass",
      ...address.path,
      ...address.passes.map(String),
      String(scope.beside === undefined ? scope.pass : BESIDE_PASSES[scope.beside]),
    ];
  }

  /** The one body to which the number belongs. */
  function bodyNames(known: string | undefined): readonly string[] | null {
    const { node } = entry;
    // A body start uses its body id as a group id. A shared input belongs to a real group.
    const stated: string | undefined = known ??
      ("body" in node ? node.body : node.type === "group" && entry.shared === undefined ? node.id : undefined);
    if (stated !== undefined) return identify(stated);
    const ids: readonly string[] = Array.from(numberBodyIds(entry));
    if (ids.length === 1) return identify(ids[0]!);
    AutoMovieGeometryRigReadingOperations.addFinding(report, {
      kind: "ambiguous",
      segments: [...segments, "per"],
      value: per,
      expected: "A statement of one body",
      reason: `"${node.id}" names ${ids.length === 0 ? "no body" : ids.map((id: string): string => `"${id}"`).join(" and ")}, so nothing tells whose number it is.`,
      fix: "Draw for each occurrence, or give the seed by a manner of the body.",
    });
    return null;

    function identify(id: string): readonly string[] {
      return entry.shared === undefined ? [id] : [id, entry.shared];
    }
  }
}
