import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { STAGE_BAYONET_SIZES } from "../../internal/stage-prop-geometry/STAGE_BAYONET_SIZES";
import { createStageBayonetArchetype } from "../../internal/stage-prop-geometry/createStageBayonetArchetype";

/** Public operations for Auto Movie Archetype Stage Bayonet. */
export namespace AutoMovieArchetypeStageBayonet {
  /**
   * An inert socket bayonet for the musket of `AutoMovieArchetypeLongGun`.
   *
   * The blade runs along `+Y` from its shoulder at the origin to the `tip`. The
   * socket tube lies one crank toward `-Z`, behind the shoulder, its bore half a
   * millimetre clear of the musket's barrel all round. Its `socket` frame shares
   * the blade's axes and sits on the tube's axis at its front end, so placing it
   * on the musket's `bayonet` frame slides the tube over the muzzle and hangs
   * the blade below the barrel, parallel to it. The stud on top of the barrel
   * then lies in the slot of the tube's upper wall, which keeps the bayonet from
   * turning. The `handle` is the tube a hand closes on to draw or fix it.
   *
   * @param params The optional scene id, barrel radius and build.
   * @returns The inert model and its contact frames, metres.
   */
  export function create(
    params: AutoMovieArchetypeStageBayonet.IParams,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStageBayonet.Affordance,
    AutoMovieArchetypeStageBayonet.Dimension
  > {
    return createStageBayonetArchetype(params);
  }

  /**
   * The affordance ids. The blade runs along `+Y` from its shoulder at the
   * origin, the socket tube one crank behind it toward `-Z`:
   *
   * - `socket`: the tube's front end on its axis, an unrotated socket sharing the
   *   blade's axes; placed on the musket's `bayonet` frame, it slides the tube
   *   over the muzzle and hangs the blade below the barrel.
   * - `handle`: the socket tube, its whole `socket` length, a handle a hand
   *   closes on in a power grip to draw or fix the bayonet, with `+X` along the
   *   tube and `+Y` along `+Z`; any turn about it is the same grasp.
   * - `tip`: the blade's point at its `blade` length, an unrotated working
   *   surface whose `+Y` runs out along the blade.
   */
  export type Affordance = "socket" | "handle" | "tip";

  /** The blade length, the socket length and the socket's bore diameter, metres. */
  export type Dimension = "blade" | "socket" | "bore";

  /** The scene id and the barrel it goes over. */
  export interface IParams {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** The model's id, unique in a scene; `stageBayonet` when absent. */
    id?: string;

    /**
     * Outside radius of the barrel its socket slides over, metres;
     * `AutoMovieArchetypeLongGun.BUILD.barrelRadius` when absent.
     */
    barrelRadius?: number;

    /** Measures of the bayonet that differ from `BUILD`. */
    build?: Readonly<Partial<IBuild>>;
  }

  /** How the bayonet is built, metres and kilograms; no source was read. */
  export interface IBuild {
    /** From the shoulder to the tip. */
    blade: number;

    /** The socket tube's length. */
    socket: number;

    /** Between the socket's axis and the blade's shoulder. */
    crank: number;

    /** The crank's height along the socket. */
    crankHeight: number;

    /** The blade's width at the shoulder. */
    width: number;

    /** The blade's flat back behind its tip's line, and its ridge ahead of it. */
    back: number;
    ridge: number;

    /** The socket tube's wall. */
    wall: number;

    /** Between the barrel and the socket's bore. */
    gap: number;

    /** The slot's width for the barrel's stud. */
    slot: number;

    /** The slot's closed end behind the socket's front end. */
    slotEnd: number;

    /** The whole bayonet's mass, that of a foam stand-in. */
    mass: number;

    /** Color of the socket and the crank, and of the blade, as `#rrggbb`. */
    socketColor: string;
    bladeColor: string;
  }

  /** The bayonet's measures where its author gives none, authored. */
  export const BUILD: Readonly<IBuild> = STAGE_BAYONET_SIZES;
}
