import type { IAutoMovieMotionWeaponPath, IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanWeaponChain } from "./IHumanWeaponChain";

/*
 * A limb's capsules as weapons.
 * Parameter chain: The capsules.
 * Returns: One weapon per id.
 * When the radii do not match the ids.
 */
export function humanWeaponCapsules(chain: IHumanWeaponChain): IAutoMovieMotionWeaponPath[] {
  if (chain.radii.length !== chain.ids.length)
    throw new Error("A weapon chain has one radius per capsule");

  // The chain's ends are its action's trajectory posed at a second: a pure
  // function of the second on the law's solved geometry. A reader of
  // several capsules of the chain reads them together (`IChain` of
  // `IAutoMovieMotionWeaponPath`, `humanWeaponSampleSample`), so the
  // limb is posed once a second for all of them.
  function ends(seconds: number): readonly IAutoMovieVector3[] {
    return chain.read === undefined
      ? chain.ends(seconds)
      : chain.read(seconds).ends;
  }
  return chain.ids.map(
    (id: string, i: number): IAutoMovieMotionWeaponPath => ({
      id,
      limb: chain.limb,
      ...radius(chain.radii[i]!),
      from: chain.from,
      to: chain.to,
      path: (seconds: number): IAutoMovieVector3 => ends(seconds)[i]!,
      tail: (seconds: number): IAutoMovieVector3 => ends(seconds)[i + 1]!,
      chain: { ends, index: i },
    }),
  );
}

/*
 * A capsule's radius members as a weapon carries them: a tail radius only
 * where the capsule tapers.
 */
function radius(
  radii: RadiusRadii,
): Pick<IAutoMovieMotionWeaponPath, "radius" | "tailRadius"> {
  return radii[0] === radii[1]
    ? { radius: radii[0] }
    : { radius: radii[0], tailRadius: radii[1] };
}

/*
 * A capsule's radii at its two axis ends, metres.
 */
type RadiusRadii = readonly [number, number];
