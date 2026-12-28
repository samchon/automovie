import { editMember } from "./editMember";

/** Let a named row have another number of groups. */
export function changeCount<T>(declaration: T, name: string, count: number): T {
  return editMember(declaration, name, (member) => {
    if (typeof member.count !== "number") throw new RangeError(`"${name}" has no count.`);
    return { ...member, count };
  });
}
