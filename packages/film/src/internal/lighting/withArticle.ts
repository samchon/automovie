/** A kind of light behind the English article that its spelling takes. */
export function withArticle(kind: string): string {
  return `${/^[aeiou]/iu.test(kind) ? "an" : "a"} ${kind}`;
}
