import type { IPartFaults } from "./IPartFaults";
import type { KeptPart } from "./KeptPart";

/** Give each part from the first of several looks in which it stands. */
export function firstPart(looks: readonly KeptPart[]): KeptPart {
  return (time) => {
    for (const part of looks) {
      const found: IPartFaults | null = part(time);
      if (found !== null) return found;
    }
    return null;
  };
}
