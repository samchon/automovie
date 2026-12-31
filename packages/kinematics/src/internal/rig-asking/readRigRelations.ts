import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigLink,
  IAutoMovieRigRelation,
} from "@automovie/interface";

import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IRelationAsk } from "./IRelationAsk";
import type { IRelationMeasure } from "./IRelationMeasure";
import type { IRelationPair } from "./IRelationPair";
import type { IRelationPiece } from "./IRelationPiece";
import { measureCover } from "./measureCover";
import { refuseAsking } from "./refuseAsking";

/**
 * Find the parts that relations name, and make a pair of each part of one side with each
 * of the other one.
 *
 * A relation of which something cannot be read has no pair and says what is missing, so
 * all the others are still asked.
 *
 * @param errors Receives every name that the rig does not have, and every number that
 *   makes no relation.
 */
export function readRigRelations(
  rig: IAutoMovieResolvedRig,
  relations: readonly IAutoMovieRigRelation[],
  errors: StagedFinding[],
): readonly IRelationAsk[] {
  const links: ReadonlyMap<string, IAutoMovieRigLink> = new Map(
    rig.rig.links.map((link) => [link.id, link]),
  );
  const pieces: Map<string, IRelationPiece> = new Map();
  for (const [link, { id }] of rig.links.entries()) {
    const { solids, drawn }: IAutoMovieRigLink = links.get(id)!;
    pieces.set(id, {
      name: id,
      link,
      solids,
      drawn: drawn === undefined ? 0 : drawn,
    });
  }
  // Where a solid has the id of a link, the solid is meant, as in the admission of the rig.
  for (const { link, solids, drawn } of [...pieces.values()])
    for (const solid of solids)
      pieces.set(solid.id, { name: solid.id, link, solids: [solid], drawn });

  return relations.map((relation, index): IRelationAsk => {
    const { id } = relation;
    const tolerance: number = relation.type === "inside"
      ? relation.tolerance
      : relation.tolerance ?? AutoMovieGeometryRigReadingOperations.PLACEMENT_ACCURACY;
    const at: readonly (string | number)[] = ["relations", index];
    /** What keeps this relation from being asked. */
    const lacks: string[] = [];
    const untested = (missing: string): IRelationAsk => ({ id, tolerance, pairs: [], missing });
    if (tolerance <= 0 || tolerance === Infinity) {
      lacks.push("A length above 0 by which it may be missed.");
      errors.push(refuseAsking([...at, "tolerance"], {
        kind: "range", value: tolerance, expected: "A length above 0",
        reason: `The relation "${id}" may be missed by ${tolerance} metres, and a proof needs room above 0.`,
        fix: "State the length by which the relation may be missed.",
      }));
    }
    if (relation.type === "covered") {
      for (const side of ["of", "on"] as const)
        if (!rig.sites.some((site) => site.id === relation[side]))
          refuseName([...at, side], relation[side], "a site", lacks);
      if (lacks.length > 0) return untested(lacks.join(" "));
      const measure: IRelationMeasure | string = measureCover(rig, relation);
      if (typeof measure === "string") return untested(measure);
      const a: IRelationPiece = { name: relation.of, link: measure.a, solids: [], drawn: 0 };
      const b: IRelationPiece = { name: relation.on, link: measure.b, solids: [], drawn: 0 };
      return { id, tolerance, pairs: [{ type: "measured", a, b, gap: 0, drawn: 0, measure }], missing: null };
    }
    if (Math.abs(relation.gap) === Infinity) {
      lacks.push("A gap that a distance can have.");
      errors.push(refuseAsking([...at, "gap"], {
        kind: "range", value: relation.gap, expected: "A finite length",
        reason: `The relation "${id}" asks for a gap of ${relation.gap} metres.`,
        fix: "State a gap that a distance can have.",
      }));
    }
    const [first, second]: readonly IRelationPiece[][] = relation.type === "apart"
      ? [find(relation.a, [...at, "a"], lacks), find(relation.b, [...at, "b"], lacks)]
      : [find(relation.group, [...at, "group"], lacks), find(relation.volume, [...at, "volume"], lacks)];
    if (lacks.length > 0) return untested(lacks.join(" "));
    const bare: IRelationPiece | undefined = [...first!, ...second!].find((
      { solids },
    ) => solids.length === 0);
    if (bare !== undefined)
      return untested(`The solids of link "${bare.name}".`);
    if (relation.type === "apart") {
      const seenPairs: Set<string> = new Set();
      const pairs: IRelationPair[] = [];
      for (const a of first!) {
        for (const b of second!) {
          if (a.name === b.name) continue;
          const pairKey: string =
            a.name < b.name ? `${a.name}\0${b.name}` : `${b.name}\0${a.name}`;
          if (seenPairs.has(pairKey)) continue;
          seenPairs.add(pairKey);
          pairs.push(pairOf("apart", a, b, relation.gap));
        }
      }
      return { id, tolerance, pairs, missing: null };
    }
    // Solids of one link hold the group together, so they are one room.
    if (new Set(second!.map(({ link }) => link)).size > 1)
      return untested(`A room whose walls stand on more than one link, as in "${id}".`);
    const room: IRelationPiece = { ...second![0]!, solids: [...new Set(second!.flatMap((
      { solids },
    ) => solids))] };
    return { id, tolerance, pairs: first!.map((a) => pairOf("inside", a, room, relation.gap)), missing: null };
  });

  function pairOf(
    type: "apart" | "inside",
    a: IRelationPiece,
    b: IRelationPiece,
    gap: number,
  ): IRelationPair {
    // What is drawn around a wall lies outside of it and takes nothing from the room.
    const drawn: number = type === "apart" ? a.drawn + b.drawn : a.drawn;
    return { type, a, b, gap: gap + drawn, drawn, measure: null };
  }

  function find(
    names: readonly string[],
    segments: readonly (string | number)[],
    lacks: string[],
  ): IRelationPiece[] {
    if (names.length === 0) {
      lacks.push(`A link or a solid in "${segments[segments.length - 1]!}".`);
      errors.push(
        refuseAsking(segments, {
          kind: "missing",
          value: null,
          expected: "The id of one link or solid at least",
          reason: "A group without a part keeps nothing.",
          fix: "Name what the relation is about.",
        }),
      );
    }
    return names.flatMap((name, index) => {
      const piece: IRelationPiece | undefined = pieces.get(name);
      if (piece !== undefined) return [piece];
      refuseName([...segments, index], name, "a link or a solid", lacks);
      return [];
    });
  }

  function refuseName(
    segments: readonly (string | number)[],
    name: string,
    kind: string,
    lacks: string[],
  ): void {
    lacks.push(`"${name}", which is not ${kind} of the rig.`);
    errors.push(
      refuseAsking(segments, {
        kind: "reference",
        value: name,
        expected: `The id of ${kind} of ${rig.rig.id}`,
        reason: `The rig ${rig.rig.id} has no "${name}" that is ${kind}.`,
        fix: `Name ${kind} of the rig.`,
      }),
    );
  }
}
