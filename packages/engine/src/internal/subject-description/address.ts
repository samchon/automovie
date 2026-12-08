import type { AutoMovieEngineSubjects } from "../../subject/AutoMovieEngineSubjects";

export function address(...subject: AutoMovieEngineSubjects.AddressParts): string {
  return `${subject[0]}:${subject.slice(1).join("/")}`;
}
