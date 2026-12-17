import type { AutoMovieCoreSubjects } from "../../subject/AutoMovieCoreSubjects";

export function address(
  ...subject: AutoMovieCoreSubjects.AddressParts
): string {
  return `${subject[0]}:${subject.slice(1).join("/")}`;
}
