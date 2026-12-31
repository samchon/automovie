import type {
  IAutoMovieResolvedStaging,
  IAutoMovieStagingMeasure,
} from "@automovie/interface";

import { coordinateFreedomOf } from "../motion-measuring/coordinateFreedomOf";
import type { IReadSource } from "./IReadSource";
import type { IStatementSources } from "./IStatementSources";
import { MEASURE_FIELDS } from "./MEASURE_FIELDS";
import type { ResolvedAtom } from "./ResolvedAtom";
import { addFrameEnds } from "./addFrameEnds";
import { addMassEnds } from "./addMassEnds";
import { addSetEnds } from "./addSetEnds";
import { coordinateUnknowns } from "./coordinateUnknowns";
import { openSource } from "./openSource";
import type { prepareSolidOwners } from "./prepareSolidOwners";

/**
 * Add what the measures and the predicates among some fields read.
 *
 * Each measure compares its own parts. Whether a statement holds, or whether a frame is
 * taken, is told by names alone and reads no place.
 *
 * @param roots The numbering, by `numberUnknowns`.
 */
export function addMeasures(
  staging: IAutoMovieResolvedStaging,
  roots: Int32Array,
  sources: IStatementSources,
  ownersOf: ReturnType<typeof prepareSolidOwners>,
  atoms: readonly ResolvedAtom[],
): void {
  const known: Map<object, IReadSource> = new Map<object, IReadSource>();
  for (const atom of atoms) {
    if (atom.type === "statement") sources.statements.add(atom.statement);
    const measure = atom.owner as unknown as IAutoMovieStagingMeasure;
    if (measure.type in MEASURE_FIELDS === false) continue;
    const source: IReadSource = known.get(measure) ??
      openSource(sources.compared);
    known.set(measure, source);
    switch (atom.type) {
      case "frame":
        addFrameEnds(staging, sources, source, atom.frame);
        break;
      case "set":
        addSetEnds(staging, sources.carried, source, atom.set, ownersOf);
        break;
      case "coordinate":
        source.unknowns.push(...coordinateUnknowns(staging, roots, atom.use));
        break;
      case "body":
        if (measure.type === "support" || measure.type === "power")
          addMassEnds(staging, sources.masses, source, [atom.body]);
        else if (measure.type === "comfort" && measure.by === undefined)
          source.unknowns.push(...comfortable(atom.body));
        break;
      case "statement":
        for (const frame of staging.statements[atom.statement]!.frames)
          addFrameEnds(staging, sources, source, frame);
        break;
      case "moment":
        break;
    }
  }

  function comfortable(body: number): readonly number[] {
    const { rig } = staging.bodies[body]!;
    const stated: readonly number[] = [...rig.coordinates.keys()].filter(
      (number) => coordinateFreedomOf(rig, number)?.comfort !== undefined,
    );
    return coordinateUnknowns(staging, roots, {
      body,
      coordinates: Int32Array.from(stated),
      shares: null,
    });
  }
}
