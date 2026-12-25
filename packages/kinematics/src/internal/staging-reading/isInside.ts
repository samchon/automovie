import type { IAutoMovieStagingAddress } from "@automovie/interface";

/** Whether an occurrence is another one, one of its passes or something in it, by their addresses. */
export function isInside(
  address: IAutoMovieStagingAddress | null,
  around: IAutoMovieStagingAddress,
): boolean {
  return address !== null
    && around.path.every((id: string, index: number): boolean => address.path[index] === id)
    && around.passes.every((pass: number, index: number): boolean => address.passes[index] === pass);
}
