import type { IInputEdge } from "./IInputEdge";
import type { IRead } from "./IRead";
import type { IStore } from "./IStore";
import { digestIds } from "./digestIds";
import { digestMember } from "./digestMember";
import { digestSelection } from "./digestSelection";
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
  trial?: IStore["activeTrial"],
): boolean {
  const group: ICollection | undefined = forest.collections.get(
    read.collection,
  );
  if (read.id === undefined) return digestIds(group, trial) === read.digest;
  const node: IMember | undefined = group?.members.get(read.id);
  const name = read.path[0];
  if (name === undefined)
    return (node &&
      (read.mode === "value" ? digestMember(node, trial) : "present")) ===
      read.digest;
  if (!node) return false;
  const field: IField | undefined = node.fields.get(name as string);
  const identity: object | undefined = field?.token ?? field;
  if (field !== undefined && identity === read.field) return true;
  if (read.path.length === 1 && field === undefined)
    return read.mode === "value" && read.field !== undefined
      ? false
      : read.digest === undefined;
  if (read.mode === "presence" && read.path.length === 1) {
    if ((field && "present") !== read.digest) return false;
    if (remember && field !== undefined && "field" in read) read.field = identity;
    return true;
  }
  let item: unknown = node.data[name as string];
  for (let i = 1; i < read.path.length; ++i) {
    const key: PropertyKey | undefined = selectChild(item, read.path[i]!, request, trial);
    if (key === undefined) return read.digest === undefined;
    item = (item as Record<PropertyKey, unknown>)[key];
  }
  const found: string | undefined =
    read.mode === "presence"
      ? field && "present"
      : read.path.length > 1
        ? digestSelection(request, node, read.path, item, trial)
        : field?.digest;
  if (found !== read.digest) return false;
  if (remember && field !== undefined && "field" in read) read.field = identity;
  return true;
}
