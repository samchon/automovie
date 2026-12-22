import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IGaitKnot } from "./IGaitKnot";
import type { IGaitRoot } from "./IGaitRoot";
import type { IMassPath } from "./IMassPath";

/**
 * The root's reference path of a plan, held at its ends outside the plan.
 *
 * It is plain data, since the compiler keeps a planned action by its content.
 * `prepareGuide` reads it.
 *
 * - `steps`: a pendulum over the soles, turned by every swinging foot.
 * - `eased`: it comes to rest at every knot, as between bearings.
 * - `leaning`: a standing body answers blows and steady pulls as a critically
 *   damped pendulum.
 * - `drawn`: a standing body goes over unhindered along a steady pull.
 */
export type IGaitGuide =
  | {
      type: "steps";

      /** The second of the plan from which the path and the turns count. The body rests before it. */
      delay: number;
      path: IMassPath;

      /** The heading before every turn, and what each swinging foot adds to it, degrees. */
      heading: number;
      turns: readonly { leave: number; land: number; degrees: number }[];
    }
  | { type: "eased"; knots: readonly IGaitKnot[] }
  | {
      type: "leaning";
      root: IGaitRoot;

      /** The plan's length. */
      seconds: number;

      /** How fast the lean dies out, per second. */
      rate: number;

      /** Each adds a speed at once and moves the place at which the body comes to rest. */
      onsets: readonly { second: number; velocity: IAutoMovieVector3; lean: IAutoMovieVector3 }[];
    }
  | {
      type: "drawn";
      root: IGaitRoot;

      /** When the pull begins and the plan ends. */
      start: number;
      seconds: number;

      /** The pendulum's `w`, per second. */
      frequency: number;

      /** The pull over the pendulum's stiffness. */
      lean: IAutoMovieVector3;
    };
