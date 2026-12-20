import type { IAutoMovieCompilerLocation, IAutoMovieCompilerOwner, IAutoMovieDeclaration } from "@automovie/interface";

import type { IField } from "./IField";
import type { IMember } from "./IMember";

// Salsa 72657530fc98 src/input.rs:196–208,228–242. A recreated member
// starts with fresh stamps even if its id and all its values came back.
export function reviseMember(
  previous: IMember | undefined,
  revision: number,
  address: Pick<IAutoMovieDeclaration, "type" | "id">,
  scope: readonly IAutoMovieCompilerOwner[],
  sources: readonly IAutoMovieCompilerLocation[],
  data: Readonly<Record<string, unknown>>,
  keys: ReadonlyMap<string, string>,
): IMember {
  let changed: boolean = previous?.fields.size !== keys.size;
  const fields: Map<string, IField> = new Map();
  for (const [name, digest] of keys) {
    const prior: IField | undefined = previous?.fields.get(name);
    if (prior?.digest === digest) fields.set(name, prior);
    else {
      fields.set(name, { digest, revision });
      changed = true;
    }
  }
  return {
    type: address.type,
    id: address.id,
    scope,
    data,
    sources,
    fields,
    created: previous?.created ?? revision,
    revised: changed ? revision : previous!.revised,
  };
}
