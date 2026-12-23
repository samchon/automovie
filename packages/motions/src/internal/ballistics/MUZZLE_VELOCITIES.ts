/**
 * Measured speeds of the round shot at the muzzle, metres per second.
 *
 * - `fieldGun`: the 6-pdr's with 1.25 lb of powder, 1439 ft/s on the ballistic
 *   pendulum at Washington Arsenal (1861 Ordnance Manual, p. 393).
 * - `navalGun`: the 32-pounder's with 10 lb of powder, 1600 ft/s (Douglas, A
 *   Treatise on Naval Gunnery, 5th ed., 1860, p. 110).
 *
 * @reference https://archive.org/details/ordnancemanualfo00unitrich
 * @reference https://archive.org/details/atreatiseonnava00douggoog
 */
export const MUZZLE_VELOCITIES: Readonly<Record<"fieldGun" | "navalGun", number>> = {
  fieldGun: 1439 * 0.3048,
  navalGun: 1600 * 0.3048,
};
