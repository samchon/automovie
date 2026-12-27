import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IPartFaults } from "./IPartFaults";
import type { KeptPart } from "./KeptPart";

/**
 * Test a requirement over the parts of a time, and only those whose answer does not stand from the last look.
 *
 * @param parts Rising. No part reads anything beside itself.
 */
export function testParts<Part extends IAutoMovieMotionInterval>(
  parts: readonly Part[],
  kept: KeptPart,
  test: (part: Part, index: number) => Omit<IPartFaults, "start" | "end">,
): readonly IPartFaults[] {
  return parts.map((part: Part, index: number): IPartFaults =>
    kept(part) ?? { start: part.start, end: part.end, ...test(part, index) });
}
