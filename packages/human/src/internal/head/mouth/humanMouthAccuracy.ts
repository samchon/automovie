/**
 * Share of one step of the mouth in the error of the drawn skin, millimetres.
 *
 * Three steps follow each other and their errors can add up: the line of the lips
 * and the arch are walked in chords, and a mesh is drawn round what stands on them.
 * Each of them gets a third.
 *
 * @param accuracy Greatest error of a point of the drawn skin that is allowed, metres.
 * @throws RangeError Without a positive accuracy, for which no mesh is fine enough.
 */
export function humanMouthAccuracy(accuracy: number): number {
  if (!(accuracy > 0))
    throw new RangeError(`The accuracy of the skin must be positive: ${accuracy}`);
  return 1000 * accuracy / 3;
}
