import type { IAutoMovieViewChain } from "../../../geometry/loft/IAutoMovieViewChain";
import { hypotBinary64 } from "../../binary64/binary64Operations";
import { read } from "./read";

/**
 * Prepare the reader of the chain's radius at a phase, in millimetres.
 *
 * The reader throws for a faulted chain or a ray meeting no admitted arc point;
 * `read` is the nullable reading.
 */
export function radius(
  section: IAutoMovieViewChain.ISection,
): (phi: number) => number {
  const point: ReturnType<typeof read> = read(section);
  return (phi: number): number => {
    const at: IAutoMovieViewChain.IRead | null = point(phi);
    if (at === null)
      throw new Error(
        section.fault !== null
          ? `View chain faulted (${section.fault}) and has no radius at phase ${phi}`
          : `View chain has no admitted arc point at phase ${phi}`,
      );
    return hypotBinary64(...at.point);
  };
}
