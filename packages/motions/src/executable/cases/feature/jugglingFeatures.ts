import { AutoMovieArchetypeBall } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieModelDeclaration, IAutoMovieMotionPerformance } from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanJuggling } from "../../../templates/activity/exercise/AutoMovieMotionHumanJuggling";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * Juggling two balls in the siteswap `31` (two props: 3 + 1 over 2): each hand takes its ball,
 * the first throw is at `juggling`, and the act is performed for the seconds
 * it was given, each hand holding its ball when the first throw starts.
 */
export function jugglingFeatures(models?: { left: IAutoMovieModelDeclaration; right: IAutoMovieModelDeclaration }): readonly IMotionFeatureCase[] {
  const handle = models === undefined ? "grip" : "body";
  return [
    {
      name: "juggling-two-balls-31",
      location: { file: "packages/motions/src/executable/cases/feature/jugglingFeatures.ts", line: 21, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get props() {
        const { left, right } = models ?? {
          left: defaultBall("ballLeft"),
          right: defaultBall("ballRight"),
        };
        return [ball("ballRight", -0.2, right), ball("ballLeft", 0.2, left)];
      },
      composition: AutoMovieMotionHumanChain.subject("a")
        .play({
          id: "stand",
          location: { file: "packages/motions/src/executable/cases/feature/jugglingFeatures.ts", line: 30, column: 11 },
          ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
        })
        .play({
          id: "takeRight",
          location: { file: "packages/motions/src/executable/cases/feature/jugglingFeatures.ts", line: 35, column: 11 },
          ...AutoMovieMotionHumanHandling.pickUp({ prop: "ballRight", handle, hand: "right", lift: 0, reach: 0.4 }),
        })
        .play({
          id: "takeLeft",
          location: { file: "packages/motions/src/executable/cases/feature/jugglingFeatures.ts", line: 40, column: 11 },
          ...AutoMovieMotionHumanHandling.pickUp({ prop: "ballLeft", handle, hand: "left", lift: 0, reach: 0.4 }),
        })
        .play({
          id: "juggle",
          location: { file: "packages/motions/src/executable/cases/feature/jugglingFeatures.ts", line: 45, column: 11 },
          ...AutoMovieMotionHumanJuggling.juggle({
            pattern: "31",
            height: 0.5,
            dwell: 0.75,
            throws: 6,
            props: ["ballRight", "ballLeft"],
            lead: "right",
            prepare: 0.5,
            perform: PERFORM,
          }),
        }),
      promises: [
        { type: "order", instants: [at("juggling"), at("relax")] },
        {
          type: "last",
          from: at("juggling"),
          to: at("relax"),
          minimum: PERFORM - AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
        },
        grip("rightHand", "ballRight"),
        grip("leftHand", "ballLeft"),
      ],
    },
  ];
}

function defaultBall(id: string): IAutoMovieModelDeclaration {
  return AutoMovieArchetypeBall.create(
    {
      location: { file: "packages/motions/src/executable/cases/feature/jugglingFeatures.ts", line: 79, column: 5 },
      kind: "tennis",
      grip: "power",
      id,
    },
    1,
  );
}

/** Each hand holds its ball when the first throw starts. */
function grip(
  part: "leftHand" | "rightHand",
  prop: string,
): IMotionFeaturePromise {
  return {
    type: "contact",
    part,
    kind: "grip",
    with: prop,
    open: true,
    during: { type: "at", instants: [at("juggling")] },
  };
}

/** An event of the juggling act. */
function at(event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event, action: "juggle" };
}

/** A ball lying at the hand's reach, `x` metres to its side. */
function ball(subject: string, x: number, model: IAutoMovieModelDeclaration): IAutoMovieMotionPerformance.IProp {
  return AutoMovieMotionHumanObject.prop({
    id: subject,
    location: { file: "packages/motions/src/executable/cases/feature/jugglingFeatures.ts", line: 95, column: 5 },
    subject: model,
    frame: { position: { x, y: 0.9, z: 0.1 }, rotation: AutoMovieGeometryQuaternion.identity() },
    fixed: false,
  });
}

/** Seconds from the first throw through the final catch. */
const PERFORM: number = 3;
