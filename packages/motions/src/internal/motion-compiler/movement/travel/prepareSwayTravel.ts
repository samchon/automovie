import {
  AutoMovieCoreMath,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
  AutoMovieCoreWind,
} from "@automovie/core";
import type {
  IAutoMovieJoint,
  IAutoMovieMotionBranch,
  IAutoMovieMotionTravelSway,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMovementRoot } from "../IMovementRoot";
import type { MovementResult } from "../MovementResult";
import { locateMovementFindings } from "../locateMovementFindings";
import { refuseMovement } from "../refuseMovement";
import type { IMovementMove } from "./IMovementMove";
import type { IMovementTravel } from "./IMovementTravel";
import { prepareMovementReach } from "./prepareMovementReach";
import type { IMovementRig } from "./prepareMovementRig";

const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };

/**
 * The farthest the branches below one may turn it, degrees.
 *
 * A branch keeps the load of its rest direction while what carries it turns. At
 * this angle the wind across one that stood square to it has lost
 * `1 - cos(0.4) = 8 %`. It is the 0.4 radians at which `GetSmllRotAngs` of
 * OpenFAST `2895884d2b` (`modules/nwtc-library/src/NWTC_Num.f90`, Apache-2.0)
 * refuses to call a turn small.
 */
const SMALL_TURN: number = 0.4 / AutoMovieCoreQuaternion.DEG2RAD;

/**
 * Bend branches in the shot's wind.
 *
 * `AutoMovieCoreWind.sway` loads each branch as a tapered cantilever and reads
 * its tip's turn. One gust field serves every branch. A hinge takes the part of
 * that turn in its own plane: along the branch `cos(turn)` and along the bend it
 * permits `sin(turn)` scaled by how far its axis lies along the bend's.
 *
 * A hinge may hang on another branch's. Its angle is relative to the branch that
 * carries it, so kinematics adds the twig's quick movement to the limb's slow
 * one. Every load is read at rest, so each angle depends on the second alone, and
 * a branch that others can turn past {@link SMALL_TURN} is refused.
 *
 * @param travel The branches and the wind.
 * @param path Where the movement declares them.
 * @param rig The moved entity's joints.
 * @param root The root's motion; a branch's rest is read where it stands first.
 * @param start The film second the root is read at.
 * @returns One move for each hinge, one part for each placed branch and the
 *   authored wind, or the finding of a branch, of the wind or of a hinge that
 *   cannot bend with it.
 */
export function prepareSwayTravel(
  travel: IAutoMovieMotionTravelSway,
  path: string,
  rig: IMovementRig,
  root: IMovementRoot,
  start: number,
): MovementResult<IMovementTravel> {
  const { branches, wind }: IAutoMovieMotionTravelSway = travel;
  const field: ReturnType<typeof AutoMovieCoreWind.prepare> =
    locateMovementFindings(
      AutoMovieCoreWind.prepare(wind),
      `${path}.wind`,
      rig.location,
    );
  if (!field.success) return field;
  const air: AutoMovieCoreWind.IField = field.value;

  const moves: IMovementMove[] = [];
  const parts: ((t: number) => IAutoMovieRigidTransform)[] = [];
  const links: Set<string> = new Set();
  // The farthest each hinge turns at any second, degrees.
  const turns: Map<string, number> = new Map();
  for (const [i, branch] of branches.entries()) {
    const at: string = `${path}.branches[${i}]`;
    if ("link" in branch) {
      const { link }: IAutoMovieMotionTravelSway.IHinge = branch;
      const joint: IAutoMovieJoint | undefined = rig.bones.get(link)?.joint;
      const free: boolean =
        joint !== undefined &&
        rig.bones.get(link)!.parent !== null &&
        (joint.type === "continuous" ||
          (joint.type === "revolute" &&
            joint.limit.min <= -90 &&
            joint.limit.max >= 90)) &&
        joint.coupling === undefined &&
        joint.interlock === undefined;
      if (!free || links.has(link))
        return refuseMovement(
          {
            kind: "topology",
            path: `${at}.link`,
            value: link,
            expected:
              "one free hinge for each branch that turns from -90 to 90 degrees",
            reason: links.has(link)
              ? `Two branches turn on ${link}.`
              : `${link} cannot bend as a branch.`,
            fix: "Give every branch its own uncoupled hinge on the plant.",
            location: rig.location,
          },
          null,
        );
      links.add(link);
    }
  }
  const driven: string | undefined = links.size === 0
    ? undefined
    : [...rig.bones].find(
        ([link, { joint }]): boolean => joint.type !== "fixed" && !links.has(link),
      )?.[0];
  if (driven !== undefined)
    return refuseMovement(
      {
        kind: "topology",
        path: `${path}.branches`,
        value: driven,
        expected: "a plant whose other joints are fixed",
        reason: `${driven} could move the branches while they are read at rest.`,
        fix: "Fix every joint outside the branches.",
        location: rig.location,
      },
      null,
    );

  const placement: IAutoMovieRigidTransform = root.at(start);
  for (const [i, declared] of branches.entries()) {
    const at: string = `${path}.branches[${i}]`;
    if ("link" in declared) {
      const { translation, rotation } = rig.rest(declared.link);
      const rest: IAutoMovieRigidTransform = AutoMovieCoreRigidTransform.prepareCompose(
        placement,
      )({ position: translation, rotation });
      const direction: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
        rest.rotation,
        X,
      );
      const { axis }: Extract<IAutoMovieJoint, { type: "revolute" }> = rig.bones.get(
        declared.link,
      )!.joint as never;
      const turning: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
        rest.rotation,
        AutoMovieCoreVector3.normalize(axis),
      );
      const bend: IAutoMovieVector3 = AutoMovieCoreVector3.cross(direction, wind.mean);
      const across: number = AutoMovieCoreVector3.length(bend);
      const projection: number =
        across === 0 ? 0 : AutoMovieCoreVector3.dot(turning, bend) / across;
      // A component of rounding size carries no bending moment through the hinge.
      if (across !== 0 && Math.abs(projection) <= 32 * Number.EPSILON)
        return refuseMovement(
          {
            kind: "physics",
            path: `${at}.link`,
            value: projection,
            expected: "a hinge whose axis the mean wind can turn the branch about",
            reason: `The wind cannot turn ${declared.link} about its axis.`,
            fix: "Turn the hinge's axis across the branch and the wind.",
            location: { ...rig.location, point: rest.position },
          },
          null,
        );
      const sway = load(declared.branch, rest.position, direction, at);
      if (!sway.success) return sway;
      const { value }: typeof sway = sway;
      const hinged = (degrees: number): number => {
        const turn: number = degrees * AutoMovieCoreQuaternion.DEG2RAD;
        return (
          Math.atan2(projection * Math.sin(turn), Math.cos(turn)) /
          AutoMovieCoreQuaternion.DEG2RAD
        );
      };
      const bent = (t: number): number => hinged(value(t).angle(1));
      turns.set(declared.link, Math.abs(hinged(value.peak)));
      moves.push({
        link: declared.link,
        path: at,
        start: -Infinity,
        end: Infinity,
        settled: Infinity,
        at: bent,
        reach: prepareMovementReach.within(bent, { min: -90, max: 90 }),
      });
      continue;
    }
    const { base, direction }: IAutoMovieMotionTravelSway.IPlaced = declared;
    const sway = load(declared.branch, base, direction, at);
    if (!sway.success) return sway;
    const { value }: typeof sway = sway;
    const standing: IAutoMovieQuaternion =
      AutoMovieCoreMath.prepareRotationBetween(X)(direction);
    parts.push((t: number): IAutoMovieRigidTransform => {
      const { axis, angle }: AutoMovieCoreWind.IBend = value(t);
      return {
        position: { ...base },
        rotation: AutoMovieCoreQuaternion.multiply(
          AutoMovieCoreQuaternion.prepareAxisAngle(axis)(angle(1)),
          standing,
        ),
      };
    });
  }
  for (const { link, path: at } of moves) {
    let turned: number = 0;
    let below: string | null = rig.bones.get(link)!.parent;
    for (; below !== null; below = rig.bones.get(below)!.parent)
      turned += turns.get(below) ?? 0;
    if (turned > SMALL_TURN)
      return refuseMovement(
        {
          kind: "range",
          path: `${at}.link`,
          value: turned,
          feasible: {
            kind: "range",
            minimum: 0,
            maximum: SMALL_TURN,
            unit: "deg",
          },
          expected: "a branch that stays near its rest direction as others carry it",
          reason: `The strongest gust turns what carries ${link} too far to read its load at rest.`,
          fix: "Stiffen the branches below it, lighten the wind or let them carry no hinge.",
          location: rig.location,
        },
        null,
      );
  }
  return {
    success: true,
    value: { moves, ...(parts.length === 0 ? {} : { parts }), wind },
  };

  function load(
    branch: IAutoMovieMotionBranch,
    base: IAutoMovieVector3,
    direction: IAutoMovieVector3,
    at: string,
  ): ReturnType<typeof AutoMovieCoreWind.sway> {
    return locateMovementFindings(
      AutoMovieCoreWind.sway({ ...branch, base, direction }, air),
      `${at}.branch`,
      { ...rig.location, point: base },
    );
  }
}
