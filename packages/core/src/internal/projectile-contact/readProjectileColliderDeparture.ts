import type { IAutoMovieProjectileFirstContact } from "@automovie/interface";

/** Bind the built-in certificate once per sweep and support a direct query. */
export function readProjectileColliderDeparture(
  prepare: NonNullable<IAutoMovieProjectileFirstContact.IDepartureReader["prepare"]>,
): IAutoMovieProjectileFirstContact.IDepartureReader {
  const departure: IAutoMovieProjectileFirstContact.IDepartureReader =
    (projectile, options, contact) => prepare(projectile, options)(contact);
  return Object.assign(departure, { prepare });
}
