import type { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";

/*
 * A fore limb's shoulder blade, turning in the sagittal plane about its upper
 * third so the shoulder joint follows a planted hoof's reach.
 *
 * The scapula bar runs from its rotation centre, one third down the blade from
 * its dorsal border, to the shoulder joint. At rest it is unturned, so every
 * species' rest pose, tack and attachment stay as they were. In a stance the
 * blade turns only as far as the hoof's reach requires, never beyond half the
 * scapula's measured range of motion either way.
 */
/** A fore limb, the limbs with a shoulder blade. */
export type QuadrupedScapulaFore = Extract<
  AutoMovieArchetypeQuadrupedBody.Limb,
  "leftFore" | "rightFore"
>;
