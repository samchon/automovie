import { digest } from "../content";
import { type ICollection, type IMember, type IObservation, selectChild } from "../inputs";
import type { IRequest } from "./IRequest";

export function inputChanged(request: IRequest, read: IObservation): boolean {
  const group: ICollection | undefined = request.forest.collections.get(read.collection);
  if (read.mode === "index")
    return group?.revision !== read.revision && digest([...(group?.members.keys() ?? [])]) !== read.digest;
  const node: IMember | undefined = group?.members.get(read.id!);
  if (!read.path.length) return !!node !== (read.digest !== undefined);
  if (!node || node.created !== read.created) return true;
  const field: string = read.path[0] as string;
  const fieldEntry = node.fields.get(field);
  if (fieldEntry?.revision === read.revision) return false;
  if (read.path.length === 1 && read.mode === "value")
    return fieldEntry?.digest !== read.digest;
  let item: unknown = node.data;
  for (const name of read.path) {
    const key: PropertyKey | undefined = selectChild(item, name, request);
    if (key === -1) return true;
    if (key === undefined) return read.digest !== undefined;
    item = (item as Record<PropertyKey, unknown>)[key];
  }
  return read.mode === "presence" ? read.digest === undefined : digest(item) !== read.digest;
}
