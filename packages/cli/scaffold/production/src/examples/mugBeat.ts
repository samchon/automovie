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

import { adult } from "./adult";

const location: IAutoMovieCompilerLocation = {
  file: "src/examples/mugBeat.ts",
  line: 40,
  column: 1,
};

/** The mug's place on the bench, where it also returns. */
const PLACE: IAutoMovieVector3 = { x: -0.18, y: 0.92, z: 0.54 };

/** The mug's heading: the handle to the drinker's right, the lip toward them. */
const HEADING: number = 180;

/**
 * A tired person comes to a bench, drinks and sets the mug down with a smile.
 *
 * No action states where the hand goes or how long it reaches: the mug's named
 * sites and the compiler decide that.
 */
export function mugBeat(): IAutoMovieMotionPerformance {
  const stage = new AutoMoviePerformanceBuilder({ id: "mugBeat", location });
  stage.prop(
    "bench",
    AutoMovieArchetypeTable.create(
      { location, kind: "workbench", height: PLACE.y, mass: 52 },
      1,
    ),
    { at: { x: 0, y: 0, z: 0.72 }, fixed: true },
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
  stage.actor("ana", adult("ana"), {
    at: { x: 0, y: 0, z: -1.6 },
    seed: "mugBeat",
    layers: [AutoMovieMotionHumanSecondary.breath()],
    actions: AutoMovieMotionHumanChain.subject("ana", location)
      .play(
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
          lift: 0.08,
          gripClosed: 0.12,
          use: { tip: "lip", at: "mouth", line: "square" },
        }),
      )
      .play(
        AutoMovieMotionHumanFace.handToFace({
          approach: 1.15,
          hold: 1.71,
          recover: 1.77,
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
            prop: mug,
            hand: "right",
            to: PLACE,
            yaw: HEADING,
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
