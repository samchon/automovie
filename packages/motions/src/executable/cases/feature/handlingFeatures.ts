import { AutoMovieArchetypeBox } from "@automovie/archetypes";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieMotionPerformance, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

interface IHandlingStage {
  lift?: number;
  box?: Omit<AutoMovieArchetypeBox.IParams, "location" | "sideHandles"> & { seed?: number };
  pickUp?: Pick<AutoMovieMotionHumanHandling.IPickUp, "reach" | "gripClosed" | "liftOff" | "lifted">;
  putDown?: Pick<AutoMovieMotionHumanHandling.IPutDown, "carry" | "releaseSeconds" | "release" | "setback" | "retreat">;
}

/**
 * A held prop is set down at a mark and let go: the grip is closed until the
 * prop is placed, the fingers have opened by the release, and the hand holds
 * nothing after it.
 */
export function handlingFeatures(stage: IHandlingStage = {}): readonly IMotionFeatureCase[] {
  const lift: number = stage.lift ?? DEFAULT_LIFT;
  const pickUpTiming = stage.pickUp ?? DEFAULT_PICK_UP;
  const putDownTiming = stage.putDown ?? DEFAULT_PUT_DOWN;
  return (["right", "left"] as const).map(
    (hand): IMotionFeatureCase => ({
      name: `handling-put-down-${hand}`,
      location: { file: "packages/motions/src/executable/cases/feature/handlingFeatures.ts", line: 20, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      props: [carton(stage.box ?? DEFAULT_BOX)],
      composition: AutoMovieMotionHumanChain.subject("a")
        .play({
          id: "stand",
          location: { file: "packages/motions/src/executable/cases/feature/handlingFeatures.ts", line: 26, column: 11 },
          ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
        })
        .play({
          id: "pickUp",
          location: { file: "packages/motions/src/executable/cases/feature/handlingFeatures.ts", line: 31, column: 11 },
          ...AutoMovieMotionHumanHandling.pickUp({ prop: "load", handle: hand, hand, lift, ...pickUpTiming }),
        })
        // The chain's put-down step, which names the action `putDown`.
        .play({
          id: "putDown",
          location: { file: "packages/motions/src/executable/cases/feature/handlingFeatures.ts", line: 37, column: 11 },
          ...AutoMovieMotionHumanHandling.putDownPlaying({ prop: "load", hand, to: MARK, ...putDownTiming }),
        }),
      promises: [
        {
          type: "order",
          instants: [
            { type: "event", subject: "a", event: "gripClosed", action: "pickUp" },
            { type: "event", subject: "a", event: "placed", action: "putDown" },
            { type: "event", subject: "a", event: "release", action: "putDown" },
          ],
        },
        {
          type: "contact",
          part: hand === "right" ? "rightHand" : "leftHand",
          kind: "grip",
          with: "load",
          open: true,
          during: {
            type: "between",
            from: { type: "event", subject: "a", event: "gripClosed", action: "pickUp" },
            to: { type: "event", subject: "a", event: "placed", action: "putDown" },
          },
        },
        {
          type: "contact",
          part: hand === "right" ? "rightHand" : "leftHand",
          kind: "grip",
          with: "load",
          open: false,
          during: { type: "at", instants: [{ type: "film", bound: "end" }] },
        },
      ],
    }),
  );
}

/** An empty carton with two side handles, on a table before the person. */
function carton(spec: NonNullable<IHandlingStage["box"]>): IAutoMovieMotionPerformance.IProp {
  const { seed, ...box } = spec;
  return AutoMovieMotionHumanObject.prop({
    id: "load",
    location: { file: "packages/motions/src/executable/cases/feature/handlingFeatures.ts", line: 79, column: 5 },
    subject: AutoMovieArchetypeBox.create({
      ...box,
      location: { file: "packages/motions/src/executable/cases/feature/handlingFeatures.ts", line: 81, column: 9 },
      sideHandles: true,
    }, seed),
    frame: { position: { x: 0, y: 0.8, z: 0.45 }, rotation: AutoMovieGeometryQuaternion.identity() },
  });
}

/** A table-top point at hip height, within a step's reach beside the carton. */
const MARK: IAutoMovieVector3 = { x: 0.2, y: 0.8, z: 0.45 };

/** Synthetic authored pickup lift clearance, metres. */
const DEFAULT_LIFT: number = 0.08;

/** Synthetic authored cardboard carton dimensions and mass. */
const DEFAULT_BOX: NonNullable<IHandlingStage["box"]> = {
  width: 0.3,
  depth: 0.28,
  height: 0.2,
  mass: 0.6,
  seed: 1,
};

/** Synthetic authored pickup phase timings, seconds. */
const DEFAULT_PICK_UP: NonNullable<IHandlingStage["pickUp"]> = {
  reach: 0.4,
  gripClosed: 0.14,
  liftOff: 0.25,
  lifted: 0.3,
};

/** Synthetic authored put-down phase timings and clearance distances. */
const DEFAULT_PUT_DOWN: NonNullable<IHandlingStage["putDown"]> = {
  carry: 0.45,
  releaseSeconds: 0.18,
  release: 0.35,
  setback: 0.05,
  retreat: 0.05,
};
