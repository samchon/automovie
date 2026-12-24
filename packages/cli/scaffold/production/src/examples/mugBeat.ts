import {
  AutoMovieArchetypeDrinkware,
  AutoMovieArchetypeTable,
} from "@automovie/archetypes";
import { AutoMoviePerformanceBuilder } from "@automovie/compiler";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionPerformance,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanFace,
  AutoMovieMotionHumanFaceAct,
  AutoMovieMotionHumanGait,
  AutoMovieMotionHumanHandling,
  AutoMovieMotionHumanSecondary,
} from "@automovie/motions";

import { adult, WOMAN } from "./adult";

/**
 * @todo The compiler has no build step that writes the position of a
 *   declaration. Once it has one, no example states a position.
 */
const location: IAutoMovieCompilerLocation = {
  file: "src/examples/mugBeat.ts",
  line: 68,
  column: 1,
};

/** Metres from the drinker to the front edge of the bench, and its depth. */
const EDGE: number = 0.16;
const DEPTH: number = 0.635;

/**
 * The mug's place, where it also returns: just behind the edge and beside the
 * body, so an adult of any size brings it to the mouth without a step.
 */
const PLACE: IAutoMovieVector3 = { x: -0.24, y: 0.92, z: EDGE + 0.06 };

/** The mug's heading: the handle to the drinker's right, the lip toward them. */
const HEADING: number = 180;

/**
 * How long an adult reaches for a cup, brings it to the mouth, drinks, takes it
 * down and draws the hand back, in seconds: the means of twenty healthy people
 * in Alt Murphy et al. 2006, table 2 (doi:10.1186/1743-0003-3-18).
 *
 * @todo The compiler times a reach by its distance and its target, but not
 *   after a walk, and `handToFace` cannot ask for it. Once both can, only
 *   `drink` stays, because the scene decides it.
 */
const SECONDS = {
  reach: 1.21,
  raise: 1.15,
  drink: 1.71,
  lower: 1.77,
  leave: 1,
} as const;

/**
 * A tired person comes to a bench, drinks and sets the mug down with a smile.
 *
 * No action states where the hand goes: the mug's named sites and the compiler
 * decide that.
 */
export function mugBeat(): IAutoMovieMotionPerformance {
  const stage = new AutoMoviePerformanceBuilder({ id: "mugBeat", location });
  stage.prop(
    "bench",
    AutoMovieArchetypeTable.create(
      {
        location,
        kind: "workbench",
        height: PLACE.y,
        depth: DEPTH,
        mass: 52,
      },
      1,
    ),
    { at: { x: 0, y: 0, z: EDGE + DEPTH / 2 }, fixed: true },
  );
  const mug = stage.prop(
    "mug",
    AutoMovieArchetypeDrinkware.create(
      {
        location,
        kind: "mug",
        wall: 0.004,
        handleLoop: 0.052,
        handleOpening: 0.03,
        handleDiameter: 0.012,
        mass: 0.31,
      },
      1,
    ),
    { at: PLACE, yaw: HEADING },
  );
  stage.actor("ana", adult("ana", WOMAN), {
    at: { x: 0, y: 0, z: -1.6 },
    seed: "mugBeat",
    layers: [AutoMovieMotionHumanSecondary.breath()],
    actions: AutoMovieMotionHumanChain.subject("ana", location)
      .play(
        // Short steps and half the usual arm swing show how tired she is.
        AutoMovieMotionHumanGait.trudge({
          to: { x: 0, y: 0, z: 0 },
          stride: 0.8,
          armSwing: 0.5,
        }),
      )
      .play(
        AutoMovieMotionHumanHandling.pickUp({
          prop: mug,
          handle: "handle",
          hand: "right",
          // Clear of the bench before the mug moves sideways.
          lift: 0.08,
          reach: SECONDS.reach,
          // The fingers take the weight before the mug leaves the bench.
          gripClosed: 0.12,
          lifted: SECONDS.raise,
          use: { tip: "lip", at: "mouth", line: "square" },
        }),
      )
      .play(
        AutoMovieMotionHumanFace.handToFace({
          approach: SECONDS.raise,
          hold: SECONDS.drink,
          recover: SECONDS.lower,
          hand: "right",
          region: "mouth",
          contact: "drink",
          arrival: "atMouth",
          strokeSeconds: 0,
          prop: mug,
          site: "lip",
        }),
      )
      .play(
        AutoMovieMotionHumanChain.modify(
          AutoMovieMotionHumanHandling.putDown({
            type: "world",
            prop: mug,
            hand: "right",
            to: PLACE,
            yaw: HEADING,
            carry: SECONDS.lower,
            release: SECONDS.leave,
            // Straight onto the bench, then straight away from the handle.
            setback: 0.05,
            retreat: 0.05,
            releaseSeconds: 0.2,
          }),
          {
            face: {
              face: {
                type: "envelope",
                target: AutoMovieMotionHumanFaceAct.MICRO_MASKS.politeSmile,
                onset: "start",
                hold: "placed",
                offset: "release",
                end: "end",
              },
            },
          },
        ),
      ).actions,
  });
  return stage.build();
}
