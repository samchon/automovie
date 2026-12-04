import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieModelPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedFooting } from "../../animals/AutoMovieArchetypeQuadrupedFooting";
import { AutoMovieArchetypeQuadrupedMotion } from "../../animals/AutoMovieArchetypeQuadrupedMotion";
import type { EquineFlightClock } from "../equine-flight/EquineFlightClock";
import { QuadrupedSwingChord } from "./QuadrupedSwingChord";

/*
 * A swing's lift over the authored poles its hoof crosses: the arc's apex that
 * keeps the terminal bar clear of each pole where the hoof's path passes over
 * it.
 *
 * The swing's lift is an arc, its apex times the swing's rise at each share
 * (`AutoMovieArchetypeQuadrupedMotion.prepareSwing`). The footing bounds the terminal
 * bar by the capsule of its radius about its axis (`QuadrupedObstacleShape`)
 * and a pole by its own capsule, so the two clear where every point of the
 * bar's axis lies at least the sum of both radii from the pole's axis. In the
 * pole's cross-section, a point at a horizontal distance short of that sum must
 * stand above the pole's axis by the circle's height there; the lift raises the
 * whole bar, so the apex a share asks is the largest such shortfall over the
 * rise there. The bar is read from the endpoint to the fetlock as the body
 * carries its rest attitude. A swing that crosses no pole needs none, and keeps
 * its gait's apex.
 */
export namespace QuadrupedPoleSwing {
  /** Solve the extra clearance a particular swing needs above the poles. */
  export type Crossings = (aim: Aim, off: number, on: number) => () => number;

  /*
   * The hoof track's goal at a trajectory state and a swing share.
   */
  export type Aim = (
    moment: AutoMovieArchetypeTrajectory.IState,
    amount: number,
    weight?: number,
  ) => EquineFlightClock.IAim;

  /*
   * The terminal bar at a share of a swing, before its lift.
   */
  export interface IBar {
    /*
     * The endpoint on the ground beneath it, world metres.
     */
    ground: IAutoMovieVector3;
    /*
     * The bar's axis from the endpoint to the fetlock, world metres.
     */
    axis: IAutoMovieVector3;
  }

  /** Prepare one limb's pole clearance query from its fixed geometry. */
  export function prepareCrossings(
    ground: AutoMovieArchetypeQuadrupedFooting.IPlan | undefined,
    parts: readonly IAutoMovieModelPart[],
    shown: (seconds: number) => AutoMovieArchetypeTrajectory.IState,
  ): ((limb: AutoMovieArchetypeQuadrupedBody.Limb, chain: readonly IAutoMovieVector3[]) => Crossings) | undefined {
    if (ground === undefined || ground.poles.length === 0) return undefined;
    const poles: readonly IAxis[] = ground.poles.map(
      (pole: AutoMovieArchetypeQuadrupedFooting.IPole): IAxis => ({
        radius: pole.radius,
        across: prepareAcross(pole),
      }),
    );
    const swing: (u: number) => AutoMovieArchetypeQuadrupedMotion.ISwingResult =
      AutoMovieArchetypeQuadrupedMotion.prepareSwing();
    const knots: readonly ISwingKnot[] = Array.from(
      { length: SHARES - 1 },
      (_unused: unknown, index: number): ISwingKnot => {
        const share: number = (index + 1) / SHARES;
        const row: AutoMovieArchetypeQuadrupedMotion.ISwingResult = swing(share);
        return { share, ...row, weight: QuadrupedSwingChord.weight(row.along) };
      },
    ).filter((knot): boolean => knot.rise > 0);
    return (
      limb: AutoMovieArchetypeQuadrupedBody.Limb,
      chain: readonly IAutoMovieVector3[],
    ): Crossings => {
      const up: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        chain[3]!,
        chain[4]!,
      );
      const radius: number = round(limb, parts);
      const clearances: readonly IClearance[] = poles.map(
        ({ radius: poleRadius, across }: IAxis): IClearance => {
          const reach: number = poleRadius + radius;
          return { reach, reachSquared: reach * reach, across };
        },
      );
      const neutralX: number = chain[0]!.x;
      return (aim: Aim, off: number, on: number): (() => number) => {
        const duration: number = on - off;
        const samples: readonly ISwingProbe[] = knots.map(
          (knot): ISwingProbe => ({
            ...knot,
            time: off + knot.share * duration,
          }),
        );
        return (): number => apex(
          clearances,
          samples,
          (knot: ISwingProbe): IBar => {
            const moment: AutoMovieArchetypeTrajectory.IState = shown(knot.time);
            const goal: EquineFlightClock.IAim = aim(
              moment,
              knot.along,
              knot.weight,
            );
            const x: number = goal.x ?? neutralX;
            return {
              ground: AutoMovieArchetypeFrame.point(moment.placement, {
                x,
                y: floor(goal, x),
                z: goal.z,
              }),
              axis: AutoMovieEngineQuaternion.rotateVector(
                moment.placement.rotation,
                up,
              ),
            };
          },
        );
      };
    };
  }

  interface ISwingKnot extends AutoMovieArchetypeQuadrupedMotion.ISwingResult {
    share: number;
    weight: number;
  }

  interface ISwingProbe extends ISwingKnot {
    time: number;
  }

  interface IAxis {
    radius: number;
    across: (at: IAutoMovieVector3) => ICrossing;
  }

  interface IClearance {
    reach: number;
    reachSquared: number;
    across: (at: IAutoMovieVector3) => ICrossing;
  }

  /*
   * The apex a swing needs to clear the poles it crosses.
   * Parameter poles: The footing's prepared pole clearances.
   * Parameter knots: The swing's fixed samples with their eased shares and rises.
   * Parameter path: The terminal bar at a swing knot before its lift.
   * Returns: The apex, metres above the ground; zero when the swing crosses no
   * pole.
   */
  function apex(
    poles: readonly IClearance[],
    knots: readonly ISwingProbe[],
    path: (knot: ISwingProbe) => IBar,
  ): number {
    let needed: number = 0;
    for (const knot of knots) {
      const lift: number = knot.rise;
      const bar: IBar = path(knot);
      for (let j: number = 0; j <= BAR; j++) {
        const at: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
          bar.ground,
          bar.axis,
          j / BAR,
        );
        for (const { reach, reachSquared, across } of poles) {
          const { distance, height }: ICrossing = across(at);
          if (distance < reach)
            needed = Math.max(
              needed,
              (height + Math.sqrt(reachSquared - distance * distance) - at.y) /
                lift,
            );
        }
      }
    }
    return needed;
  }

  /*
   * A point's horizontal distance to a pole's axis, and the axis's height at
   * its point nearest it.
   */
  interface ICrossing {
    /*
     * Horizontal distance, metres.
     */
    distance: number;

    /*
     * The pole axis's world height there, metres.
     */
    height: number;
  }

  /*
   * A point's horizontal distance to a pole's axis and the axis's height at its
   * nearest point.
   */
  function prepareAcross(
    pole: AutoMovieArchetypeQuadrupedFooting.IPole,
  ): (at: IAutoMovieVector3) => ICrossing {
    const { x, y, z }: IAutoMovieVector3 = pole.from;
    const dx: number = pole.to.x - pole.from.x;
    const dy: number = pole.to.y - pole.from.y;
    const dz: number = pole.to.z - pole.from.z;
    const length: number = dx * dx + dz * dz;
    return (at: IAutoMovieVector3): ICrossing => {
      const share: number = length > 0
        ? Math.max(0, Math.min(1, ((at.x - x) * dx + (at.z - z) * dz) / length))
        : 0;
      return {
        distance: Math.hypot(at.x - (x + dx * share), at.z - (z + dz * share)),
        height: y + dy * share,
      };
    };
  }

  /*
   * A limb's terminal radius: its round bar's, as the ride pose admits it.
   */
  function round(
    limb: AutoMovieArchetypeQuadrupedBody.Limb,
    parts: readonly IAutoMovieModelPart[],
  ): number {
    const terminal: IAutoMovieModelPart | undefined = parts.find(
      (part: IAutoMovieModelPart): boolean =>
        part.id === AutoMovieArchetypeQuadrupedBody.BONES[limb][3],
    );
    if (
      terminal?.geometry.type !== "primitive" ||
      (terminal.geometry.shape.type !== "cylinder" &&
        terminal.geometry.shape.type !== "capsule")
    )
      throw new RangeError(`The ${limb} terminal solid is not a rigid bar`);
    return terminal.geometry.shape.radius;
  }

  /*
   * The ground's model height beneath a goal's footprint: its support plane's
   * there, the nominal floor when absent.
   */
  function floor(goal: EquineFlightClock.IAim, x: number): number {
    if (goal.surface === undefined) return 0;
    const { normal, point }: AutoMovieArchetypeQuadrupedFooting.ISurface =
      goal.surface;
    return (
      point.y -
      (normal.x * (x - point.x) + normal.z * (goal.z - point.z)) / normal.y
    );
  }
}

/*
 * Shares of a swing read for its pole crossings: about two per centimetre of a
 * metre-long swing's arc.
 */
const SHARES: number = 48;

/*
 * Points read along the terminal bar's axis at each share, its ends included.
 */
const BAR: number = 4;
