import { ARMOUR_PLATE } from "./ARMOUR_PLATE";
import type { IArmourShell } from "./IArmourShell";
import { armourSleeve } from "./armourSleeve";

/** Open-ended forearm or shin plate centred on the selected segment. */
export function declareLimbGuard(fitted: boolean): IArmourShell {
  const height = { dimension: "height" } as const;
  return {
    parts: [{
      id: "guard",
      ...ARMOUR_PLATE,
      shape: armourSleeve(
        height,
        { operator: "*", left: 0.5, right: { dimension: "width" } },
        { operator: "*", left: 0.5, right: { dimension: "depth" } },
        { dimension: "thickness" },
        fitted,
      ),
    }],
    connections: [{
      parent: { part: null, offset: { y: { operator: "*", left: -0.5, right: height } } },
      child: { part: "guard" },
    }],
  };
}
