import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanArmJacobian,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareResolveHumanArmChain } from "../../arm-placement/prepareResolveHumanArmChain";
import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";
import type { IEvaluation as IHumanArmTrajectoryModelEvaluation } from "../human-arm-trajectory-model/IEvaluation";
import type { ISite as IHumanArmTrajectoryModelSite } from "../human-arm-trajectory-model/ISite";
import { AXES as HUMAN_ARM_TRAJECTORY_PAIRS_AXES } from "../human-arm-trajectory-pairs/AXES";
import type { ILocated as IHumanArmTrajectoryPairsLocated } from "../human-arm-trajectory-pairs/ILocated";
import { prepareLocated as humanArmTrajectoryPairsPrepareLocated } from "../human-arm-trajectory-pairs/prepareLocated";
import { preparePad as humanArmTrajectoryPairsPreparePad } from "../human-arm-trajectory-pairs/preparePad";
import { tangents as humanArmTrajectoryPairsTangents } from "../human-arm-trajectory-pairs/tangents";
import type { IHumanArmTrajectorySiteErrorReading } from "./IHumanArmTrajectorySiteErrorReading";

/*
 * A hand's error on its site at a waypoint, the very function the trajectory's
 * evaluation reads (`HumanArmTrajectoryEvaluate`), and its convexification as
 * trajopt's sco convexifies an error function: the value and its
 * forward-difference Jacobian (`ConstraintFromErrFunc`, `CostFromErrFunc` and
 * `calcForwardNumJac`, github.com/joschu/trajopt src/sco/modeling_utils.cpp and
 * src/sco/num_diff.cpp at commit 8da5bb00b690647318a12fa4f5dd7e6c8a0f501c,
 * BSD-2-Clause, its step `DEFAULT_EPSILON` 1e-5 in the variables' own units),
 * so the convex row is by construction the linearisation of the evaluated
 * error.
 */

/**
 * The error and its Jacobian in the arms' free coordinates at the waypoint.
 * Parameter c: The context.
 * Parameter a: The arm.
 * Parameter index: The convex model's index of an arm's free coordinate there.
 * Returns: The preparation by the waypoint and its site, whose reader gives
 * the reading at the iterate's placements and each arm's coordinates at each
 * waypoint, the iterate.
 */
export function prepareReadHumanArmTrajectorySiteError(
  c: IHumanArmTrajectoryModelContext,
  a: number,
  index: (a: number, k: number, f: number) => number,
): (
  k: number,
  site: IHumanArmTrajectoryModelSite,
) => (
  placed: IHumanArmTrajectoryModelEvaluation["placed"],
  x: readonly (readonly (readonly number[])[])[],
) => IHumanArmTrajectorySiteErrorReading {
  const valueAt: ReturnType<typeof prepareValue> = prepareValue(c, a);
  return (
    k: number,
    site: IHumanArmTrajectoryModelSite,
  ): ((
    placed: IHumanArmTrajectoryModelEvaluation["placed"],
    x: readonly (readonly (readonly number[])[])[],
  ) => IHumanArmTrajectorySiteErrorReading) => {
    const value: ReturnType<typeof valueAt> = valueAt(k, site);
    const riding: number | undefined = site.on?.arm;
    const arms: number[] =
      riding !== undefined && riding !== a ? [a, riding] : [a];
    const variables: IVariables[] = arms.map(
      (arm: number): IVariables => ({
        arm,
        coordinates: c.free[arm]!,
        indices: c.free[arm]!.map((_: number, f: number): number =>
          index(arm, k, f),
        ),
        resolve: prepareResolveHumanArmChain(c.setups[arm]!)(c.frames[arm]![k]!),
      }),
    );
    return (
      placed: IHumanArmTrajectoryModelEvaluation["placed"],
      x: readonly (readonly (readonly number[])[])[],
    ): IHumanArmTrajectorySiteErrorReading => {
      const base: IValue = value(placed);
      const idx: number[] = [];
      const excessRow: number[] = [];
      const offsetRows: number[][] = base.offsets.map((): number[] => []);
      for (const { arm, coordinates, indices, resolve } of variables) {
        const move: ReturnType<typeof resolve.prepareDifference> =
          resolve.prepareDifference(x[arm]![k]!, placed[arm]![k]!);
        for (let f: number = 0; f < coordinates.length; ++f) {
          const moved: IValue = value(
            placed,
            arm,
            move(coordinates[f]!, EPSILON),
          );
          idx.push(indices[f]!);
          excessRow.push((moved.excess - base.excess) / EPSILON);
          for (let i: number = 0; i < moved.offsets.length; ++i)
            offsetRows[i]!.push((moved.offsets[i]! - base.offsets[i]!) / EPSILON);
        }
      }
      return {
        excess: base.excess,
        offsets: base.offsets,
        index: idx,
        excessRow,
        offsetRows,
      };
    };
  };
}

/**
 * The error at one point: the slide's excess and the offsets.
 */
interface IValue {
  /**
   * The slide past the disc, millimetres.
   */
  excess: number;

  /**
   * The offsets along the free axes, millimetres.
   */
  offsets: number[];
}

/**
 * Free coordinates and their convex columns for one moving chain.
 */
interface IVariables {
  arm: number;
  coordinates: readonly number[];
  indices: readonly number[];
  resolve: ReturnType<ReturnType<typeof prepareResolveHumanArmChain>>;
}

/**
 * The evaluation's own site reading, with one coordinate moved by a step of
 * `EPSILON` where a variable is given: the contact's offset from the located site, its slide along the surface past
 * the region's disc, and its offsets along the surface's tangents (on every
 * axis where the site has no surface).
 */
function prepareValue(
  c: IHumanArmTrajectoryModelContext,
  a: number,
): (
  k: number,
  site: IHumanArmTrajectoryModelSite,
) => (
  placed: IHumanArmTrajectoryModelEvaluation["placed"],
  arm?: number,
  moved?: IAutoMovieMotionHumanArmJacobian.IChain,
) => IValue {
  const locatedAt: ReturnType<typeof humanArmTrajectoryPairsPrepareLocated> =
    humanArmTrajectoryPairsPrepareLocated(c, a, "frame");
  return (
    k: number,
    site: IHumanArmTrajectoryModelSite,
  ): ((
    placed: IHumanArmTrajectoryModelEvaluation["placed"],
    arm?: number,
    moved?: IAutoMovieMotionHumanArmJacobian.IChain,
  ) => IValue) => {
    const located: ReturnType<typeof locatedAt> = locatedAt(k, site);
    const pad: ReturnType<typeof humanArmTrajectoryPairsPreparePad> =
      humanArmTrajectoryPairsPreparePad(site.contact);
    const disc: number = 1000 * site.disc;
    const fixedNormal: IAutoMovieVector3 | undefined =
      site.on === undefined ? c.normals[a]![k] : undefined;
    const fixedAxes: readonly IAutoMovieVector3[] | undefined =
      fixedNormal === undefined
        ? undefined
        : humanArmTrajectoryPairsTangents(fixedNormal);
    return (
      placed: IHumanArmTrajectoryModelEvaluation["placed"],
      arm?: number,
      moved?: IAutoMovieMotionHumanArmJacobian.IChain,
    ): IValue => {
      function read(b: number): IAutoMovieMotionHumanArmJacobian.IChain {
        return b === arm && moved !== undefined ? moved : placed[b]![k]!;
      }
      const at: IHumanArmTrajectoryPairsLocated = located(read);
      const contact: IAutoMovieVector3 = at.pad ?? pad(read(a));
      const off: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
        AutoMovieCoreVector3.subtract(contact, at.point),
        1000,
      );
      const normal: IAutoMovieVector3 | undefined = at.normal;
      const slide: IAutoMovieVector3 =
    normal === undefined
      ? off
      : AutoMovieCoreVector3.subtract(
          off,
          AutoMovieCoreVector3.scale(
            normal,
            AutoMovieCoreVector3.dot(off, normal),
          ),
        );
      const axes: readonly IAutoMovieVector3[] =
    normal === undefined
      ? HUMAN_ARM_TRAJECTORY_PAIRS_AXES
      : (fixedAxes ?? humanArmTrajectoryPairsTangents(normal));
      return {
        excess: AutoMovieCoreVector3.length(slide) - disc,
        offsets: axes.map((e: IAutoMovieVector3): number =>
          AutoMovieCoreVector3.dot(off, e),
        ),
      };
    };
  };
}

/**
 * Sco's finite-difference step (`DEFAULT_EPSILON`, modeling_utils.cpp line 13).
 */
const EPSILON: number = 1e-5;
