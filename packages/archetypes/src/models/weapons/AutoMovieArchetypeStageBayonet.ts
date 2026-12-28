import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareBayonetPart } from "../../internal/blade-parts/declareBayonetPart";
import { STAGE_BAYONET_COLORS } from "../../internal/stage-prop-geometry/STAGE_BAYONET_COLORS";
import { STAGE_BAYONET_SIZES } from "../../internal/stage-prop-geometry/STAGE_BAYONET_SIZES";
import { createStageBayonetArchetype } from "../../internal/stage-prop-geometry/createStageBayonetArchetype";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** Declares a socket bayonet for a musket. */
export namespace AutoMovieArchetypeStageBayonet {
  /**
   * An inert socket bayonet for the musket of `AutoMovieArchetypeLongGun`.
   *
   * The blade runs along `+Y` from its shoulder at the origin to the `tip`. The
   * socket tube lies one crank toward `-Z`, behind the shoulder, its bore half a
   * millimetre clear of the musket's barrel all round. Its `mount` frame shares
   * the blade's axes and sits on the tube's axis at its front end, so placing it
   * on the musket's `bayonet` frame slides the tube over the muzzle and hangs
   * the blade below the barrel, parallel to it. The stud on top of the barrel
   * then lies in the slot of the tube's upper wall, which keeps the bayonet from
   * turning. The `grip` is the tube a hand closes on to draw or fix it.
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
   * - `mount`: the tube's front end on its axis, an unrotated socket sharing the
   *   blade's axes; placed on the musket's `bayonet` frame, it slides the tube
   *   over the muzzle and hangs the blade below the barrel.
   * - `grip`: the socket tube, its whole `mount` length, a handle a hand
   *   closes on in a power grip to draw or fix the bayonet, with `+X` along the
   *   tube and `+Y` along `+Z`; any turn about it is the same grasp.
   * - `tip`: the blade's point at its `blade` length, an unrotated working
   *   surface whose `+Y` runs out along the blade.
   */
  export type Affordance = "mount" | "grip" | "tip";

  /** The blade length, the socket length and the socket's bore diameter, metres. */
  export type Dimension = "blade" | "socket" | "bore";

  /**
   * The parts that have a color of their own:
   *
   * - `socket`: the socket tube and the crank.
   * - `blade`: the blade.
   */
  export type Colored =
    | "socket"
    | "blade";

  /** The authored colors of a bayonet whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = STAGE_BAYONET_COLORS;

  /** The scene id and the barrel it goes over. */
  export interface IParams extends AutoMovieArchetypeDetail.IOptions {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** The model's id, unique in a scene; `stageBayonet` when absent. */
    id?: string;

    /**
     * Outside radius of the barrel its socket slides over, metres;
     * `AutoMovieArchetypeLongGun.BUILD.barrelRadius` when absent.
     */
    barrelRadius?: number;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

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
  }

  /** The bayonet's measures where its author gives none, estimates. */
  export const BUILD: Readonly<IBuild> = STAGE_BAYONET_SIZES;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What differs from {@link BUILD}, metres. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<keyof IBuild, "mass">, PartMeasure>>> {
    /**
     * Outside radius of the barrel its socket slides over, metres;
     * `AutoMovieArchetypeLongGun.BUILD.barrelRadius` when absent.
     */
    readonly barrelRadius?: PartMeasure;

    /**
     * Its mass, kilograms. Absent, the bayonet of {@link BUILD} has its own mass and any other
     * one weighs by its matter.
     */
    readonly kg?: number;
  }

  /**
   * Declare an inert socket bayonet that stands on the muzzle it is fixed to.
   *
   * The socket's front end is at the origin on the tube's axis, and the blade runs up `+Y` one
   * crank off toward `+Z`. The incoming port `base` joins the musket's port `bayonet`, which
   * slides the tube over the muzzle, takes the stud into the slot and hangs the blade below the
   * barrel. It carries every place of {@link Affordance}.
   *
   * @param params What differs from the bayonet of {@link BUILD}.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareBayonetPart(params);
  }
}
