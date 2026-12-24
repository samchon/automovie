import {
  IAutoMovieSpace,
  type IAutoMovieRenderSubject,
} from "@automovie/interface";

import { AutoMovieFilmSemanticMaskSpaceNode } from "../../render/AutoMovieFilmSemanticMaskSpaceNode";
import { listFrameDrawables } from "../frame-drawables/listFrameDrawables";
import type { IClaim } from "./IClaim";
import { environmentClaims } from "./environmentClaims";

/*
 * Every entity-level claim in the subject, excluding instanced slots.
 */
export function collectClaims(subject: IAutoMovieRenderSubject): IClaim[] {
  const claims: IClaim[] = [];
  const owned: Set<string> = new Set<string>();
  for (const environment of subject.environments ?? [])
    for (const claim of environmentClaims(environment, owned))
      claims.push(claim);
  for (const node of subject.scene.nodes)
    if (!owned.has(node.id))
      claims.push({
        id: `node:${node.id}`,
        kind: "node",
        label: null,
        owner: null,
        nodes: [node.id],
        slot: null,
      });
  const space: IAutoMovieSpace | null = subject.scene.space ?? null;
  if (space !== null)
    claims.push({
      id: `node:${space.id}`,
      kind: "node",
      label: "space",
      owner: null,
      // The viewer groups every standable surface under one named object; the
      // ground is one drawable, not one per polygon patch.
      nodes: [AutoMovieFilmSemanticMaskSpaceNode],
      slot: null,
    });
  for (const instanceSet of subject.instanceSets ?? [])
    claims.push({
      id: `instance-set:${instanceSet.id}`,
      kind: "instance-set",
      label: null,
      owner: null,
      // The viewer draws every batch of the set under one group of this name.
      nodes: [`instance-set:${instanceSet.id}`],
      slot: null,
    });
  for (const { id, kind, label, owner, nodes } of listFrameDrawables(subject))
    claims.push({ id, kind, label, owner, nodes: [...nodes], slot: null });
  return claims;
}
