import type { PartMeasure } from "../mechanism/PartMeasure";

/** One seat across a boat. */
export interface IBoatSeat {
  /** Its site. */
  readonly name: string;

  /** Where its front edge lies along the boat, on the side of the sitter's knees, metres. */
  readonly edge: PartMeasure;

  /** The end of the boat that the sitter faces. */
  readonly faces: "bow" | "stern";

  /** What the names of the oars end with that are pulled from it. Absent, none is. */
  readonly works?: "" | "{bench}";
}
