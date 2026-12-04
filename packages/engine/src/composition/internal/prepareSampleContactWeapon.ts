import type { IAutoMovieResolveContactEvents } from "@automovie/interface";

/*
 * Prepare the reading of one weapon's actual geometry for one exact time and
 * stop context. The optional combined producer replaces separate endpoint
 * callbacks while retaining the weapon's declared sphere or capsule kind.
 * Parameter weapon: The moving weapon.
 * Returns: The reader of the exact scan or contact time and the current stop
 * state, borrowed only for this invocation: the actual centre and optional
 * capsule end, world metres.
 * When a combined sample changes the declared sphere/capsule
 * kind.
 */
export function prepareSampleContactWeapon(
  weapon: IAutoMovieResolveContactEvents.IWeapon,
): prepareSampleContactWeapon.IContactWeaponReader {
  if (weapon.sample === undefined)
    return (
      t: number,
      stops: IAutoMovieResolveContactEvents.IStops,
    ): IAutoMovieResolveContactEvents.IWeaponFrame => ({
      position: weapon.position(t, stops),
      tail: weapon.tail?.(t, stops),
    });
  const capsule: boolean = weapon.tail !== undefined;
  return (
    t: number,
    stops: IAutoMovieResolveContactEvents.IStops,
  ): IAutoMovieResolveContactEvents.IWeaponFrame => {
    const frame: IAutoMovieResolveContactEvents.IWeaponFrame = weapon.sample!(
      t,
      stops,
    );
    if ((frame.tail !== undefined) !== capsule)
      throw new Error(
        `Contact weapon ${weapon.id} sampled a different sphere or capsule kind`,
      );
    return frame;
  };
}

export namespace prepareSampleContactWeapon {
  /*
   * One weapon's geometry at a time under the stops so far.
   */
  export type IContactWeaponReader = (
    t: number,
    stops: IAutoMovieResolveContactEvents.IStops,
  ) => IAutoMovieResolveContactEvents.IWeaponFrame;
}
