import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedFooting } from "../../animals/AutoMovieArchetypeQuadrupedFooting";
import { AutoMovieArchetypeQuadrupedMotion } from "../../animals/AutoMovieArchetypeQuadrupedMotion";
import type { IEquineFlightClockAim } from "../equine-flight/IEquineFlightClockAim";
import { weightQuadrupedSwingChord as quadrupedSwingChordWeight } from "./weightQuadrupedSwingChord";

import type { QuadrupedPoleSwingCrossings } from "./QuadrupedPoleSwingCrossings";
import type { QuadrupedPoleSwingAim } from "./QuadrupedPoleSwingAim";
import type { IQuadrupedPoleSwingBar } from "./IQuadrupedPoleSwingBar";

/** Prepare one limb's pole clearance query from its fixed geometry. */
export function prepareCrossingsQuadrupedPoleSwing(
  ground: AutoMovieArchetypeQuadrupedFooting.IPlan | undefined,
  parts: readonly IAutoMovieModelPart[],
  shown: (seconds: number) => AutoMovieArchetypeTrajectory.IState,
): ((limb: AutoMovieArchetypeQuadrupedBody.Limb, chain: readonly IAutoMovieVector3[]) => QuadrupedPoleSwingCrossings) | undefined {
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
      return { share, ...row, weight: quadrupedSwingChordWeight(row.along) };
    },
  ).filter((knot): boolean => knot.rise > 0);
  return (
    limb: AutoMovieArchetypeQuadrupedBody.Limb,
    chain: readonly IAutoMovieVector3[],
  ): QuadrupedPoleSwingCrossings => {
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
    return (aim: QuadrupedPoleSwingAim, off: number, on: number): (() => number) => {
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
        (knot: ISwingProbe): IQuadrupedPoleSwingBar => {
          const moment: AutoMovieArchetypeTrajectory.IState = shown(knot.time);
          const goal: IEquineFlightClockAim = aim(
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

/**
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
  path: (knot: ISwingProbe) => IQuadrupedPoleSwingBar,
): number {
  let needed: number = 0;
  for (const knot of knots) {
    const lift: number = knot.rise;
    const bar: IQuadrupedPoleSwingBar = path(knot);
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

/**
 * A point's horizontal distance to a pole's axis, and the axis's height at
 * its point nearest it.
 */
interface ICrossing {
  /**
   * Horizontal distance, metres.
   */
  distance: number;

  /**
   * The pole axis's world height there, metres.
   */
  height: number;
}

/**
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

/**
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

/**
 * The ground's model height beneath a goal's footprint: its support plane's
 * there, the nominal floor when absent.
 */
function floor(goal: IEquineFlightClockAim, x: number): number {
  if (goal.surface === undefined) return 0;
  const { normal, point }: AutoMovieArchetypeQuadrupedFooting.ISurface =
    goal.surface;
  return (
    point.y -
    (normal.x * (x - point.x) + normal.z * (goal.z - point.z)) / normal.y
  );
}

/**
 * Shares of a swing read for its pole crossings: about two per centimetre of a
 * metre-long swing's arc.
 */
const SHARES: number = 48;

/**
 * Points read along the terminal bar's axis at each share, its ends included.
 */
const BAR: number = 4;
