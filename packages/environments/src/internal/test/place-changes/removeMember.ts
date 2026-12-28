import { editMember } from "./editMember";

/** Leave out the member of a list that has the key. */
export function removeMember<T>(declaration: T, key: string): T {
  return editMember(declaration, key, () => null);
}
