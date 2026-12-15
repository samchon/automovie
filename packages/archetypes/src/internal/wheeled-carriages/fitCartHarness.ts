import { AutoMovieArchetypeEquine } from "../../animals/equine/AutoMovieArchetypeEquine";
import { AutoMovieArchetypeHorse } from "../../animals/equine/AutoMovieArchetypeHorse";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeCart } from "../../vehicles/land/AutoMovieArchetypeCart";

/**
 * Derives a drawn cart's girth from its horse's withers height and, where its
 * shafts are not read, a shaft length that reaches past the horse's point of
 * buttock by the drawn clearance (IVC Carriage: 8 to 20 in from the horse to
 * the vehicle's nearest part).
 */
export function fitCartHarness(
  draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeCart.Dimension>,
): void {
  const drawn: Readonly<
    Partial<Record<AutoMovieArchetypeCart.Dimension, number>>
  > = draw.values;
  const girth: number = draw.derive(
    "girth",
    AutoMovieArchetypeHorse.PROFILE.girth(drawn.withersHeight!),
  );
  if (drawn.shaftLength !== undefined) return;
  const horse: AutoMovieArchetypeEquine.IRig = AutoMovieArchetypeEquine.rig({
    withersHeight: drawn.withersHeight!,
    girth,
  });
  draw.derive(
    "shaftLength",
    horse.limbs.leftFore[0]!.z - horse.buttock.z + drawn.clearance!,
  );
}
