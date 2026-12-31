import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieStaging,
} from "@automovie/interface";

import type { IReading } from "./IReading";
import type { IReadingDecisions } from "./IReadingDecisions";
import { rankOrdinals } from "./rankOrdinals";

/** Begin to read a staging: number its bodies and make its first two moments. */
export function createReading(
  producer: string,
  staging: IAutoMovieStaging,
  rigs: Readonly<Record<string, IAutoMovieResolvedRig | null>>,
  decisions: IReadingDecisions,
  closed: boolean = false,
  onOccurrence?: IReading["onOccurrence"],
  debit?: IReading["debit"],
): IReading {
  const bodies: Map<string, number> = new Map<string, number>();
  const reading: IReading = {
    ...(onOccurrence && { onOccurrence }),
    ...(debit && { debit }),
    staging,
    bodies,
    closed,
    decisions,
    report: AutoMovieGeometryRigReadingOperations.openReport(producer),
    rigs: staging.bodies.map(({ id }): IAutoMovieResolvedRig | null =>
      Object.hasOwn(rigs, id) ? rigs[id]! : null,
    ),
    top: {
      parent: null,
      holder: null,
      label: null,
      entries: new Map(),
      cycle: null,
      pass: 0,
    },
    entries: [],
    expansion: { passes: 0 },
    numbered: [],
    manners: [],
    durations: [],
    tracks: [],
    approaches: [],
    derived: new Map(),
    bases: new Map(),
    named: new Map(),
    open: [],
    order: null,
    layouts: new Map(),
    rests: new Map(),
    ordinals: rankOrdinals(staging.statements, debit),
    usedValues: new Set(),
    moments: (["begin", "end"] as const).map((side) => ({
      statement: null,
      side,
      second: side === "begin" ? 0 : null,
      between: null,
      shift: 0,
    })),
  };
  staging.bodies.forEach(({ id }, index: number): void => {
    const first: number | undefined = bodies.get(id);
    if (first === undefined) bodies.set(id, index);
    else
      AutoMovieGeometryRigReadingOperations.addFinding(reading.report, {
        kind: "duplicate",
        segments: ["bodies", index, "id"],
        value: id,
        expected: "An id that no other body has",
        reason: `"${id}" already names the body at bodies.${first}.`,
        fix: "Give one of both another id.",
      });
    if (first === undefined && reading.rigs[index] === null)
      AutoMovieGeometryRigReadingOperations.addFinding(reading.report, {
        kind: "reference",
        segments: ["bodies", index, "rig"],
        value: id,
        expected: "A rig that was admitted",
        reason: `The rig of "${id}" was refused or not given.`,
        fix: "Correct the rig. What names a part of it was not examined.",
      });
  });
  return reading;
}
