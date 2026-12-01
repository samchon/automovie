import type {
  IAutoMovieMotionGround,
  IAutoMovieVector3,
} from "@automovie/interface";

import { pendingKernel } from "../internal/pendingKernel";
import type { IAutoMovieEnginePrepared } from "../motion/IAutoMovieEnginePrepared";
import type { IAutoMovieEngineRefusal } from "../motion/IAutoMovieEngineRefusal";

/**
 * Footprints, tyre tracks and sinking in sand, mud or snow.
 *
 * Use it once a walk or a drive is planned, with its contacts. Read feet and
 * wheels from `at` so they sink. For rigid terrain use
 * `AutoMovieEngineMotionGroundFit`.
 *
 * Skill and seed change nothing here.
 */
export namespace AutoMovieEngineGroundImprint {
  /** A soft ground. */
  export interface IMaterial {
    /** Metres a contact sinks per pascal, not negative; 0 is rigid. */
    compliance: number;

    /** The deepest it sinks, metres, not negative. */
    depth: number;

    /** The share of displaced volume kept under the contact, 0 to 1. */
    compression: number;

    /** The steepest slope the sides stand at, degrees, above 0. */
    repose: number;

    /** Between the height samples, metres, positive. */
    spacing: number;
  }

  /** A contact pressed on the ground. */
  export interface IContact {
    /** The film second it presses. */
    from: number;

    /** The film second it leaves. */
    to: number;

    /** Its outline at a film second, world metres, counterclockwise seen from above. */
    outline: (seconds: number) => readonly IAutoMovieVector3[];

    /** The load it carries, newtons, not negative. */
    load: number;
  }

  /** A patch of ground and its contacts. */
  export interface IProps {
    /** The undisturbed ground. */
    ground: IAutoMovieMotionGround;

    /** The material. */
    material: IMaterial;

    /** The contacts in time order. */
    contacts: readonly IContact[];
  }

  /** One contact's print. */
  export interface IPrint {
    /** The contact's index. */
    contact: number;

    /** The deepest point under the undisturbed ground, metres. */
    depth: number;

    /** The film second it is fully pressed. */
    seconds: number;
  }

  /** The marked ground. */
  export interface IPrepared {
    /** The ground at a film second, pressed so far. */
    at: (seconds: number) => IAutoMovieMotionGround;

    /** The prints in time order; none on rigid ground. */
    prints: readonly IPrint[];

    /** How far a contact has sunk at a film second, metres. */
    sunk: (contact: number, seconds: number) => number;
  }

  /** Why marks are refused. */
  export type RefusalKind = "material" | "contact";

  /**
   * Presses contacts into soft ground in time order, each into what the ones
   * before it left.
   *
   * Displaced ground rises round a contact and slumps to the material's slope
   * of repose. Rigid ground takes no print.
   *
   * Follows Sumner, O'Brien and Hodgins 1999, "Animating sand, mud, and snow",
   * Comput. Graph. Forum 18:17.
   *
   * @param props The ground, material and contacts.
   * @returns The marked ground, or a refusal: `material` (axis `material`) with
   *   a figure out of range: use one in `feasible`; `contact` (axis
   *   `contacts[i].to`) that leaves before it presses: move it later.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function prepare(
    props: IProps,
  ): IAutoMovieEnginePrepared<IPrepared> | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEngineGroundImprint.prepare", [props]);
  }
}
