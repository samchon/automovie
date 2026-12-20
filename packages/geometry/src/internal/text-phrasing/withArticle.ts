import { VOWEL_LETTERS } from "./VOWEL_LETTERS";

export function withArticle(value: string): string {
  return `${VOWEL_LETTERS.has((value[0] ?? "").toLowerCase()) ? "an" : "a"} ${value}`;
}
