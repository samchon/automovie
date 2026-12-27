import type {
  AutoMovieViseme,
  IAutoMovieRigSoundValue,
} from "@automovie/interface";

import type { AutoMovieHumanFaceChannel } from "./AutoMovieHumanFaceChannel";

/**
 * The mouth of a person at each sound of speech, as shares of the channels of the face.
 *
 * The rig of every person states the same table under `sounds`. The mouth that shows is
 * the person's own, because each channel moves the lips, the jaw and the tongue of that
 * person by its share.
 *
 * The lips and the jaw are a nonnegative least-squares fit of published viseme shapes
 * onto the face channels on one head. It leaves 0.2 to 1.3 mm in the mean, and shares
 * below 0.05 are left out. The closed lips of PP are stated whole, because `mouthClose`
 * of this face seals the lips at any opening of the jaw. The tongue is an estimate from
 * the place at which phonetics puts its tip: between the teeth, at the ridge behind
 * them, or short of it. What the back of the tongue does stays hidden behind the teeth
 * and is not stated.
 */
export const AutoMovieHumanSounds: Readonly<
  Record<AutoMovieViseme, readonly IAutoMovieRigSoundValue[]>
> = {
  sil: [],
  PP: mouth({
    jawOpen: 0.13,
    mouthClose: 1,
    mouthRollLower: 0.22,
    mouthRollUpper: 0.6,
  }),
  FF: mouth(
    { mouthRollLower: 0.45, mouthRollUpper: 0.19, mouthShrugUpper: 1 },
    { mouthDimple: 0.54 },
  ),
  TH: mouth({ mouthShrugUpper: 0.6, tongueOut: 0.2 }, { mouthLowerDown: 0.08 }),
  DD: mouth(
    { mouthShrugUpper: 0.2, tongueTipUp: 1 },
    { mouthLowerDown: 0.52, mouthSmile: 0.05, mouthUpperUp: 0.12 },
  ),
  kk: mouth(
    { jawOpen: 0.12, mouthRollUpper: 0.12, mouthShrugUpper: 0.41 },
    { mouthDimple: 0.27, mouthSmile: 0.15 },
  ),
  CH: mouth(
    { mouthFunnel: 0.53, mouthShrugUpper: 0.1, tongueTipUp: 0.7 },
    { mouthLowerDown: 0.31, mouthUpperUp: 0.15 },
  ),
  SS: mouth({ tongueTipUp: 1 }, { mouthLowerDown: 0.84, mouthSmile: 0.27 }),
  nn: mouth(
    { mouthFunnel: 0.2, mouthShrugUpper: 0.22, tongueTipUp: 1 },
    { mouthLowerDown: 0.52, mouthSmile: 0.25, mouthUpperUp: 0.11 },
  ),
  RR: mouth(
    { mouthRollUpper: 0.25, mouthShrugUpper: 0.61, tongueTipUp: 0.7 },
    { mouthLowerDown: 0.32, mouthSmile: 0.29, mouthUpperUp: 0.19 },
  ),
  aa: mouth({ jawForward: 0.39, jawOpen: 0.55, mouthShrugUpper: 0.08 }),
  E: mouth(
    {
      cheekPuff: 0.11,
      jawForward: 0.09,
      jawOpen: 0.09,
      mouthPucker: 0.15,
      mouthRollUpper: 0.58,
      mouthShrugUpper: 0.96,
    },
    { mouthPress: 0.15, mouthSmile: 0.32, mouthUpperUp: 0.21 },
  ),
  I: mouth({ jawOpen: 0.08 }, { mouthDimple: 0.72, mouthStretch: 0.25 }),
  O: mouth(
    {
      jawForward: 0.38,
      jawOpen: 0.14,
      mouthPucker: 0.69,
      mouthRollLower: 0.18,
      mouthRollUpper: 0.34,
      mouthShrugUpper: 0.43,
    },
    { mouthUpperUp: 0.16, noseSneer: 0.07 },
  ),
  U: mouth({ mouthPucker: 0.51 }, { mouthLowerDown: 0.16 }),
};

/** A channel of the face as the rig names it. */
type Channel = AutoMovieHumanFaceChannel;

/** The first part of the name of a channel that each side has. */
type Paired = Channel extends infer Name
  ? Name extends `${infer Part}Left` ? Part : never
  : never;

/** List shares of single channels, and of those that both sides have alike. */
function mouth(
  single: Partial<Record<Channel, number>>,
  both: Partial<Record<Paired, number>> = {},
): readonly IAutoMovieRigSoundValue[] {
  return [
    ...Object.entries(single).map(([of, value]) => ({ of, value })),
    ...Object.entries(both).flatMap(([part, value]) => [
      { of: `${part}Left`, value },
      { of: `${part}Right`, value },
    ]),
  ];
}
