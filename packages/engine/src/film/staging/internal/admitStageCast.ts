import type {
  IAutoMovieScript,
  IAutoMovieStageActor,
  IAutoMovieViolationCollector,
} from "@automovie/interface";

import { describeInvalidValue } from "../../../validation/internal/describeInvalidValue";

/*
 * Check the correspondence between the cast and its placements. Duplicate cast
 * ids keep their first member. Every actor claims its staged id even when it
 * has another fault. A mount needs another placed actor as its parent.
 * Diagnostics follow cast declarations, missing placements and actor order.
 */
export function admitStageCast(
  declared: readonly CastMember[],
  actors: readonly IAutoMovieStageActor[],
  claim: (id: string, path: string) => void,
  out: IAutoMovieViolationCollector,
): CastMember[] {
  const cast: CastMember[] = [];
  declared.forEach((member: CastMember, index: number): void => {
    const existing: number = declared.findIndex(
      (earlier: CastMember): boolean => earlier.node === member.node,
    );
    if (existing !== index) {
      out.push(
        "type",
        `$script.cast[${index}].node`,
        `script cast node "${describeInvalidValue(member.node)}" is duplicated; first declared at $script.cast[${existing}].node`,
        member.node,
      );
      return;
    }
    cast.push(member);
  });

  const placed: string[] = actors.map(
    (actor: IAutoMovieStageActor): string => actor.node,
  );
  declared.forEach((member: CastMember, index: number): void => {
    if (!placed.includes(member.node))
      out.push(
        "type",
        "$input.actors",
        `cast node "${describeInvalidValue(member.node)}" (cast[${index}]) must be placed by staging`,
        member.node,
      );
  });

  actors.forEach((actor: IAutoMovieStageActor, index: number): void => {
    const path: string = `$input.actors[${index}]`;
    claim(actor.node, `${path}.node`);
    if (!cast.some((member: CastMember): boolean => member.node === actor.node))
      out.push(
        "type",
        `${path}.node`,
        `placement must name a script cast node, but "${describeInvalidValue(actor.node)}" is not in the cast`,
        actor.node,
      );
    if (actor.attach === undefined) return;
    if (actor.attach.parent === actor.node)
      out.push(
        "type",
        `${path}.attach.parent`,
        "a node cannot ride itself",
        actor.attach.parent,
      );
    else if (!placed.includes(actor.attach.parent))
      out.push(
        "type",
        `${path}.attach.parent`,
        `mount parent "${describeInvalidValue(actor.attach.parent)}" must be a placed actor`,
        actor.attach.parent,
      );
  });
  return cast;
}

/*
 * A script member whose model is resolved by its declared node id.
 */
type CastMember = IAutoMovieScript["cast"][number];
