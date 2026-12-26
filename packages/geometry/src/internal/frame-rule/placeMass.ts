import { addScaled, scale } from "../vectors/vector3";
import type { IFramePlace } from "./IFramePlace";
import type { IRuledFrame } from "./IRuledFrame";
import { relayFrames } from "./relayFrames";

/**
 * Place a frame with world axes on the common centre of several masses, which
 * carry it by their weight. Masses that weigh nothing together count alike.
 *
 * @param centres One centre for each mass.
 * @param masses Kilograms, 0 or more.
 * @reference Goldstein, Poole & Safko (2002), "Classical Mechanics", 3rd ed.,
 *   §1.2 (composite centre of mass and linear-velocity weighting).
 */
export function placeMass(
  centres: readonly IFramePlace[],
  masses: readonly number[],
): IRuledFrame {
  const total: number = masses.reduce(
    (sum: number, mass: number): number => sum + mass,
    0,
  );
  const shares: readonly number[] = masses.map((mass: number): number =>
    total === 0 ? 1 / masses.length : mass / total,
  );
  return {
    value: relayFrames(
      {
        position: centres.reduce(
          (mean, { at }, one) => addScaled(mean, at.position, shares[one]!),
          { x: 0, y: 0, z: 0 },
        ),
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
      centres.map((of: IFramePlace, one: number) => ({
        of,
        rule: ({ linear }: IFramePlace.ITwist): IFramePlace.ITwist => ({
          linear: scale(linear, shares[one]!),
          angular: { x: 0, y: 0, z: 0 },
        }),
      })),
    ),
    shares,
    doubt: null,
  };
}
