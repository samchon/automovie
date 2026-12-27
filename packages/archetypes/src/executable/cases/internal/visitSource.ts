import type { ISourceNode } from "./ISourceNode";

/** Visits every node below and including `value`, children before their parent. */
export function visitSource(
  value: unknown,
  visitor: (node: ISourceNode) => void,
): void {
  if (Array.isArray(value)) {
    for (const child of value) visitSource(child, visitor);
    return;
  }
  if (typeof value !== "object" || value === null) return;
  for (const child of Object.values(value)) visitSource(child, visitor);
  if (typeof (value as Partial<ISourceNode>).type === "string")
    visitor(value as ISourceNode);
}
