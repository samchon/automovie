import type {
  AutoMovieHumanLimb,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { nclose } from "../../../../../test/src/features/internal/nclose";
import type {
  ITrajectoryLimbSwivelKnotsSwivelKnot,
} from "../../internal/limb-swivel/ITrajectoryLimbSwivelKnotsSwivelKnot";
import type {
  TrajectoryLimbSwivelKnotsRates,
} from "../../internal/limb-swivel/TrajectoryLimbSwivelKnotsRates";
import {
  prepareTrajectoryLimbSwivelKnotsBetween,
} from "../../internal/limb-swivel/prepareTrajectoryLimbSwivelKnotsBetween";
import {
  prepareTrajectoryLimbSwivelKnotsRates as trajectoryLimbSwivelKnotsRates,
} from "../../internal/limb-swivel/prepareTrajectoryLimbSwivelKnotsRates";

test(
  "unwraps the short swivel turn and keeps direction across feasible branches",
  () => {
    const ROUNDING: number = 1e-9;

    function knot(
      seconds: number,
      seed?: IAutoMovieSwivelSeed,
      held?: readonly AutoMovieHumanLimb[],
    ): ITrajectoryLimbSwivelKnotsSwivelKnot {
      return {
        time: seconds,
        seeds: seed === undefined ? {} : { leftArm: seed },
        ...(held === undefined ? {} : { held }),
      };
    }

    const knots: ITrajectoryLimbSwivelKnotsSwivelKnot[] = [
      knot(0, { swivel: 170, branch: 0, twist: 10 }),
      knot(1, { swivel: -170, branch: 0, twist: 20 }),
      knot(2, { swivel: -150, branch: 0, twist: 40 }),
    ];
    const rates: TrajectoryLimbSwivelKnotsRates[] = trajectoryLimbSwivelKnotsRates(
      knots,
      ["leftArm"],
    );
    assert.ok(
      rates
        .map(
          (r: TrajectoryLimbSwivelKnotsRates): number =>
            r.leftArm!.values[0]!,
        )
        .join() === "170,190,210" &&
      rates[0]!
        .leftArm!
        .velocities.every((v: number): boolean => v === 0) &&
      rates[2]!
        .leftArm!
        .velocities.every((v: number): boolean => v === 0) &&
      rates[1]!.leftArm!.velocities[0]! > 0,
      "unwrapped the short way, at rest at the run's ends",
    );

    const untwisted: TrajectoryLimbSwivelKnotsRates[] = trajectoryLimbSwivelKnotsRates(
      [knots[0]!, knot(1, { swivel: -170, branch: 0 }), knots[2]!],
      ["leftArm"],
    );
    assert.ok(
      rates[1]!.leftArm!.values.length === 2 &&
      untwisted[1]!.leftArm!.values.length === 1,
      "a twist only where every knot gives one",
    );

    const split: ITrajectoryLimbSwivelKnotsSwivelKnot[] = [
      knots[0]!,
      knots[1]!,
      knot(2, { swivel: -150, branch: 1 }),
    ];
    const parted: TrajectoryLimbSwivelKnotsRates[] = trajectoryLimbSwivelKnotsRates(
      split,
      ["leftArm"],
    );
    assert.ok(
      parted[1]!
        .leftArm!
        .velocities.every((v: number): boolean => v === 0) &&
      parted[2]!.leftArm!.values[0] === -150,
      "a branch change ends the run",
    );

    const two: ITrajectoryLimbSwivelKnotsSwivelKnot[] = [
      knot(0, { swivel: 20, branch: 0 }),
      knot(2, { swivel: 60, branch: 0 }),
    ];
    const pair: TrajectoryLimbSwivelKnotsRates[] = trajectoryLimbSwivelKnotsRates(
      two,
      ["leftArm"],
    );
    assert.ok(
      nclose(
        prepareTrajectoryLimbSwivelKnotsBetween(two[0]!, two[1]!, pair[0]!, pair[1]!)(1)
          .leftArm!.swivel,
        40,
        ROUNDING,
      ),
      "the middle of a rest-to-rest piece is the average",
    );

    const across: ITrajectoryLimbSwivelKnotsSwivelKnot["seeds"] =
      prepareTrajectoryLimbSwivelKnotsBetween(split[1]!,
        split[2]!,
        parted[1]!,
        parted[2]!)(1.5);
    const begins: ITrajectoryLimbSwivelKnotsSwivelKnot["seeds"] =
      prepareTrajectoryLimbSwivelKnotsBetween(knot(0, undefined, []),
        knot(1, { swivel: 33, branch: 0 }),
        {},
        {})(0.5);
    const terminal: ITrajectoryLimbSwivelKnotsSwivelKnot["seeds"] =
      prepareTrajectoryLimbSwivelKnotsBetween(split[1]!,
        split[2]!,
        parted[1]!,
        parted[2]!)(2);
    const released: ITrajectoryLimbSwivelKnotsSwivelKnot["seeds"] =
      prepareTrajectoryLimbSwivelKnotsBetween(split[1]!,
        knot(2, undefined, []),
        parted[1]!,
        {})(2);
    assert.ok(
      across.leftArm === split[1]!.seeds.leftArm &&
      terminal.leftArm?.branch === 1 &&
      terminal.leftArm?.swivel === -150 &&
      released.leftArm === undefined &&
      begins.leftArm!.swivel === 33,
      "retain the earlier branch until the fitted endpoint takes over",
    );

    // turn is 180 degrees. Moving the two intervals up one turn makes
    // them [150, 200] and [175, 210], which both contain that midpoint.
    function mid(
      earlier: NonNullable<IAutoMovieSwivelSeed["feasible"]>,
      later: NonNullable<IAutoMovieSwivelSeed["feasible"]>,
    ): IAutoMovieSwivelSeed | undefined {
      const a: ITrajectoryLimbSwivelKnotsSwivelKnot = knot(0, {
        swivel: 170,
        branch: 0,
        feasible: earlier,
      });
      const b: ITrajectoryLimbSwivelKnotsSwivelKnot = knot(2, {
        swivel: -170,
        branch: 0,
        feasible: later,
      });
      const [p, q] = trajectoryLimbSwivelKnotsRates([a, b], ["leftArm"]);
      return prepareTrajectoryLimbSwivelKnotsBetween(a, b, p!, q!)(1).leftArm;
    }
    const shared: IAutoMovieSwivelSeed | undefined = mid(
      { from: -210, to: -160 },
      { from: -185, to: -150 },
    );
    const outsideEarlier: IAutoMovieSwivelSeed | undefined = mid(
      { from: 150, to: 175 },
      { from: -185, to: -150 },
    );
    const outsideLater: IAutoMovieSwivelSeed | undefined = mid(
      { from: 150, to: 200 },
      { from: -175, to: -150 },
    );
    assert.ok(
      shared !== undefined &&
      nclose(shared.swivel, 180, ROUNDING) &&
      shared.feasible?.from === 150 &&
      shared.feasible.to === 200 &&
      outsideEarlier !== undefined &&
      outsideEarlier.feasible === undefined &&
      outsideLater !== undefined &&
      outsideLater.feasible === undefined,
      "retain the earlier feasible arc only while the midpoint is in both",
    );
  },
);
