import type { IReadSource } from "./IReadSource";

/** Add some links of one body to what is compared. */
export function addBodyEnds(
  { ends }: IReadSource,
  body: number,
  links: Iterable<number>,
  target: boolean = false,
): void {
  for (const link of links) ends.push({ body, link, target });
}
