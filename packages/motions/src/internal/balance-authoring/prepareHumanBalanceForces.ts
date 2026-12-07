import {
  AutoMovieEngineGravity,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanFrameReader } from "../reference-frames/IHumanFrameReader";
import { prepareHumanFrame } from "../reference-frames/prepareHumanFrame";
import type { IHumanBalanceAppliedForce } from "./IHumanBalanceAppliedForce";
import { prepareHeldHumanBalanceRead } from "./prepareHeldHumanBalanceRead";

/**
 * The forces a leaned-into force applies to the body at a second.
 */
export function prepareHumanBalanceForces(
  context: IAutoMovieMotionHumanActionContext,
  force: IAutoMovieMotionHumanBalance.IForce,
  before: (t: number) => IAutoMovieMotionHumanPosture,
): (t: number) => IHumanBalanceAppliedForce[] {
  function prepareFrame(
    target: IAutoMovieMotionFrameTarget,
  ): (t: number) => IAutoMovieVector3 {
    return prepareHeldHumanBalanceRead((): ((t: number) => IAutoMovieVector3) => {
      const frame: IHumanFrameReader = prepareHumanFrame(
        context,
        target,
      )(before);
      return (t: number): IAutoMovieVector3 => frame.at(t).position;
    });
  }
  if (force.type === "force") {
    const at: (t: number) => IAutoMovieVector3 = prepareFrame(force.at);
    return (t: number): IHumanBalanceAppliedForce[] => [
      { force: force.newtons, at: at(t) },
    ];
  }
  if (force.type === "weight") {
    const each: number =
      (force.share *
        context.body.massModel.mass *
        AutoMovieEngineGravity.STANDARD) /
      Math.max(1, force.at.length);
    const frames: ((t: number) => IAutoMovieVector3)[] =
      force.at.map(prepareFrame);
    return (t: number): IHumanBalanceAppliedForce[] =>
      frames.map(
        (at: (t: number) => IAutoMovieVector3): IHumanBalanceAppliedForce => ({
          force: { x: 0, y: -each, z: 0 },
          at: at(t),
        }),
      );
  }
  const held: (t: number) => IAutoMovieVector3 = prepareFrame(force.through);
  const root: (t: number) => IAutoMovieVector3 = prepareFrame({
    type: "root",
    entity: force.subject,
  });
  const load: (t: number) => number = prepareHeldHumanBalanceRead((): ((t: number) => number) => {
    const weight: number =
      context.performer(force.subject).body.massModel.mass *
      AutoMovieEngineGravity.STANDARD;
    return (): number => weight;
  });
  return (t: number): IHumanBalanceAppliedForce[] => {
    const through: IAutoMovieVector3 = held(t);
    const partner: IAutoMovieVector3 = root(t);
    const weight: number = load(t);
    const line: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      through,
      partner,
    );
    const drop: number = Math.max(Math.abs(line.y), 1e-3);
    return [
      {
        force: AutoMovieEngineVector3.scale(line, weight / drop),
        at: through,
      },
    ];
  };
}
