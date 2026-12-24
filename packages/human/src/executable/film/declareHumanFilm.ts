import { AutoMoviePerformanceBuilder } from "@automovie/compiler";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieHumanInput,
  IAutoMovieMotionPerformance,
  IAutoMovieMotionSpeechTrack,
  IAutoMovieSequence,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanFilmDeclaration } from "./IHumanFilmDeclaration";

const LOCATION: IAutoMovieCompilerLocation = {
  file: "packages/human/src/executable/film/declareHumanFilm.ts", line: 1, column: 1,
};

/**
 * Stage one standing person who speaks and smiles while the camera comes closer.
 *
 * The camera's way changes how large the garment is on the picture. The first
 * line is spoken in conversation from afar, the second one louder, close to the
 * camera and under the smile.
 *
 * @param human The person.
 * @param garment What the person wears, as a prop of the performance.
 */
export function declareHumanFilm(
  human: IAutoMovieHumanInput,
  garment: IAutoMovieMotionPerformance.IProp,
): IHumanFilmDeclaration {
  const stage: AutoMoviePerformanceBuilder = new AutoMoviePerformanceBuilder({ id: "greeting", location: LOCATION });
  stage.actor(human.id, human, {
    at: { x: 0, y: 0, z: 0 },
    seed: "greeting",
    layers: [{ type: "eyes", blinkRate: 24 }],
    face: { speechMouthAuthority: 1, emotionCarryThrough: 0.5, blendMode: "max" },
    actions: [greet(human.id)],
  });
  stage.speech(speak(human.id, "far", 2, 0));
  stage.speech(speak(human.id, "near", WAIT + MOVE + SMILE, 12));
  const staged: IAutoMovieMotionPerformance = stage.build();
  const performance: IAutoMovieMotionPerformance = { ...staged, props: [garment] };
  return { performance, sequence: shoot(performance.id) };
}

export namespace declareHumanFilm {
  /** Frames a second of the edit. */
  export const FPS: number = 24;

  /** The whole film, seconds. */
  export const SECONDS: number = 8;
}
const { FPS, SECONDS } = declareHumanFilm;

/** Stand the whole time and smile once the camera is there. */
function greet(performer: string): IAutoMovieMotionPerformance.IAction {
  return {
    id: "greet", location: LOCATION,
    program: {
      type: "program", id: "greet", location: LOCATION,
      parameters: [{ type: "human", name: "actor" }],
      commands: [{
        type: "compose", id: "action", location: LOCATION, input: "actor",
        law: {
          type: "human",
          timing: { type: "input" },
          base: { type: "entered", props: {} },
          parts: [{ type: "inputs", name: "face" }],
          policy: { decisive: "smile" },
        },
      }],
      outputs: ["action"],
    },
    bindings: [{
      type: "human", name: "actor", performer,
      binding: {
        timing: {
          phases: [
            { name: "stand", length: WAIT + MOVE, fixed: true, event: false },
            { name: "smile", length: SMILE, fixed: true },
            { name: "hold", length: SECONDS - WAIT - MOVE - SMILE - RELAX, fixed: true },
            { name: "relax", length: RELAX, fixed: true },
          ],
        },
        groups: {
          face: [{
            type: "expression",
            props: {
              face: {
                type: "envelope",
                target: { name: "smile", bases: [{ type: "preset", preset: "happy", weight: 0.7 }], channels: {} },
                onset: "smile", hold: "hold", offset: "relax", end: "end",
              },
            },
          }],
        },
      },
    }],
  };
}

/** "Shall we go?", one second long. */
function speak(performer: string, line: string, start: number, volume: number): IAutoMovieMotionSpeechTrack {
  return {
    performer, line, start, volume, fps: 30,
    ranges: [
      { startFrame: 0, endFrame: 4, viseme: "CH" },
      { startFrame: 4, endFrame: 9, viseme: "aa" },
      { startFrame: 9, endFrame: 12, viseme: "nn" },
      { startFrame: 12, endFrame: 15, viseme: "U" },
      { startFrame: 15, endFrame: 19, viseme: "I" },
      { startFrame: 19, endFrame: 22, viseme: "kk" },
      { startFrame: 22, endFrame: 30, viseme: "O" },
    ],
    words: [],
    phrases: [{ startFrame: 0, endFrame: 30, ending: "rising" }],
  };
}

/** One camera on a straight way to the person, level and with its lens unchanged. */
function shoot(performance: string): IAutoMovieSequence {
  const way: number = FAR.z - NEAR.z;
  return {
    type: "sequence", id: "approach", name: null, location: LOCATION,
    rate: { numerator: FPS, denominator: 1 },
    entries: [{
      type: "play", id: "approach", location: LOCATION, playbackRate: 1, trim: null, transition: null,
      shot: {
        type: "shot", id: "approach", location: LOCATION, name: null,
        scene: {
          type: "scene", id: "floor", name: null, location: LOCATION,
          performance: { type: "reference", target: "performance", id: performance, location: LOCATION },
        },
        source: {
          start: { type: "second", seconds: 0, location: LOCATION },
          end: { type: "second", seconds: SECONDS, location: LOCATION },
        },
        subjects: [],
        placement: {
          type: "path", location: LOCATION,
          path: { points: [FAR, NEAR], join: "straight" },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          keys: [[0, 0], [WAIT, 0], [WAIT + MOVE, way], [SECONDS, way]].map(([seconds, distance]) =>
            ({ location: LOCATION, seconds: seconds!, distance: distance! })),
        },
        solve: { type: "track", location: LOCATION },
        lens: {
          location: LOCATION, focalLength: 50, sensorWidth: 36, sensorHeight: 20.25,
          shiftX: 0, shiftY: 0, near: 0.1, far: 100,
        },
        focus: { type: "distance", location: LOCATION, metres: 5 },
        exposure: { location: LOCATION, aperture: 4, shutter: 1 / 48, iso: 400, circleOfConfusion: 0.03 },
        clearance: { type: "refuse", radius: 0.1, location: LOCATION },
        lightSet: null,
      },
    }],
  };
}

/** Seconds before the camera starts. */
const WAIT: number = 0.5;

/** Seconds of the camera's way, at 1.3 metres a second. */
const MOVE: number = 5;

/** Seconds in which the smile comes, and goes. */
const SMILE: number = 0.5;

/** See `SMILE`. */
const RELAX: number = 0.5;

/** Where the camera starts, and where it stops with the whole person on the picture. */
const FAR: IAutoMovieVector3 = { x: 0, y: 0.95, z: 10.5 };

/** See `FAR`. */
const NEAR: IAutoMovieVector3 = { x: 0, y: 0.95, z: 4 };
