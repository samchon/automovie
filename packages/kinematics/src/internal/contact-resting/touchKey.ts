import type { IFoundTouch } from "./IFoundTouch";

/** Under what the rounds of the touches of two links by one statement are counted, whichever comes first. */
export function touchKey({
  meeting,
  a,
  b,
}: Pick<IFoundTouch, "meeting" | "a" | "b">): string {
  const first: string = `${a.body}.${a.link}`;
  const second: string = `${b.body}.${b.link}`;
  return first <= second
    ? `touch/${first}/${second}/${meeting}`
    : `touch/${second}/${first}/${meeting}`;
}
