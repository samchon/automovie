/**
 * Number of the body to which a link belongs, among the links of all bodies.
 *
 * @param first Number of the first link of each body, rising.
 */
export function bodyOfLink(first: Int32Array, link: number): number {
  let body: number = first.length - 1;
  while (first[body]! > link) --body;
  return body;
}
