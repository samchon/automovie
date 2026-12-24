import type { IFrameWay } from "./IFrameWay";

/** Count the links that all ways have in common at their begin. */
export function sharedLinks(ways: readonly IFrameWay[]): number {
  const [first, ...others] = ways;
  if (first === undefined) return 0;
  const parts: number = first.nodes.findIndex(
    ({ body, link }: IFrameWay.INode, index: number): boolean =>
      others.some(
        ({ nodes }: IFrameWay): boolean => nodes[index]?.body !== body || nodes[index]?.link !== link,
      ),
  );
  return parts < 0 ? first.nodes.length : parts;
}
