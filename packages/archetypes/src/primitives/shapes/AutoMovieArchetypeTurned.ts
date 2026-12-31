import type { IAutoMovieModelDeclaration, IAutoMoviePartLeaf } from "@automovie/interface";

import { declareTurnedBall } from "../../internal/primitives/turned/declareTurnedBall";
import { declareTurnedCapsule } from "../../internal/primitives/turned/declareTurnedCapsule";
import { declareTurnedCone } from "../../internal/primitives/turned/declareTurnedCone";
import { declareTurnedDome } from "../../internal/primitives/turned/declareTurnedDome";
import { declareTurnedSolid } from "../../internal/primitives/turned/declareTurnedSolid";
import { declareTurnedTorus } from "../../internal/primitives/turned/declareTurnedTorus";
import { declareTurnedVessel } from "../../internal/primitives/turned/declareTurnedVessel";
import type { IAutoMovieArchetypeSolid } from "./IAutoMovieArchetypeSolid";

/** Round bodies turned about local `+Y` from order-stations. */
export namespace AutoMovieArchetypeTurned {
  type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** One outer station of a solid, metres. Stations rise in `y`. */
  export interface IStation {
    readonly y: Measure;
    readonly radius: Measure;
    /** Free inner radius, metres. Absent, solid at this station. */
    readonly bore?: Measure;
  }

  /** Stations of a solid from low to high, at least two. */
  export type IStations = readonly [IStation, IStation, ...IStation[]];

  /** A circular sector in degrees, from `+X` toward `+Z`. */
  export interface IArc {
    readonly from: Measure;
    readonly to: Measure;
  }

  /** A held stretch of a round turned body, metres. */
  export interface IGrip {
    /** Height of the middle of the held length, metres. */
    readonly at: Measure;
    /** Held length along the axis, metres. */
    readonly length: Measure;
    /** Radius at `at`, metres. */
    readonly radius: Measure;
  }

  /** Inputs of one turned solid along the part's `+Y`. */
  export interface ISolidInput extends IAutoMovieArchetypeSolid {
    readonly stations: IStations;
    readonly arc?: IArc;
    readonly grips?: Readonly<Record<string, IGrip>>;
    /** End that carries the mount. `"bottom"` when absent. */
    readonly by?: "bottom" | "top";
  }

  /** One outer station of a vessel, metres. Stations rise in `y`. */
  export interface IVesselStation {
    readonly y: Measure;
    readonly radius: Measure;
  }

  /** A hollow with one free radius over its whole height. */
  export interface IWallBore {
    readonly bore: Measure;
  }

  /** A wall thickness in metres, or one bore. */
  export type IWall = Measure | IWallBore;

  /** A palm on the outside of a vessel wall. */
  export interface IVesselGrip {
    /** Height of the palm's middle, metres. */
    readonly at: Measure;
    /** Direction round `+Y` from `+X` toward `+Z`, degrees. */
    readonly toward: Measure;
    /** Width across the wall at `toward`, metres. */
    readonly width: Measure;
    /** Height up the wall, metres. */
    readonly height: Measure;
  }

  /** Inputs of one open vessel with a floor and wall. */
  export interface IVesselInput extends IAutoMovieArchetypeSolid {
    readonly stations: readonly [IVesselStation, IVesselStation, ...IVesselStation[]];
    /** Level wall thickness, or one bore over the whole height, metres. */
    readonly wall: IWall;
    /** Floor thickness above the foot, metres. */
    readonly floor: Measure;
    /** Site name to the angle on the rim, degrees. */
    readonly lips?: Readonly<Record<string, Measure>>;
    readonly grips?: Readonly<Record<string, IVesselGrip>>;
    /** End that carries the mount. `"bottom"` when absent. */
    readonly by?: "bottom" | "rim";
  }

  /** Inputs of one ball about its middle. */
  export interface IBallInput extends IAutoMovieArchetypeSolid {
    readonly radius: Measure;
    /** Mount at the bottom when absent. */
    readonly by?: "bottom" | "middle" | "top";
  }

  /** Inputs of one ellipsoidal dome wall centred on the part origin. */
  export interface IDomeInput extends IAutoMovieArchetypeSolid {
    readonly radii: Readonly<Record<"x" | "y" | "z", Measure>>;
    /** Wall thickness inward from the outer ellipsoid, metres. */
    readonly wall: Measure;
    /** Latitude band covered in degrees from -90 to 90. */
    readonly latitude: IArc;
    /** Optional longitude band covered in degrees from `+X` toward `+Z`. */
    readonly arc?: IArc;
    readonly latitudes?: Measure;
    readonly longitudes?: Measure;
    readonly touch?: "vertex" | "face";
    /** Mount at the lower rim, origin or upper rim. `"bottom"` when absent. */
    readonly by?: "bottom" | "middle" | "top";
  }

  /** Inputs of one upright cone with its flat base at `+height / 2`. */
  export interface IConeInput extends IAutoMovieArchetypeSolid {
    readonly radius: Measure;
    readonly height: Measure;
    /** Mount at the flat base, apex or middle. `"base"` when absent. */
    readonly by?: "base" | "apex" | "middle";
  }

  /** Inputs of one capsule along local `+Y`. */
  export interface ICapsuleInput extends IAutoMovieArchetypeSolid {
    readonly radius: Measure;
    /** Cylindrical length between the hemispherical caps, metres. */
    readonly height: Measure;
    readonly deviation?: Measure;
    /** Mount at the bottom pole, middle or top pole. `"bottom"` when absent. */
    readonly by?: "bottom" | "middle" | "top";
  }

  /** Stacked whole turns of a torus along local `+Y`. */
  export interface ITorusWinds {
    readonly turns: Measure;
    readonly length: Measure;
    readonly after?: readonly string[];
  }

  /** Inputs of one torus in the local XZ plane about `+Y`. */
  export interface ITorusInput extends IAutoMovieArchetypeSolid {
    readonly radius: Measure;
    readonly tube: Measure;
    readonly sides?: Measure;
    readonly segments?: Measure;
    readonly arc?: IArc;
    readonly radii?: "vertex" | "face";
    readonly round?: boolean;
    readonly winds?: ITorusWinds;
    /** Mount at the ring middle. `"base"` when absent. */
    readonly by?: "base";
  }

  /** Declare a turned solid from outer stations with optional bore and arc. */
  export function solid(input: ISolidInput): IAutoMoviePartLeaf {
    return declareTurnedSolid(input);
  }

  /** Declare one open vessel with a floor, wall, rim sites and optional grips. */
  export function vessel(input: IVesselInput): IAutoMoviePartLeaf {
    return declareTurnedVessel(input);
  }

  /** Declare a ball solid or hollow according to its matter. */
  export function ball(input: IBallInput): IAutoMoviePartLeaf {
    return declareTurnedBall(input);
  }

  /** Declare one ellipsoidal dome wall with lower and upper station ports. */
  export function dome(input: IDomeInput): IAutoMoviePartLeaf {
    return declareTurnedDome(input);
  }

  /** Declare one cone with base, apex and mount ports. */
  export function cone(input: IConeInput): IAutoMoviePartLeaf {
    return declareTurnedCone(input);
  }

  /** Declare one capsule with pole and mount ports. */
  export function capsule(input: ICapsuleInput): IAutoMoviePartLeaf {
    return declareTurnedCapsule(input);
  }

  /** Declare one torus about the local `+Y` axis. */
  export function torus(input: ITorusInput): IAutoMoviePartLeaf {
    return declareTurnedTorus(input);
  }
}
