import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBend,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { motionHumanBendChain } from "./motionHumanBendChain";
import { AutoMovieMotionHumanBendSearch } from "./AutoMovieMotionHumanBendSearch";
import { motionHumanBendSide } from "./motionHumanBendSide";

/*
 * Prepare one actual unchanged body/trunk/side for all of its requested sweeps.
 */
export function motionHumanBendPreparation(
  fixed: Pick<IAutoMovieMotionHumanBend.ISolve, OfFixed>,
  source?: motionHumanBendChain.IPrepared,
): motionHumanBendPreparation.IPrepared {
  const search: ReturnType<typeof AutoMovieMotionHumanBendSearch.prepare> =
    AutoMovieMotionHumanBendSearch.prepare(fixed, source);
  return {
    solve: (
      goal: motionHumanBendPreparation.IGoal,
    ): IAutoMovieVector3 => {
      const found: OfFound = search(
        goal,
        (): ((
          candidate: AutoMovieMotionHumanBendSearch.ICandidate,
        ) => AutoMovieMotionHumanBendSearch.IScore) =>
          AutoMovieMotionHumanBendSearch.strained,
      );
      if (typeof found !== "string" && found.overshoot === 0)
        return found.elbow;
      if (goal.fallback !== undefined)
        return AutoMovieMotionHumanBend.arm(
          fixed.body,
          fixed.posture,
          fixed.side,
          goal.fallback,
        );
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "target",
        value: fixed.side,
        reason: `AutoMovieMotionHumanBend.solve found no elbow place for the ${fixed.side} hand: ${typeof found === "string" ? found : "every place leaves a joint out of range or the forearm inside the body"}`,
        fix: "move the target to where the arm can bend to it: nearer the shoulder's side and off the body",
      });
    },
    strain: (
      goal: motionHumanBendPreparation.IGoal,
      bend: IAutoMovieVector3,
    ): number => {
      const found: OfFound2 = search(
        goal,
        (
          chain: Parameters<
            Parameters<typeof AutoMovieMotionHumanBendSearch.search>[1]
          >[0],
        ): ((
          candidate: AutoMovieMotionHumanBendSearch.ICandidate,
        ) => AutoMovieMotionHumanBendSearch.IScore) =>
          motionHumanBendSide.prepare(
            chain.shoulder,
            goal.point,
            bend,
          ),
      );
      return typeof found === "string" || found.overshoot !== 0
        ? Infinity
        : found.strain;
    },
  };
}

/*
 * Actual solve/strain sweeps sharing fixed arm geometry and optional paired
 * trunk preparation.
 */
export namespace motionHumanBendPreparation {
  /*
   * Variable fields of the existing bend request, after body/trunk/side are
   * fixed.
   */
  export type IGoal = Pick<IAutoMovieMotionHumanBend.ISolve, Goal>;

  /*
   * Two original numerical queries on one fixed body/trunk/side geometry.
   */
  export interface IPrepared {
    /*
     * Run the original legality-first then least-strain sweep for this wrist.
     */
    solve: (goal: IGoal) => IAutoMovieVector3;

    /*
     * Run the original elbow-side-ranked sweep and report its legal strain.
     */
    strain: (goal: IGoal, bend: IAutoMovieVector3) => number;
  }

  /*
   * Select the original default elbow ranking for a current moving hand.
   *
   * The search is a pure function of the body and of the request's fields it
   * reads (the trunk's root, heading, pitch, roll and joints, the arm, the
   * wrist, the hand's rotation and the fallback), and a performance asks the
   * same request again and again (a hand target assembled once per consumer
   * of the same instant), so each body keeps the places it has found by
   * those fields, read exactly, and answers a repeat with a copy of the
   * place found before: the place `AutoMovieMotionHumanBend.solve` returns.
   * A refusal is not kept, so a repeat refuses afresh.
   */
  export function defaultBend(
    goal: IAutoMovieMotionHumanBend.ISolve,
  ): IAutoMovieVector3 {
    let found: Map<string, IAutoMovieVector3> | undefined = FOUND.get(
      goal.body,
    );
    if (found === undefined) FOUND.set(goal.body, (found = new Map()));
    const key: string = JSON.stringify([
      goal.side,
      goal.point,
      goal.rotation ?? null,
      goal.fallback ?? null,
      goal.posture.root,
      goal.posture.yaw,
      goal.posture.pitch ?? 0,
      goal.posture.roll ?? 0,
      goal.posture.joints ?? null,
    ]);
    const kept: IAutoMovieVector3 | undefined = found.get(key);
    if (kept !== undefined) return { ...kept };
    const place: IAutoMovieVector3 = AutoMovieMotionHumanBend.solve(goal);
    if (found.size >= FOUND_LIMIT) found.clear();
    found.set(key, { ...place });
    return place;
  }

  /*
   * The places `defaultBend` has found, by body.
   */
  const FOUND: WeakMap<
    IAutoMovieMotionHumanBend.ISolve["body"],
    Map<string, IAutoMovieVector3>
  > = new WeakMap();

  /*
   * The most places `defaultBend` keeps for one body; past it the kept places
   * are dropped and found again as asked.
   */
  const FOUND_LIMIT: number = 4096;
  /*
   * Prepare actual sides of one fixed trunk within one synchronous person
   * operation.
   */
  export function both(
    fixed: Pick<IAutoMovieMotionHumanBend.ISolve, BothFixed>,
    resolution?: Parameters<typeof motionHumanBendChain.prepare>[2],
  ): (side: AutoMovieHumanSide) => IPrepared {
    let source: motionHumanBendChain.IPrepared | undefined;
    const sides: Partial<Record<AutoMovieHumanSide, IPrepared>> = {};
    return (side: AutoMovieHumanSide): IPrepared => {
      let current: IPrepared | undefined = sides[side];
      if (current === undefined) {
        source ??= motionHumanBendChain.prepare(
          fixed.body,
          fixed.posture,
          resolution,
        );
        current = motionHumanBendPreparation(
          { ...fixed, side },
          source,
        );
        sides[side] = current;
      }
      return current;
    };
  }
}

/*
 * The alternatives of `BothFixed`'s site.
 */
type BothFixed = "body" | "posture";

/*
 * The alternatives of `OfFound2`'s site.
 */
type OfFound2 = AutoMovieMotionHumanBendSearch.ICandidate | string;

/*
 * The alternatives of `OfFound`'s site.
 */
type OfFound = AutoMovieMotionHumanBendSearch.ICandidate | string;

/*
 * The alternatives of `OfFixed`'s site.
 */
type OfFixed = "body" | "posture" | "side";

/*
 * The alternatives of `Goal`'s site.
 */
type Goal = "point" | "rotation" | "fallback";
