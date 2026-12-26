import type { IFault } from "./IFault";
import type { IFaults } from "./IFaults";
import type { IJointPart } from "./IJointPart";
import type { IJointStretch } from "./IJointStretch";
import type { IPartFaults } from "./IPartFaults";
import type { KeptPart } from "./KeptPart";
import { joinFaults } from "./joinFaults";
import { testParts } from "./testParts";

/**
 * Test the cubics of some coordinates between their knots, and join the faults that touch.
 *
 * @param cuts Seconds across which faults stay separate, as `joinFaults` takes them.
 */
export function testJoints(
  parts: readonly IJointPart[],
  kept: KeptPart,
  test: (stretch: IJointStretch) => readonly IFault[],
  cuts?: ReadonlySet<number>,
): IFaults {
  const tested: readonly IPartFaults[] = testParts(parts, kept, ({ read }: IJointPart) => ({
    missing: null,
    faults: test(read()),
  }));
  return {
    missing: null,
    faults: joinFaults(tested.flatMap(({ faults }: IPartFaults): readonly IFault[] => faults), cuts),
    parts: tested,
  };
}
