import type { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieHumanInput,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanThrowing } from "../../templates/activity/sport/AutoMovieMotionHumanThrowing";
import { THROW_CASE_BALL } from "./THROW_CASE_BALL";
import { requireValue } from "./requireValue";
import { readMotionFeatureInstant } from "./feature/readMotionFeatureInstant";

/** Aim at chest height, 67 percent of the receiver's arm length before their mark. */
export function throwDelivery(
  compiler: AutoMovieCompiler,
  body: IAutoMovieHumanInput,
  distance: number,
  swing: throwDelivery.ISwing,
) {
  const measure = (name: "upperArm" | "forearm" | "chestHeight") =>
    requireValue(compiler.model.product(body, { type: "bodyMeasure", name }));
  const arm = measure("upperArm") + measure("forearm");
  const target = { x: 0, y: measure("chestHeight"), z: distance - 0.67 * arm };
  const delivery = AutoMovieMotionHumanChain.subject("a").play({
    id: "delivery",
    location: { file: "packages/motions/src/executable/cases/throwDelivery.ts", line: 28, column: 5 },
    ...AutoMovieMotionHumanThrowing.throwBall({
      ...swing, side: "right", ball: THROW_CASE_BALL.id,
      target: { type: "world", transform: { position: target, rotation: AutoMovieGeometryQuaternion.identity() } },
    }),
  });
  return { target, delivery };
}

export namespace throwDelivery {
  export type ISwing = Omit<AutoMovieMotionHumanThrowing.IStyledThrow, "ball" | "side" | "target">;

  /** The observed launch and the named release must describe the same delivery. */
  export function release(reader: IAutoMoviePerformanceReader): IAutoMoviePerformanceReader.IInteraction {
    const time = readMotionFeatureInstant(reader, {
      type: "event", subject: "a", action: "delivery", event: "release",
    });
    if (typeof time === "string") throw new Error(time);
    const events = reader.interactions.filter((row) => row.kind === "release" &&
      row.actor === "a" && row.object === THROW_CASE_BALL.id && row.filmSecond === time);
    if (events.length !== 1) throw new Error("Expected one ball launch at the delivery's release.");
    return events[0]!;
  }
}
