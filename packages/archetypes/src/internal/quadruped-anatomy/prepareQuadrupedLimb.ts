import { AutoMovieCoreKinematics, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieAngleRange,
  IAutoMovieTwoBoneIK,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { solveQuadrupedSupportPlane } from "../quadruped-footing/solveQuadrupedSupportPlane";
import { createArchetypeError } from "../seeded-parameters/createArchetypeError";
import type { IQuadrupedLimbFold } from "./IQuadrupedLimbFold";
import type { IQuadrupedLimbOriented } from "./IQuadrupedLimbOriented";
import type { IQuadrupedLimbPiece } from "./IQuadrupedLimbPiece";
import type { IQuadrupedLimbPrepared } from "./IQuadrupedLimbPrepared";
import type { IQuadrupedLimbRange } from "./IQuadrupedLimbRange";

/**
 * Snapshot four lengths and neutral relative angles.
 *
 * @param source Five neutral controls, root to terminal, metres.
 * @param fore True for a fore elbow's rear branch and negative relative fold;
 *   false for a hind stifle's front branch and positive fold.
 * @param flexion The second bar's declared flexion range at its joint, the
 *   elbow or the stifle, degrees from the source's neutral angle, positive
 *   swinging its far end backward; the reach band holds that joint within it.
 *   Absent, the joint turns freely and the band is the triangle's whole one.
 * @param owner The archetype and exact path of the chain in its source.
 * @returns A prepared chain or the control, length, plane or range finding.
 */
export function prepareQuadrupedLimb(
  source: readonly IAutoMovieVector3[],
  fore: boolean,
  flexion: IAutoMovieAngleRange | undefined,
  owner: { readonly archetype: string; readonly path: string },
): AutoMovieArchetype.IAdmission<IQuadrupedLimbPrepared> {
  if (source.length !== 5)
    return refuse(source.length, "",
      "A quadruped limb requires five actual controls and a fore/hind branch",
      "Supply five neutral controls from the limb's root through the terminal.",
    );
  const lengths: readonly number[] = source
    .slice(1)
    .map((point: IAutoMovieVector3, index: number): number =>
      Math.hypot(
        point.x - source[index]!.x,
        point.y - source[index]!.y,
        point.z - source[index]!.z,
      ),
    );
  const invalidLength: number = lengths.findIndex(
    (length: number): boolean => length <= 0,
  );
  if (invalidLength !== -1)
    return refuse(lengths[invalidLength], `[${invalidLength + 1}]`,
      "A quadruped limb requires four positive actual lengths",
      "Give each successive control a positive separation from the previous one.",
    );

  const plane: number = source[0]!.x;
  const sourceScale: number = Math.max(
    ...lengths,
    ...source.flatMap((point: IAutoMovieVector3): number[] => [
      Math.abs(point.x),
      Math.abs(point.y),
      Math.abs(point.z),
    ]),
  );
  const roundoff: number = 64 * Number.EPSILON * sourceScale;
  const outside: number = source.findIndex(
    (point: IAutoMovieVector3): boolean => Math.abs(point.x - plane) > roundoff,
  );
  if (outside !== -1)
    return refuse(source[outside]!.x, `[${outside}].x`,
      "Actual quadruped controls must share a sagittal plane",
      "Place all neutral controls on the root's sagittal plane.",
    );

  const a: number = lengths[0]!;
  const b: number = lengths[1]!;
  const c: number = lengths[2]!;
  const d: number = lengths[3]!;
  const angles: readonly number[] = source
    .slice(1)
    .map((point: IAutoMovieVector3, index: number): number =>
      Math.atan2(point.z - source[index]!.z, source[index]!.y - point.y),
    );
  const neutralBend: number = angles[2]! - angles[1]!;
  const slope: number = angles[3]! - angles[2]!;
  const branch: -1 | 1 = fore ? -1 : 1;
  // The second bar's angles from the first that its joint's range admits: positive flexion turns it backward, against these angles.
  const relative: readonly [number, number] | undefined =
    flexion === undefined
      ? undefined
      : [
          angles[1]! - angles[0]! - flexion.max * AutoMovieArchetypeUnits.DEGREE,
          angles[1]! - angles[0]! - flexion.min * AutoMovieArchetypeUnits.DEGREE,
        ];

  /**
   * Preserve neutral relative fold; an oriented terminal is removed from the
   * lower resultant. The band is the root-to-end distances the triangle
   * spans while the middle joint stays within its range: the lower resultant
   * turns from the first bar by the joint's angle plus its own offset, on the
   * side the branch keeps (forward for a fore elbow, backward for a hind
   * stifle), and the distance shrinks as that turn grows.
   */
  function piece(fold: number, oriented: boolean): IQuadrupedLimbPiece {
    const bend: number =
      neutralBend + branch * fold * AutoMovieArchetypeUnits.DEGREE;
    const terminal: number = oriented ? 0 : d;
    const z: number = c * Math.sin(bend) + terminal * Math.sin(bend + slope);
    const y: number =
      -b - c * Math.cos(bend) - terminal * Math.cos(bend + slope);
    const lower: number = Math.hypot(z, y);
    const offset: number = Math.atan2(z, -y);
    const [least, most] = turns(offset);
    const distance = (turn: number): number =>
      turn === Math.PI
        ? Math.abs(a - lower)
        : Math.hypot(a + lower * Math.cos(turn), lower * Math.sin(turn));
    const minimum: number = distance(most);
    const maximum: number = distance(least);
    if (lower <= 0 || maximum <= minimum)
      throw new RangeError(
        `The folded quadruped carriage has no representable positive triangle band at fold ${fold} degrees`,
      );
    return { bend, lower, offset, minimum, maximum };
  }

  /**
   * The least and greatest turn of the lower resultant from the first bar,
   * radians in [0, π], on the branch's side, that the middle joint's range
   * admits; the whole half circle for a free joint.
   */
  function turns(offset: number): readonly [number, number] {
    if (relative === undefined) return [0, Math.PI];
    const side: number = -branch;
    let least: number = Infinity;
    let most: number = -Infinity;
    // The range's turns on the branch's side, read once per whole turn it may wrap by.
    for (const wrap of [-2 * Math.PI, 0, 2 * Math.PI]) {
      const low: number = side * (relative[side > 0 ? 0 : 1] + offset) + wrap;
      const high: number = side * (relative[side > 0 ? 1 : 0] + offset) + wrap;
      if (high < 0 || low > Math.PI) continue;
      least = Math.min(least, Math.max(0, low));
      most = Math.max(most, Math.min(Math.PI, high));
    }
    if (least > most)
      throw new RangeError(
        "The quadruped middle joint's range admits no turn on its branch",
      );
    return [least, most];
  }

  /**
   * Non-throwing sagittal plane check for feasibility search loops.
   */
  function isAdmitted(point: IAutoMovieVector3): boolean {
    const scale: number = Math.max(
      sourceScale,
      Math.abs(point.x),
      Math.abs(point.y),
      Math.abs(point.z),
    );
    return Math.abs(point.x - plane) <= 64 * Number.EPSILON * scale;
  }

  /**
   * Accept binary64 sagittal noise without projecting an input point.
   */
  function admit(point: IAutoMovieVector3): void {
    if (!isAdmitted(point))
      throw new RangeError(
        "Quadruped goals must remain in the actual sagittal plane",
      );
  }

  /**
   * Non-throwing triangle fit for search loops: returns `undefined` instead of
   * allocating a `RangeError` stack trace on out-of-band candidates.
   */
  function tryFit(
    root: IAutoMovieVector3,
    goal: IAutoMovieVector3,
    lower: IQuadrupedLimbPiece,
    oriented: boolean,
    supportPlane: boolean = false,
  ): IAutoMovieVector3[] | undefined {
    if (!isAdmitted(root)) return undefined;
    if (supportPlane && goal.x !== root.x) {
      try {
        return solveQuadrupedSupportPlane(
          root,
          goal,
          (planar: IAutoMovieVector3): IAutoMovieVector3[] => {
            const inner: IAutoMovieVector3[] | undefined = tryFit(
              root,
              planar,
              lower,
              oriented,
            );
            if (inner === undefined) throw new RangeError("unreachable");
            return inner;
          },
        );
      } catch (error) {
        if (error instanceof RangeError) return undefined;
        throw error;
      }
    }
    if (!isAdmitted(goal)) return undefined;
    const dy: number = goal.y - root.y;
    const dz: number = goal.z - root.z;
    const distance: number = Math.hypot(dy, dz);
    if (distance <= 0 || distance < lower.minimum || distance > lower.maximum)
      return undefined;
    const lowerLen: number = lower.lower;
    if (distance <= Math.abs(a - lowerLen) || distance >= a + lowerLen)
      return undefined;
    const cosine: number =
      (a * a + distance * distance - lowerLen * lowerLen) / (2 * a * distance);
    if (!(cosine >= -1 && cosine <= 1)) return undefined;
    const upper: number = Math.atan2(dz, -dy) + branch * Math.acos(cosine);
    const elbow: IAutoMovieVector3 = {
      x: root.x,
      y: root.y - a * Math.cos(upper),
      z: root.z + a * Math.sin(upper),
    };
    const lowerDistance: number = Math.hypot(
      goal.y - elbow.y,
      goal.z - elbow.z,
    );
    if (lowerDistance <= 0) return undefined;
    const middle: number =
      Math.atan2(goal.z - elbow.z, elbow.y - goal.y) - lower.offset;
    const wrist: IAutoMovieVector3 = {
      x: root.x,
      y: elbow.y - b * Math.cos(middle),
      z: elbow.z + b * Math.sin(middle),
    };
    const ankle: IAutoMovieVector3 = oriented
      ? { ...goal }
      : {
          x: root.x,
          y: wrist.y - c * Math.cos(middle + lower.bend),
          z: wrist.z + c * Math.sin(middle + lower.bend),
        };
    return [{ ...root }, elbow, wrist, ankle];
  }

  /**
   * Non-throwing check that all four actual lengths are preserved.
   */
  function lengthsValid(solved: readonly IAutoMovieVector3[]): boolean {
    for (let index: number = 0; index < 4; index++) {
      const dx: number = solved[index + 1]!.x - solved[index]!.x;
      const dy: number = solved[index + 1]!.y - solved[index]!.y;
      const dz: number = solved[index + 1]!.z - solved[index]!.z;
      const sq: number = dx * dx + dy * dy + dz * dz;
      const length: number =
        sq > 0 && Number.isFinite(sq) ? Math.sqrt(sq) : Math.hypot(dx, dy, dz);
      const expected: number = lengths[index]!;
      if (
        length <= 0 ||
        Math.abs(length - expected) >
          64 * Number.EPSILON * (length > expected ? length : expected)
      )
        return false;
    }
    return true;
  }

  /**
   * One strict triangle owner fits either the terminal or the oriented ankle
   * target.
   */
  function fit(
    root: IAutoMovieVector3,
    goal: IAutoMovieVector3,
    fold: number,
    lower: IQuadrupedLimbPiece,
    solve: (distance: number) => IAutoMovieTwoBoneIK,
    oriented: boolean,
    supportPlane: boolean = false,
  ): IAutoMovieVector3[] {
    admit(root);
    if (supportPlane && goal.x !== root.x)
      return solveQuadrupedSupportPlane(
        root,
        goal,
        (planar: IAutoMovieVector3): IAutoMovieVector3[] =>
          fit(root, planar, fold, lower, solve, oriented),
      );
    admit(goal);
    const dy: number = goal.y - root.y;
    const dz: number = goal.z - root.z;
    const distance: number = Math.hypot(dy, dz);
    if (distance <= 0 || distance < lower.minimum || distance > lower.maximum)
      throw new RangeError(
        `Quadruped reach ${distance} m is outside [${lower.minimum}, ${lower.maximum}] m or has no direction at fold ${fold} degrees`,
      );
    let triangle: IAutoMovieTwoBoneIK;
    try {
      triangle = solve(distance);
    } catch (error) {
      throw new RangeError(
        error instanceof Error
          ? error.message
          : "The admitted quadruped triangle is unrepresentable",
      );
    }
    if (triangle.clamped)
      throw new RangeError(
        "A clamped or unrepresentable quadruped triangle cannot satisfy its goal",
      );
    const upper: number =
      Math.atan2(dz, -dy) +
      branch * triangle.lift * AutoMovieArchetypeUnits.DEGREE;
    const elbow: IAutoMovieVector3 = {
      x: root.x,
      y: root.y - a * Math.cos(upper),
      z: root.z + a * Math.sin(upper),
    };
    const lowerDistance: number = Math.hypot(
      goal.y - elbow.y,
      goal.z - elbow.z,
    );
    if (lowerDistance <= 0)
      throw new RangeError(
        "The solved quadruped lower carriage has no representable direction",
      );
    const middle: number =
      Math.atan2(goal.z - elbow.z, elbow.y - goal.y) - lower.offset;
    const wrist: IAutoMovieVector3 = {
      x: root.x,
      y: elbow.y - b * Math.cos(middle),
      z: elbow.z + b * Math.sin(middle),
    };
    const ankle: IAutoMovieVector3 = oriented
      ? { ...goal }
      : {
          x: root.x,
          y: wrist.y - c * Math.cos(middle + lower.bend),
          z: wrist.z + c * Math.sin(middle + lower.bend),
        };
    return [{ ...root }, elbow, wrist, ankle];
  }

  /**
   * Refuse a solved representation that cannot retain the four positive
   * lengths.
   */
  function checked(solved: IAutoMovieVector3[]): IAutoMovieVector3[] {
    for (let index: number = 0; index < 4; index++) {
      const length: number = Math.hypot(
        solved[index + 1]!.x - solved[index]!.x,
        solved[index + 1]!.y - solved[index]!.y,
        solved[index + 1]!.z - solved[index]!.z,
      );
      if (
        length <= 0 ||
        Math.abs(length - lengths[index]!) >
          64 * Number.EPSILON * Math.max(length, lengths[index]!)
      )
        throw new RangeError(
          "The quadruped solution cannot represent all four actual lengths",
        );
    }
    return solved;
  }

  try {
    piece(0, false);
  } catch (error: unknown) {
    if (!(error instanceof RangeError)) throw error;
    return refuse(
      flexion ?? source,
      "",
      error.message,
      "Supply a neutral carriage and middle joint range with a positive reach interval.",
    );
  }
  const value: IQuadrupedLimbPrepared = {
    range: (fold: number): IQuadrupedLimbRange => {
      const lower: IQuadrupedLimbPiece = piece(fold, false);
      return { minimum: lower.minimum, maximum: lower.maximum };
    },
    solve: (
      root: IAutoMovieVector3,
      goal: IAutoMovieVector3,
      fold: number,
    ): IAutoMovieVector3[] => {
      const lower: IQuadrupedLimbPiece = piece(fold, false);
      return checked([
        ...fit(root, goal, fold, lower, AutoMovieCoreKinematics.prepareSolveTwoBoneIK(a, lower.lower), false),
        { ...goal },
      ]);
    },
    oriented: (
      direction: IAutoMovieVector3,
      supportPlane: boolean = false,
    ): IQuadrupedLimbOriented => {
      const magnitude: number = Math.hypot(
        direction.x,
        direction.y,
        direction.z,
      );
      // The norm can overflow even when the unit direction can be formed;
      // an infinite norm marks that overflow of the code's own arithmetic.
      const direct: boolean = !(magnitude === 0 || magnitude === Infinity);
      const axis: IAutoMovieVector3 = direct
        ? {
            x: direction.x / magnitude,
            y: direction.y / magnitude,
            z: direction.z / magnitude,
          }
        : AutoMovieCoreVector3.normalize(direction);
      if (!direct && AutoMovieCoreVector3.length(axis) <= 0)
        throw new RangeError(
          "A terminal direction must have representable positive magnitude",
        );
      if (!supportPlane && Math.abs(axis.x) > 64 * Number.EPSILON)
        throw new RangeError(
          "The terminal direction must remain in the actual sagittal plane",
        );
      const terminal: IAutoMovieVector3 = {
        x: d * axis.x,
        y: d * axis.y,
        z: d * axis.z,
      };

      /**
       * Move from the exact terminal endpoint to the constrained proximal
       * target.
       */
      function target(endpoint: IAutoMovieVector3): IAutoMovieVector3 {
        if (!supportPlane) admit(endpoint);
        const goal: IAutoMovieVector3 = {
          x: endpoint.x - terminal.x,
          y: endpoint.y - terminal.y,
          z: endpoint.z - terminal.z,
        };
        if (!supportPlane) admit(goal);
        return goal;
      }
      // Stance uses one neutral triangle for this fixed foot orientation.
      let stance: IQuadrupedLimbFold | undefined;
      /** Prepare the fixed geometry for repeated fits at this fold. */
      function prepare(fold: number): IQuadrupedLimbFold {
        if (fold === 0 && stance !== undefined) return stance;
        const lower: IQuadrupedLimbPiece = piece(fold, true);
        // A seat-frame reader needs the hind reach but no hind pose.
        let solve: ((distance: number) => IAutoMovieTwoBoneIK) | undefined;
        const prepared: IQuadrupedLimbFold = {
          reach: { minimum: lower.minimum, maximum: lower.maximum },
          lowerLength: lower.lower,
          solve: (
            root: IAutoMovieVector3,
            endpoint: IAutoMovieVector3,
          ): IAutoMovieVector3[] => {
            solve ??= AutoMovieCoreKinematics.prepareSolveTwoBoneIK(a, lower.lower);
            return checked([
              ...fit(root, target(endpoint), fold, lower, solve, true, supportPlane),
              { ...endpoint },
            ]);
          },
          trySolve: (
            root: IAutoMovieVector3,
            endpoint: IAutoMovieVector3,
          ): IAutoMovieVector3[] | undefined => {
            if (!supportPlane && !isAdmitted(endpoint)) return undefined;
            const goal: IAutoMovieVector3 = {
              x: endpoint.x - terminal.x,
              y: endpoint.y - terminal.y,
              z: endpoint.z - terminal.z,
            };
            if (!supportPlane && !isAdmitted(goal)) return undefined;
            const chain4: IAutoMovieVector3[] | undefined = tryFit(root, goal, lower, true, supportPlane);
            if (chain4 === undefined) return undefined;
            chain4.push({ ...endpoint });
            return lengthsValid(chain4) ? chain4 : undefined;
          },
        };
        if (fold === 0) stance = prepared;
        return prepared;
      }
      return {
        range: (fold: number): IQuadrupedLimbRange => {
          const lower: IQuadrupedLimbPiece = piece(fold, true);
          return { minimum: lower.minimum, maximum: lower.maximum };
        },
        prepare,
        target,
        solve: (
          root: IAutoMovieVector3,
          endpoint: IAutoMovieVector3,
          fold: number,
        ): IAutoMovieVector3[] => prepare(fold).solve(root, endpoint),
      };
    },
  };
  return { success: true, value };

  function refuse(
    value: unknown,
    suffix: string,
    reason: string,
    fix: string,
  ): AutoMovieArchetype.IAdmission<never> {
    return {
      success: false,
      value: null,
      errors: [
        createArchetypeError({
          kind: "articulation",
          archetype: owner.archetype,
          axis: "limb",
          path: `${owner.path}${suffix}`,
          value,
          reason,
          fix,
        }),
      ],
    };
  }
}
