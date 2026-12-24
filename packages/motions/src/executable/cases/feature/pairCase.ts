import type { AutoMovieHumanoidRegion, IAutoMovieMotionHumanPlay } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * Two people of whom the first acts and the second stands or acts with them.
 * They stand apart by measures of the first body, so that every body has the
 * same room for the act.
 */
export function pairCase(
  name: string,
  apart: pairCase.IApart,
  act: IAutoMovieMotionHumanPlay,
  promises: readonly IMotionFeaturePromise[],
  partner: IAutoMovieMotionHumanPlay = AutoMovieMotionHumanEveryday.stand({ hold: 8 }),
): IMotionFeatureCase {
  return {
    name,
    location: here(),
    performers: [
      { subject: "a", body: "m-average" },
      {
        subject: "b", body: apart.body ?? "m-average", yaw: apart.turned === true ? 0 : 180,
        spaced: { z: { shares: apart.shares } },
      },
    ],
    composition: [
      AutoMovieMotionHumanChain.subject("a").play({ id: "act", location: here(), ...act }),
      AutoMovieMotionHumanChain.subject("b").play({ id: "act", location: here(), ...partner }),
    ],
    promises,
  };
}

export namespace pairCase {
  /** How the second person stands before the first. */
  export interface IApart {
    /** Shares of the first body's lengths between their marks. */
    shares: NonNullable<NonNullable<NonNullable<IMotionFeatureCase.IPerformer["spaced"]>["z"]>["shares"]>;

    /** The second person looks away from the first; at them when absent. */
    turned?: true;

    /** The second body; the average man when absent. */
    body?: string;
  }

  /** An instant of one of the two. */
  export function at(subject: "a" | "b", event: string): IMotionFeatureCase.IEvent {
    return { type: "event", subject, action: "act", event };
  }

  /** From one instant of the first person's act through another. */
  export function during(from: string, to: string): IMotionFeatureCase.IBetween {
    return { type: "between", from: at("a", from), to: at("a", to) };
  }

  /** A place on one of the two. */
  export function spot(subject: "a" | "b", region: AutoMovieHumanoidRegion): IMotionFeaturePoint {
    return { type: "region", subject, region };
  }
}
