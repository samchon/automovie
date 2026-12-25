import type { IFoundTouch } from "./IFoundTouch";

/** Under what the rounds of the touches of two links by one statement are counted, whichever comes first. */
export function touchKey({
  meeting,
  a,
  b,
}: Pick<IFoundTouch, "meeting" | "a" | "b">): string {
  const links: readonly string[] = [a, b]
    .map(({ body, link }) => `${body}.${link}`)
    .sort((one, other) => (one < other ? -1 : one > other ? 1 : 0));
  return ["touch", ...links, meeting].join("/");
}
