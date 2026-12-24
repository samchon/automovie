import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration } from "@automovie/interface";
import type { IWheelServiceDimensions } from "../../../internal/wheel-service/IWheelServiceDimensions";
import { WHEEL_SERVICE_SIZE } from "../../../internal/wheel-service/WHEEL_SERVICE_SIZE";
import { createWheelServiceFastener } from "../../../internal/wheel-service/createWheelServiceFastener";
import { createWheelServiceHub } from "../../../internal/wheel-service/createWheelServiceHub";
import { createWheelServiceJack } from "../../../internal/wheel-service/createWheelServiceJack";
import { createWheelServiceWheel } from "../../../internal/wheel-service/createWheelServiceWheel";
import { createWheelServiceWrench } from "../../../internal/wheel-service/createWheelServiceWrench";

/** Builds mating stock parts for virtual wheel service. */
export namespace AutoMovieArchetypeWheelService {
  /** Each part has an independent, authorable scene identity. */
  export interface IParams {
    location: IAutoMovieCompilerLocation;
    /** Weighed component in kilograms. */
    mass: number;
    /**
     * The sizes that differ from {@link REFERENCE}, in metres. Hand the same
     * object to every component of one wheel change, so that they fit.
     */
    sizes?: Partial<ISizes>;
    /** Scene id. Omitting it uses the component's stable stock id. */
    id?: string;
  }

  /** The sizes the five components share, in metres. */
  export type ISizes = IWheelServiceDimensions;

  /** Each component's mass and the sizes it has or must fit. */
  export type Dimension = "mass" | keyof ISizes;

  /**
   * One authored set of matching sizes; no product was measured. The clamping
   * flange of the fastener covers the wheel's bore.
   */
  export const REFERENCE: Readonly<ISizes> = WHEEL_SERVICE_SIZE;

  /** The fixed pilot, the fastener seat and the underside support contact. */
  export type HubAffordance = "mount" | "fastenerMount" | "liftPoint";

  /** The bore axis and two opposed grips on the outward tyre shoulder. */
  export type WheelAffordance = "mount" | "gripLeft" | "gripRight";

  /** Hub coupling, axial turn in degrees and the turning hex drive. */
  export type FastenerAffordance = "mount" | "turn" | "drive";

  /** Hex recess and the wrench's round power grip. */
  export type WrenchAffordance = "drive" | "grip";

  /** Crank travel, its carried grip, the linked rack and upward saddle. */
  export type JackAffordance = "turn" | "handle" | "lift" | "saddle";

  /**
   * Build a fixed hub with an outward pilot and an underside lift point.
   *
   * In model space the axle sits `radius` above the origin along +X. `mount`
   * is its wheel seating plane at X = 0. `fastenerMount` is the pilot's
   * exterior face. Both frames point their +Y along the axle. `liftPoint`
   * lies on the inboard carrier's underside and faces down.
   *
   * @param params Location, component mass and optional scene id, defaulting to `wheelHub`.
   * @returns The rigid carrier, flange and pilot.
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
   * hub's `mount` at equal root poses. `gripLeft` and `gripRight` give mirrored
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
   * `turn` takes 0–360 degrees about model +Z. `handle` travels around that
   * pivot as a carried grip. The rack's `lift` follows from 0 to `jackRise` and
   * raises `saddle`. At rest the saddle is level with the hub's underside when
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
}
