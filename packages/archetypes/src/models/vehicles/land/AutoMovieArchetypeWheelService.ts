import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareServiceFastenerPart } from "../../../internal/part-templates/wheel-service/declareServiceFastenerPart";
import { declareServiceHubPart } from "../../../internal/part-templates/wheel-service/declareServiceHubPart";
import { declareServiceJackPart } from "../../../internal/part-templates/wheel-service/declareServiceJackPart";
import { declareServiceWheelPart } from "../../../internal/part-templates/wheel-service/declareServiceWheelPart";
import { declareServiceWrenchPart } from "../../../internal/part-templates/wheel-service/declareServiceWrenchPart";
import type { IWheelServiceDimensions } from "../../../internal/wheel-service/IWheelServiceDimensions";
import { WHEEL_SERVICE_COLORS } from "../../../internal/wheel-service/WHEEL_SERVICE_COLORS";
import { WHEEL_SERVICE_SIZE } from "../../../internal/wheel-service/WHEEL_SERVICE_SIZE";
import { createWheelServiceFastener } from "../../../internal/wheel-service/createWheelServiceFastener";
import { createWheelServiceHub } from "../../../internal/wheel-service/createWheelServiceHub";
import { createWheelServiceJack } from "../../../internal/wheel-service/createWheelServiceJack";
import { createWheelServiceWheel } from "../../../internal/wheel-service/createWheelServiceWheel";
import { createWheelServiceWrench } from "../../../internal/wheel-service/createWheelServiceWrench";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Builds mating stock parts for virtual wheel service. */
export namespace AutoMovieArchetypeWheelService {
  /** Each part has an independent, authorable scene identity. */
  export interface IParams extends AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;
    /** Weighed component in kilograms. */
    mass: number;
    /**
     * The sizes that differ from {@link REFERENCE}, in metres. Hand the same
     * object to every component of one wheel change, so that they fit.
     */
    sizes?: Partial<ISizes>;
    /** Colours that differ from {@link COLORS}. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
    /** Scene id. Omitting it uses the component's stable stock id. */
    id?: string;
  }

  /** The sizes the five components share, in metres. */
  export type ISizes = IWheelServiceDimensions;

  /** Each component's mass and the sizes it has or must fit. */
  export type Dimension = "mass" | keyof ISizes;

  /**
   * One set of matching sizes, estimates that an author can state over. The
   * clamping flange of the fastener covers the wheel's bore.
   */
  export const REFERENCE: Readonly<ISizes> = WHEEL_SERVICE_SIZE;

  /**
   * What is coloured: the hub's `carrier`, `flange` and `pilot`, the wheel's
   * `tyre` and `rim`, the fastener's `stem`, `clamp` and `hex`, the wrench's
   * `socket`, `extension` and `bar`, and the jack's `jackHousing`, `jackSteel`
   * and `crankGrip`.
   */
  export type Colored =
    | "carrier"
    | "flange"
    | "pilot"
    | "tyre"
    | "rim"
    | "stem"
    | "clamp"
    | "hex"
    | "socket"
    | "extension"
    | "bar"
    | "jackHousing"
    | "jackSteel"
    | "crankGrip";

  /** The colour of each, where the author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = WHEEL_SERVICE_COLORS;

  /**
   * The turning flange and its pilot, the fastener seat and the underside
   * support contact.
   */
  export type HubAffordance = "spin" | "mount" | "fastenerMount" | "liftMount";

  /** The bore axis and two opposed grips on the outward tyre shoulder. */
  export type WheelAffordance = "mount" | "leftGrip" | "rightGrip";

  /** Hub coupling, axial turn in degrees and the turning hex drive. */
  export type FastenerAffordance = "mount" | "turn" | "drive";

  /** Hex recess and the wrench's round power grip. */
  export type WrenchAffordance = "drive" | "grip";

  /** Crank travel, its carried grip, the linked rack and upward saddle. */
  export type JackAffordance = "turn" | "grip" | "lift" | "mount";

  /**
   * Build a hub with an outward pilot and an underside lift point.
   *
   * In model space the axle sits `radius` above the origin along +X. `mount`
   * is its wheel seating plane at X = 0. `fastenerMount` is the pilot's
   * exterior face. Both frames point their +Y along the axle and turn with
   * `spin`, the flange's turn about the axle in degrees, forward positive.
   * `liftMount` lies on the inboard carrier's underside, faces down and stays.
   *
   * @param params Location, component mass and optional scene id, defaulting to `wheelHub`.
   * @returns The carrier with its turning flange and pilot.
   */
  export function createHub(
    params: IParams,
  ): IAutoMovieModelDeclaration<HubAffordance, Dimension> {
    return createWheelServiceHub(params);
  }

  /**
   * Build an upright wheel whose bore fits the hub pilot.
   *
   * Its rest tyre touches the floor at Y = 0. Its `mount` coincides with the
   * hub's `mount` at equal root poses. `leftGrip` and `rightGrip` give mirrored
   * hook contacts at Z = +`radius` and -`radius` as viewed from +X, with their
   * local +X along the tyre's tangent and +Y facing radially outward.
   *
   * @param params Location, component mass and optional scene id, defaulting to `serviceWheel`.
   * @returns An independently carryable rigid wheel with a physical bore.
   */
  export function createWheel(
    params: IParams,
  ): IAutoMovieModelDeclaration<WheelAffordance, Dimension> {
    return createWheelServiceWheel(params);
  }

  /**
   * Build a central hex fastener that turns on the hub's axle.
   *
   * Its clamping flange lies on the wheel's seat round the bore and holds the
   * wheel on the pilot. A flange no wider than the bore is reported.
   *
   * Align `mount` with the hub's `fastenerMount`. `turn` is signed degrees
   * about model +X. The `drive` frame keeps the hex's phase at its exterior
   * face, so aligning the wrench's `drive` follows the turned fastener.
   *
   * @param params Location, component mass and optional scene id, defaulting to `wheelFastener`.
   * @returns The mounting face, rotating head and carried drive site.
   */
  export function createFastener(
    params: IParams,
  ): IAutoMovieModelDeclaration<FastenerAffordance, Dimension> {
    return createWheelServiceFastener(params);
  }

  /**
   * Build a socket wrench with a physical recess matching the stock fastener.
   *
   * The origin is `drive` at the bottom of the cup. Its +Y points along the
   * shared +X axle even though the cup opens inward. The bar projects
   * sideways once beyond the tyre's face. `grip` wraps that bar along its
   * +Y model direction and faces +X from its centre.
   *
   * @param params Location, component mass and optional scene id, defaulting to `lugWrench`.
   * @returns A rigid wrench with drive and hand grip contacts.
   */
  export function createWrench(
    params: IParams,
  ): IAutoMovieModelDeclaration<WrenchAffordance, Dimension> {
    return createWheelServiceWrench(params);
  }

  /**
   * Build a ground-resting rack jack with one driven crank.
   *
   * `turn` winds from 0 about model +Z, `jackRise` for each full turn, until the
   * saddle has risen by `jackLift`. `grip` travels around that pivot as a
   * carried grip. The rack's `lift` follows from 0 to `jackLift` and raises
   * `mount`. At rest the saddle is level with the hub's underside when
   * the two floor origins have equal height.
   *
   * @param params Location, component mass and optional scene id, defaulting to `serviceJack`.
   * @returns The crank, linked rack and upward saddle contact.
   */
  export function createJack(
    params: IParams,
  ): IAutoMovieModelDeclaration<JackAffordance, Dimension> {
    return createWheelServiceJack(params);
  }

  /**
   * The sizes that differ from {@link REFERENCE}, each a number or a relation of drawn sizes.
   * Hand the same object to every part of one wheel change, so that they fit.
   */
  export interface IPartParams
    extends Readonly<
      Partial<
        Record<
          Exclude<keyof ISizes, "jackRise">,
          IAutoMovieModelDeclaration.IBind<number, string>
        >
      >
    > {
    /** Rise of the jack's saddle in one turn of its crank, metres. */
    readonly jackRise?: number;

    /** Mass of the part in kilograms. Absent, that of its own family's `REFERENCE`. */
    readonly mass?: IAutoMovieModelDeclaration.IBind<number, string>;

    /** High-detail forms in the frames of the solids, by `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * The hub of {@link createHub} as a part. The wheel's `mount` joins the port `mount`, whose
   * pilot must fit its bore, and the fastener's joins `fastenerMount`.
   */
  export function partHub(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareServiceHubPart(params);
  }

  /**
   * The wheel of {@link createWheel} as a part. It stands on its port `base`, seats on a hub by
   * its port `mount` and takes a fastener's clamp at its port `fastenerSeat`.
   */
  export function partWheel(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareServiceWheelPart(params);
  }

  /** The fastener of {@link createFastener} as a part, joined by its port `mount`. */
  export function partFastener(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareServiceFastenerPart(params);
  }

  /** The wrench of {@link createWrench} as a part, whose port `drive` joins a fastener's. */
  export function partWrench(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareServiceWrenchPart(params);
  }

  /** The jack of {@link createJack} as a part, which stands on its port `base`. */
  export function partJack(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareServiceJackPart(params);
  }
}
