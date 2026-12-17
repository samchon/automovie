import type {
  IAutoMovieMotionHumanAffect,
  IAutoMovieMotionHumanPulses,
} from "@automovie/interface";

/**
 * Each affect display's own length, seconds, and its pulses.
 *
 * Every angle and timing is provisional except where a line cites its
 * measurement.
 */
export const AFFECT_DISPLAYS: Readonly<
  Record<
    IAutoMovieMotionHumanAffect.Kind,
    Pick<IAutoMovieMotionHumanPulses, "duration" | "pulses">
  >
> = {
  // Notes about 210 ms apart (Provine 1996, American Scientist 84:38), over a
  // head held back. They come in over a tenth and fade over the last third.
  laugh: {
    duration: 1.5,
    pulses: [
      {
        angles: [{ bone: "head", x: -5 }],
        pattern: {
          type: "keys",
          keys: [
            { value: 0 },
            { share: 0.1, value: 1 },
            { share: 0.67, value: 1 },
            { share: 1, value: 0 },
          ],
        },
      },
      {
        angles: [
          { bone: "chest", x: 3 },
          { bone: "spine", x: 1.5 },
          { bone: "leftShoulder", y: 3 },
          { bone: "rightShoulder", y: 3 },
        ],
        pattern: {
          type: "train",
          interval: 0.21,
          beat: [
            { seconds: 0, value: 0 },
            { seconds: 0.0735, value: 1 },
          ],
          envelope: { rise: 0.1, fall: 0.33 },
        },
      },
    ],
  },
  // An inhalation that raises the shoulders, then an exhalation that lets them
  // fall below rest with the head.
  sigh: {
    duration: 3.5,
    pulses: [
      {
        angles: [
          { bone: "leftShoulder", y: 6 },
          { bone: "rightShoulder", y: 6 },
        ],
        pattern: {
          type: "keys",
          keys: [
            { value: 0 },
            { share: 0.4, value: 1 },
            { share: 0.85, value: -1 / 3 },
            { share: 1, value: 0 },
          ],
        },
      },
      {
        angles: [{ bone: "chest", x: -4 }],
        pattern: {
          type: "keys",
          keys: [
            { value: 0 },
            { share: 0.4, value: 1 },
            { share: 1, value: 0 },
          ],
        },
      },
      {
        angles: [{ bone: "head", x: 4 }],
        pattern: {
          type: "keys",
          keys: [
            { share: 0.4, value: 0 },
            { share: 0.85, value: 1 },
            { share: 1, value: 0 },
          ],
        },
      },
    ],
  },
  // A yawn lasts about six seconds (Provine 1986, Ethology 72:109).
  yawn: {
    duration: 6,
    pulses: [
      {
        angles: [
          { bone: "jaw", x: 25 },
          { bone: "head", x: -15 },
          { bone: "chest", x: -5 },
        ],
        pattern: {
          type: "keys",
          keys: [
            { value: 0 },
            { share: 0.4, value: 1 },
            { share: 1, value: 0 },
          ],
        },
      },
    ],
  },
  // Three flexions, each as large as the air it expels: 53.2, 28.5 and 18.8 %
  // (Harris and Lawson 1968).
  cough: {
    duration: 1.7,
    pulses: [
      {
        angles: [
          { bone: "chest", x: 10 },
          { bone: "spine", x: 4 },
          { bone: "head", x: 8 },
        ],
        pattern: {
          type: "train",
          interval: 0.5,
          first: 0.2,
          beat: [
            { seconds: 0, value: 0 },
            { seconds: 0.12, value: 1 },
          ],
          sizes: [1, 28.5 / 53.2, 18.8 / 53.2],
        },
      },
    ],
  },
  // An inhalation that throws the head back, and a burst that throws it down.
  sneeze: {
    duration: 2,
    pulses: [
      {
        angles: [
          { bone: "head", x: -10 },
          { bone: "chest", x: -3 },
        ],
        pattern: {
          type: "keys",
          keys: [
            { value: 0 },
            { share: 0.7, value: 1 },
            { share: 0.75, value: 0 },
          ],
        },
      },
      {
        angles: [
          { bone: "head", x: 25 },
          { bone: "chest", x: 10 },
        ],
        pattern: {
          type: "keys",
          keys: [
            { share: 0.7, value: 0 },
            { share: 0.7, seconds: 0.1, value: 1 },
            { share: 1, value: 0 },
          ],
        },
      },
    ],
  },
  // Hunched shoulders that tremble at 4 Hz, below the 12 Hz Nyquist limit of a
  // 24 Hz film; the muscle's own tremor is near 10 Hz.
  shiver: {
    duration: 2,
    pulses: [
      {
        angles: [
          { bone: "leftShoulder", x: 4, y: 8 },
          { bone: "rightShoulder", x: 4, y: 8 },
          { bone: "chest", x: 3 },
        ],
        pattern: {
          type: "keys",
          keys: [
            { value: 0 },
            { share: 0.15, value: 1 },
            { share: 0.85, value: 1 },
            { share: 1, value: 0 },
          ],
        },
      },
      {
        angles: [
          { bone: "leftShoulder", y: 1.5 },
          { bone: "rightShoulder", y: -1.5 },
        ],
        pattern: {
          type: "train",
          interval: 0.25,
          beat: [
            { seconds: 0.0625, value: 1 },
            { seconds: 0.1875, value: -1 },
          ],
          envelope: { rise: 0.15, fall: 0.15 },
        },
      },
    ],
  },
  // Convulsive inspirations over a bowed trunk (Gross, Fredrickson and Levenson
  // 1994, Psychophysiology 31:460), closer together as the amplitude grows.
  sob: {
    duration: 4,
    pulses: [
      {
        angles: [
          { bone: "chest", x: 6 },
          { bone: "spine", x: 4 },
          { bone: "head", x: 10 },
        ],
        pattern: {
          type: "keys",
          keys: [
            { value: 0 },
            { share: 0.08, value: 1 },
            { share: 0.8, value: 1 },
            { share: 1, value: 0 },
          ],
        },
      },
      {
        angles: [
          { bone: "chest", x: -4 },
          { bone: "leftShoulder", y: 6 },
          { bone: "rightShoulder", y: 6 },
        ],
        pattern: {
          type: "train",
          interval: 0.5,
          first: 1 / 3,
          spread: 0.3,
          beat: [
            { seconds: 0, value: 0 },
            { seconds: 0.1, value: 1 },
            { seconds: 0.35, value: 0 },
          ],
          quickens: { minimum: 0.5, maximum: 2 },
        },
      },
    ],
  },
  // A lowered head over a slow heave, with an occasional sniff.
  weep: {
    duration: 6,
    pulses: [
      {
        angles: [
          { bone: "head", x: 12 },
          { bone: "chest", x: 4 },
        ],
        pattern: {
          type: "keys",
          keys: [
            { value: 0 },
            { share: 0.15, value: 1 },
            { share: 0.8, value: 1 },
            { share: 1, value: 0 },
          ],
        },
      },
      {
        angles: [
          { bone: "leftShoulder", y: 2 },
          { bone: "rightShoulder", y: 2 },
        ],
        pattern: {
          type: "train",
          interval: 2.5,
          beat: [
            { seconds: 0, value: 0 },
            { seconds: 1.25, value: 1 },
          ],
        },
      },
      {
        angles: [
          { bone: "head", x: -3 },
          { bone: "leftShoulder", y: 2 },
          { bone: "rightShoulder", y: 2 },
        ],
        pattern: {
          type: "train",
          interval: 3.5,
          first: 1 / 3,
          spread: 0.3,
          beat: [
            { seconds: 0, value: 0 },
            { seconds: 0.12, value: 1 },
            { seconds: 0.42, value: 0 },
          ],
        },
      },
    ],
  },
  // One sudden inspiration, then an exhalation to the end.
  gasp: {
    duration: 1.5,
    pulses: [
      {
        angles: [
          { bone: "head", x: -12 },
          { bone: "chest", x: -6 },
          { bone: "leftShoulder", y: 8 },
          { bone: "rightShoulder", y: 8 },
        ],
        pattern: {
          type: "keys",
          keys: [
            { value: 0 },
            { seconds: 0.25, value: 1 },
            { share: 1, value: 0 },
          ],
        },
      },
    ],
  },
};
