import type {
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionInterval,
} from "@automovie/interface";

import type { HumanGroupPreparedTranslation } from "./HumanGroupPreparedTranslation";
import type { IHumanGroupArticulation } from "./IHumanGroupArticulation";
import type { IHumanGroupEdge as IEdge } from "./IHumanGroupEdge";
import type { IHumanGroupEndpoint as IEndpoint } from "./IHumanGroupEndpoint";
import type { IHumanGroupPairPhases } from "./IHumanGroupPairPhases";
import type { IHumanGroupPlaced } from "./IHumanGroupPlaced";
import type { IHumanGroupPlacedEdge as IPlacedEdge } from "./IHumanGroupPlacedEdge";
import type { IHumanGroupPose as IGroupPose } from "./IHumanGroupPose";
import { NO_EDGES } from "./NO_EDGES";
import { admitHumanGroupArticulation } from "./admitHumanGroupArticulation";
import { admitHumanGroupPhases } from "./admitHumanGroupPhases";
import { alignHumanGroupRoots } from "./alignHumanGroupRoots";
import { indexGroupContactPairs } from "./indexGroupContactPairs";
import { prepareHumanGroupEndpoint } from "./prepareHumanGroupEndpoint";
import { prepareHumanGroupPose } from "./prepareHumanGroupPose";
import { prepareHumanGroupRoleSpeeds } from "./prepareHumanGroupRoleSpeeds";
import { prepareHumanGroupTranslation } from "./prepareHumanGroupTranslation";
import { readHumanGroupPhaseBoundaries } from "./readHumanGroupPhaseBoundaries";
import { readHumanGroupTranslationCurve } from "./readHumanGroupTranslationCurve";
import { refuseHumanGroupContact as refuse } from "./refuseHumanGroupContact";
import { requireHumanGroupSpan } from "./requireHumanGroupSpan";

/** Stage the planar placement and bind the final display admission of each group. */
export function prepareHumanGroupContacts(
  people: readonly IAutoMovieMotionHumanSegment.IPerson[],
  declarations: readonly IAutoMovieMotionHumanPerformance.IGroupContacts[],
): () => ReadonlyMap<
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionHumanPerformanceState.IGroupContactSpan
> {
  const performers = new Map(
    people.map((person) => [person.performer.subject, person]),
  );
  const seen = new Set<string>();
  const groups = declarations.map((declaration, index) => {
    const axis = `groupContacts[${index}]`;
    const cast = new Map<string, IAutoMovieMotionHumanSegment.IPerson>();
    for (const subject of declaration.members) {
      const person = performers.get(subject);
      if (person === undefined || seen.has(subject))
        throw refuse(
          axis, subject, "each group member must name a distinct performer",
        );
      seen.add(subject);
      cast.set(subject, person);
    }
    if (cast.size < 3)
      throw refuse(axis, cast.size, "group contact requires at least three performers");
    let first = Infinity;
    let last = -Infinity;
    const participating = new Set<string>();
    const edges: IEdge[] = declaration.contacts.map((edge) => {
      const a = prepareHumanGroupEndpoint(axis, cast, edge.a);
      const b = prepareHumanGroupEndpoint(axis, cast, edge.b);
      if (
        a.subject === b.subject ||
        edge.start < 0 ||
        edge.end <= edge.start
      )
        throw refuse(
          axis, [edge.start, edge.end], "a contact needs two members and a positive film window",
        );
      first = Math.min(first, edge.start);
      last = Math.max(last, edge.end);
      participating.add(a.subject);
      participating.add(b.subject);
      return { a, b, start: edge.start, end: edge.end };
    });
    if (participating.size !== cast.size)
      throw refuse(axis, [...cast.keys()], "every group member needs a declared contact");
    if (declaration.anchor !== undefined)
      alignHumanGroupRoots(axis, cast, edges, declaration.anchor);
    return { axis, cast, edges, first, last };
  });
  return () => {
    const records = new Map<
      IAutoMovieMotionHumanSegment,
      IAutoMovieMotionInterval & {
        contacts: IAutoMovieMotionHumanPerformanceState.IGroupContact[];
      }
    >();
    for (const { axis, cast, edges, first, last } of groups) {
      const posed = new Map<string, IHumanGroupPlaced>();
      const endpoints = new Map<string, IEndpoint[]>(
        [...cast.keys()].map((subject) => [subject, []]),
      );
      for (const { a, b } of edges) {
        endpoints.get(a.subject)!.push(a);
        endpoints.get(b.subject)!.push(b);
      }
      for (const [subject, person] of cast) {
        const segment: IAutoMovieMotionHumanSegment = requireHumanGroupSpan(
          axis,
          person,
          first,
          last,
        );
        const translation: HumanGroupPreparedTranslation = prepareHumanGroupTranslation(
          readHumanGroupTranslationCurve(axis, person, segment, last),
          first,
        );
        const sites: readonly IEndpoint[] = endpoints.get(subject)!;
        const articulation: IHumanGroupArticulation | undefined = admitHumanGroupArticulation(
          axis,
          person,
          segment,
          sites,
          last,
        );
        const read: (time: number) => IGroupPose = prepareHumanGroupPose(
          axis,
          person,
          segment,
          sites,
        );
        const pose: IGroupPose = read(first);
        posed.set(subject, { segment, pose, translation, articulation, read });
        records.set(segment, { start: first, end: last, contacts: [] });
      }
      const placed: IPlacedEdge[] = edges.map((edge, index) => ({
        ...edge,
        index,
        aSite: posed.get(edge.a.subject)!.pose.site(edge.a),
        bSite: posed.get(edge.b.subject)!.pose.site(edge.b),
      }));
      const participants = [...posed];
      const pairs = indexGroupContactPairs(
        participants.map(([subject]): string => subject),
        placed,
      );
      // Every pair's phases are known before any is admitted, so each
      // articulated role bounds each distinct window it enters exactly once.
      const phases: IHumanGroupPairPhases[] = [];
      const incident: (readonly number[])[][] = participants.map(() => []);
      for (const [i, [, left]] of participants.entries()) {
        const row: ReadonlyMap<number, readonly IPlacedEdge[]> = pairs[i]!;
        for (let j = i + 1; j < participants.length; ++j) {
          const right: IHumanGroupPlaced = participants[j]![1];
          const edges: readonly IPlacedEdge[] = row.get(j) ?? NO_EDGES;
          const boundaries: readonly number[] | undefined = readHumanGroupPhaseBoundaries(
            left,
            right,
            edges,
            first,
            last,
          );
          if (boundaries !== undefined) {
            incident[i]!.push(boundaries);
            incident[j]!.push(boundaries);
          }
          phases.push({ i, j, edges, boundaries });
        }
      }
      const roles: IHumanGroupPlaced[] = participants.map(
        ([, placement], i): IHumanGroupPlaced =>
          placement.articulation === undefined
            ? placement
            : {
                ...placement,
                articulation: prepareHumanGroupRoleSpeeds(
                  placement.articulation,
                  incident[i]!,
                ),
              },
      );
      for (const { i, j, edges, boundaries } of phases)
        admitHumanGroupPhases(
          axis,
          participants[i]![0],
          roles[i]!,
          participants[j]![0],
          roles[j]!,
          edges,
          first,
          boundaries,
        );
      for (const edge of placed) {
        const { a, b, start, end } = edge;
        append(posed.get(a.subject)!.segment, a, b, start, end);
        append(posed.get(b.subject)!.segment, b, a, start, end);
      }
    }
    return records;

    function append(
      segment: IAutoMovieMotionHumanSegment,
      own: IEndpoint,
      other: IEndpoint,
      start: number,
      end: number,
    ): void {
      records.get(segment)!.contacts.push({
        start,
        end,
        contact: {
          kind: "bear",
          load: 0,
          part: own.part,
          region: own.region,
          start: (start - segment.offset) / segment.motion.end,
          end: (end - segment.offset) / segment.motion.end,
          support: {
            kind: "person",
            type: "region",
            subject: other.subject,
            region: other.region,
          },
        },
      });
    }
  };
}
