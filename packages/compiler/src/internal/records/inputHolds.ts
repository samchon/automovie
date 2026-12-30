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
  remember: boolean = true,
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
  const identity: object | undefined = field?.token ?? field;
  if (field !== undefined && identity === read.field) return true;
  if (rest.length === 0 && field === undefined)
    return read.mode === "value" && read.field !== undefined
      ? false
      : read.digest === undefined;
  if (read.mode === "presence" && rest.length === 0) {
    if ((field && "present") !== read.digest) return false;
    if (remember && field !== undefined && "field" in read) read.field = identity;
    return true;
  }
  let item: unknown = node.data[name as string];
  for (const step of rest) {
    const key: PropertyKey | undefined = selectChild(item, step, request);
    if (key === undefined) return read.digest === undefined;
    item = (item as Record<PropertyKey, unknown>)[key];
  }
  const found: string | undefined =
    read.mode === "presence"
      ? field && "present"
      : rest.length
        ? nestedDigest()
        : field?.digest;
  if (found !== read.digest) return false;
  if (remember && field !== undefined && "field" in read) read.field = identity;
  return true;

  function nestedDigest(): string {
    if (!request.digests) return Plain.digestPlainContent(item);
    let values = request.digests.get(node!);
    if (!values) request.digests.set(node!, (values = new Map()));
    const key = JSON.stringify(read.path);
    const previous = values.get(key);
    if (previous !== undefined) return previous;
    const digest = Plain.digestPlainContent(item);
    values.set(key, digest);
    return digest;
  }
}
