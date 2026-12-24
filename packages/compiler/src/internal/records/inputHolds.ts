import { AutoMovieGeometryPlainContentOperations as Plain } from "@automovie/geometry";

import type { IInputEdge } from "./IInputEdge";
import type { IRead } from "./IRead";
import { digestIds } from "./digestIds";
import { digestMember } from "./digestMember";
import type { ICollection } from "./inputs/ICollection";
import type { IField } from "./inputs/IField";
import type { IForest } from "./inputs/IForest";
import type { IMember } from "./inputs/IMember";
import type { ISelection } from "./inputs/ISelection";
import { selectChild } from "./inputs/selectChild";

/** Whether a place in the declarations still gives what was seen there. */
export function inputHolds(
  forest: IForest,
  read: IRead & Partial<Pick<IInputEdge, "field">>,
  request: ISelection,
): boolean {
  const group: ICollection | undefined = forest.collections.get(
    read.collection,
  );
  if (read.id === undefined) return digestIds(group) === read.digest;
  const node: IMember | undefined = group?.members.get(read.id);
  const [name, ...rest] = read.path;
  if (name === undefined)
    return (node &&
      (read.mode === "value" ? digestMember(node) : "present")) ===
      read.digest;
  if (!node) return false;
  const field: IField | undefined = node.fields.get(name as string);
  if (field !== undefined && field === read.field) return true;
  let item: unknown = node.data[name as string];
  let found: string | undefined = field?.digest;
  for (const step of rest) {
    const key: PropertyKey | undefined = selectChild(item, step, request);
    // Several rows with this id. The computation has to run and meet them.
    if (key === -1) return false;
    if (key === undefined) return read.digest === undefined;
    item = (item as Record<PropertyKey, unknown>)[key];
  }
  if (read.mode === "presence") found = field && "present";
  else if (rest.length) found = Plain.digestPlainContent(item);
  if (found !== read.digest) return false;
  if (field !== undefined && "field" in read) read.field = field;
  return true;
}
