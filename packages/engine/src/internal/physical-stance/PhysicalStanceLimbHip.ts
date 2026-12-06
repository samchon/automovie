import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import type { IPhysicalStanceLimbHip } from "./IPhysicalStanceLimbHip";

/** A prepared stance limb's hip. */
export type PhysicalStanceLimbHip = (
  segments: readonly Pick<
    AutoMovieEngineXpbdBody,
    "translation" | "rotation"
  >[],
) => IPhysicalStanceLimbHip | undefined;
