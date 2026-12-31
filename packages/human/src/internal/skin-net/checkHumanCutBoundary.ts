import type { IHumanSurfaceNet } from "../profile-loft/IHumanSurfaceNet";

/** Validate the directed rows and the common stock of one signed attachment. */
export function checkHumanCutBoundary(
  { owner, edges, occurrence }: IHumanSurfaceNet.ICut,
  count: number,
  ownerCount: number,
): void {
  if (!Number.isInteger(owner) || owner < 0 || owner >= ownerCount ||
    !(edges instanceof Int32Array) || !edges.length || edges.length % 2)
    throw new Error("Invalid physical cut boundary.");
  for (let i = 0; i < edges.length; ++i)
    if (edges[i]! < 0 || edges[i]! >= count || (i % 2 && edges[i] === edges[i - 1]))
      throw new Error("Invalid physical cut edge.");
  if (occurrence === null) return;
  const { stock, cutter } = occurrence;
  const i = stock.length - 1;
  if (i < 0 || cutter.length <= i || stock[i] !== 0 || cutter[i]! <= 0 ||
    !stock.slice(0, i).every((child, k) => child === cutter[k]) ||
    !cutter.every((child) => Number.isSafeInteger(child) && child >= 0))
    throw new Error("Invalid ordered cut occurrence.");
}
