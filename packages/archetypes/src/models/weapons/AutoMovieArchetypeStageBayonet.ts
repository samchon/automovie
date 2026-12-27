import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
} from "@automovie/interface";

import { scaled } from "../../internal/authored-measures/scaled";
import { PART_FRAMES } from "../../internal/part-templates/PART_FRAMES";
import { declareArticulatedPart } from "../../internal/part-templates/declareArticulatedPart";
import { declareSolidPart } from "../../internal/part-templates/declareSolidPart";
import { partFrame } from "../../internal/part-templates/partFrame";
import { partPort } from "../../internal/part-templates/partPort";
import { AutoMovieArchetypePart as Part } from "../core/AutoMovieArchetypePart";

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

  /** Pure declarative part parameters for an inert stage socket bayonet (no H6 chord/bisector math). */
  export interface IPartParams {
    /** Blade length from shoulder to tip in metres; defaults to `0.45`. */
    readonly bladeLength?: PartMeasure;

    /** Socket tube length in metres; defaults to `0.075`. */
    readonly socketLength?: PartMeasure;

    /** Socket inner bore radius in metres; defaults to `0.0115`. */
    readonly boreRadius?: PartMeasure;

    /** Socket outer radius in metres; defaults to `0.014`. */
    readonly outerRadius?: PartMeasure;

    /** Crank offset between socket axis and blade axis in metres; defaults to `0.03`. */
    readonly crank?: PartMeasure;

    /** Measured mass in kilograms; defaults to `0.36`. */
    readonly kg?: PartMeasure;

    /** Optional radial mating fit on the incoming `mount` port. */
    readonly fit?: IAutoMoviePartPort["fit"];

    /** Optional high-detail replacement form for the blade. */
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /** Declare a pure reusable stage bayonet assembly exposing `mount`, `grip` and `tip`. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    const bladeLength: PartMeasure = params.bladeLength ?? 0.45;
    const socketLength: PartMeasure = params.socketLength ?? 0.075;
    const boreRadius: PartMeasure = params.boreRadius ?? 0.0115;
    const outerRadius: PartMeasure = params.outerRadius ?? 0.014;
    const crank: PartMeasure = params.crank ?? 0.03;

    const socket: IAutoMoviePartLeaf = declareSolidPart({
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: outerRadius, inner: boreRadius },
          { y: socketLength, outer: outerRadius, inner: boreRadius },
        ],
      },
      material: "steel",
      weight: { type: "measured", kg: params.kg ?? 0.36 },
      ports: {
        mount: partPort([0, socketLength, 0], "base", PART_FRAMES.IDENTITY, params.fit),
        shoulder: partPort([0, socketLength, crank], "support"),
      },
      sites: {
        mount: {
          frame: partFrame([0, socketLength, 0]),
          surface: { type: "round", radius: boreRadius },
          material: "steel",
        },
        grip: {
          frame: partFrame([0, scaled(0.5, socketLength), 0], PART_FRAMES.Y_TO_POS_Z),
          surface: { type: "round", radius: outerRadius, thickness: socketLength },
          material: "steel",
        },
      },
    });

    const blade: IAutoMoviePartLeaf = declareSolidPart({
      shape: { type: "box", width: 0.022, height: bladeLength, depth: 0.012 },
      material: "steel",
      weight: { type: "drawing" },
      ports: { root: partPort([0, scaled(-0.5, bladeLength), 0], "base") },
      sites: {
        tip: { frame: partFrame([0, scaled(0.5, bladeLength), 0]), surface: { type: "point" } },
      },
      ...(params.drawing !== undefined ? { drawing: params.drawing } : {}),
    });

    return declareArticulatedPart({
      base: "socket",
      parts: { socket, blade },
      joins: { attachBlade: Part.fixed(Part.ref("socket", "shoulder"), Part.ref("blade", "root")) },
      ports: { mount: Part.ref("socket", "mount") },
      sites: {
        mount: Part.ref("socket", "mount"),
        grip: Part.ref("socket", "grip"),
        tip: Part.ref("blade", "tip"),
      },
    });
  }
}
