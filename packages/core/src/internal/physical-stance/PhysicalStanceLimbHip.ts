import type { AutoMovieCoreXpbdBody } from "../../physics/AutoMovieCoreXpbdBody";
import type { IPhysicalStanceLimbHip } from "./IPhysicalStanceLimbHip";

/** A prepared stance limb's hip. */
export type PhysicalStanceLimbHip = (
  segments: readonly Pick<
    AutoMovieCoreXpbdBody,
    "translation" | "rotation"
  >[],
) => IPhysicalStanceLimbHip | undefined;
