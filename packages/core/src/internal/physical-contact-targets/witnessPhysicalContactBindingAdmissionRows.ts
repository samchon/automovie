import { physicalSupportIdentity } from "../physical-balance/physicalSupportIdentity";
import { isPhysicalProfilePairExcluded } from "../physical-profile/isPhysicalProfilePairExcluded";
import type { PhysicalContactBindingAdmissionBody } from "./PhysicalContactBindingAdmissionBody";

export function witnessPhysicalContactBindingAdmissionRows(
  body: PhysicalContactBindingAdmissionBody,
  hasSelf: boolean,
): number {
  const shapes: string[] = body.profile.segments.flatMap((segment) =>
    segment.shapes.map(() => segment.bone),
  );
  let rows: number = shapes.length;
  if (hasSelf)
    for (let i: number = 0; i < shapes.length; i++)
      for (let j: number = i + 1; j < shapes.length; j++)
        if (
          !isPhysicalProfilePairExcluded(
            body.profile,
            shapes[i]!,
            shapes[j]!,
          )
        )
          rows++;

  const seen: Set<string> = new Set();
  const limbs = [body.balance?.pattern, body.supportTracking?.pattern].flatMap(
    (pattern) => (pattern === undefined ? [] : pattern.limbs),
  );
  for (const limb of limbs) {
    const identity: string = physicalSupportIdentity(limb);
    if (seen.has(identity)) continue;
    seen.add(identity);
    rows += 4 + (limb.floorPoints?.length ?? 0);
  }
  return rows;
}
