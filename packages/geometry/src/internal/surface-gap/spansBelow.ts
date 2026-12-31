import { quadraticRoots } from "../polynomial-roots/quadraticRoots";
import { spanBelow } from "./spanBelow";

/**
 * Find all shares between two others at which a quadratic is not above 0, in one interval or in two.
 *
 * It leaves out what `spanBelow` encloses: one that bends down can be above 0 between two shares and not at either.
 *
 * @param half Half of the linear coefficient.
 */
export function spansBelow(
  square: number,
  half: number,
  constant: number,
  from: number,
  to: number,
): readonly (readonly [number, number])[] {
  const span: readonly [number, number] | null = spanBelow(square, half, constant, from, to);
  if (span === null) return [];
  const [first, last] = span;
  // Its greatest value tells whether it rises between both. A root can lie on an end, or just outside by rounding.
  const peak: number = square < 0 ? -half / square : first;
  if (peak <= first || peak >= last || (square * peak + 2 * half) * peak + constant <= 0) return [span];
  const roots: readonly number[] = quadraticRoots(square, 2 * half, constant);
  return roots.length === 2
    ? [[first, Math.max(first, Math.min(...roots))], [Math.min(last, Math.max(...roots)), last]]
    : [span];
}
