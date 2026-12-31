import * as LegacyMicrophone from "../../models/music/AutoMovieArchetypeMicrophone";
import { AutoMovieArchetypeMicrophone } from "../../templates/music/AutoMovieArchetypeMicrophone";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MICROPHONE_INPUTS } from "./internal/MICROPHONE_INPUTS";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { asPartCase } from "./internal/asPartCase";

/** What a hand, a lapel and a desk need of the microphone kinds. */
export const microphoneCases: Readonly<Record<string, IArchetypeCase>> = {
  "microphone-handheld": {
    create: () => asPartCase("case", AutoMovieArchetypeMicrophone.part({ ...MICROPHONE_INPUTS.handheld }), { seed: 1 }),
    promises: [
      RESTING_PROMISE,
      {
        name: "the handheld grip faces up out of the handle",
        read: { type: "angle", from: { site: "grip", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the handheld head faces along the microphone toward the mouth",
        read: { type: "angle", from: { site: "head", axis: "y" }, to: "x" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "microphone-boom-stand": {
    create: () => asPartCase("case", AutoMovieArchetypeMicrophone.part({ ...MICROPHONE_INPUTS.boomStand }), { seed: 1 }),
    promises: [
      RESTING_PROMISE,
      {
        name: "one foot stands ahead, under the boom",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["leg-1"], align: { z: "max" } },
          along: "z",
        },
        equals: {
          read: { type: "dimension", id: "spread" },
          times: 0.5,
          plus: MICROPHONE_INPUTS.boomStand.leg / 2,
        },
        within: 1e-9,
      },
      {
        name: "the shaft grip faces away from the boom side",
        read: { type: "angle", from: { site: "shaftGrip", axis: "y" }, to: "z" },
        equals: 180,
        within: 1e-6,
      },
      {
        name: "the shaft grip wraps the lower tube's diameter",
        read: { type: "size", site: "shaftGrip", of: "aperture" },
        equals: MICROPHONE_INPUTS.boomStand.lower,
      },
      {
        name: "the shaft grip spans the lower tube between hub and sleeve",
        read: { type: "size", site: "shaftGrip", of: "length" },
        equals: {
          read: { type: "dimension", id: "minHeight" },
          plus: -(MICROPHONE_INPUTS.boomStand.overlap + MICROPHONE_INPUTS.boomStand.hub),
        },
      },
    ],
  },
  "microphone-straight-stand-raised": {
    create: () => asPartCase("case", AutoMovieArchetypeMicrophone.part({ ...MICROPHONE_INPUTS.straightStand }), { seed: 1 }),
    state: { heightClutch: 90, height: 0.705 },
    promises: [
      RESTING_PROMISE,
      {
        name: "the raised clip stands at the stand's highest",
        read: { type: "distance", from: { at: {} }, to: { site: "mount" }, along: "y" },
        equals: { read: { type: "dimension", id: "maxHeight" } },
        within: 1e-9,
      },
      {
        name: "the clip stands over the middle of the base",
        read: { type: "distance", from: { at: {} }, to: { site: "mount" }, along: "z" },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "microphone-boom-on-a-round-base": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeMicrophone.part({
        ...MICROPHONE_INPUTS.straightStand,
        kind: "boomStand",
        top: "boom",
        foot: "base",
        baseDiameter: 0.32,
        tilt: 60,
        kg: 6,
      }), { seed: 1 }),
    promises: [
      RESTING_PROMISE,
      {
        name: "the round base is as wide as stated",
        read: { type: "extent", along: "x", parts: ["base"] },
        equals: 0.32,
        within: 1e-9,
      },
      {
        name: "the clip stands at the boom's end",
        read: { type: "distance", from: { at: {} }, to: { site: "mount" }, along: "z" },
        equals: { read: { type: "dimension", id: "boom" } },
        within: 1e-9,
      },
    ],
  },
  "microphone-upright-on-legs": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeMicrophone.part({
        ...MICROPHONE_INPUTS.straightStand,
        baseHeight: undefined,
        top: "clip",
        foot: "legs",
        spread: 0.6,
        leg: 0.016,
        hub: 0.25,
        kg: 2,
      }), { seed: 1 }),
    promises: [
      RESTING_PROMISE,
      {
        name: "the clip stands over the middle of the legs",
        read: { type: "distance", from: { at: {} }, to: { site: "mount" }, along: "z" },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "microphone-straight-stand-without-overlap-faulty": {
    create: () => asPartCase("case", AutoMovieArchetypeMicrophone.part({ ...MICROPHONE_INPUTS.straightStand, overlap: 0.2 }), { seed: 1 }),
    faults: "upper-tube",
  },
  "microphone-lavalier": {
    create: () => LegacyMicrophone.AutoMovieArchetypeMicrophone.create({ kind: "lavalier", ...LegacyMicrophone.AutoMovieArchetypeMicrophone.REFERENCE.lavalier }, 1),
    promises: [
      {
        name: "the clip's pinch faces out of its back",
        read: { type: "angle", from: { site: "mount", axis: "y" }, to: "z" },
        equals: 180,
        within: 1e-6,
      },
      {
        name: "the wear socket faces from the jaws toward the cloth",
        read: { type: "angle", from: { site: "wear", axis: "y" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "microphone-desk-stand": {
    create: () => asPartCase("case", AutoMovieArchetypeMicrophone.part({ ...MICROPHONE_INPUTS.deskStand, kg: MICROPHONE_INPUTS.deskStand.mass }), { seed: 1 }),
    promises: [
      RESTING_PROMISE,
      {
        name: "the desk stand's base faces down onto the desk",
        read: { type: "angle", from: { site: "rest", axis: "y" }, to: "y" },
        equals: 180,
        within: 1e-6,
      },
      {
        name: "the desk stand's head faces along the grille toward the front",
        read: { type: "angle", from: { site: "head", axis: "y" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the mute button faces up out of the base",
        read: { type: "angle", from: { site: "muteButton", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the mute button travels the authored distance",
        read: { type: "size", site: "muteButton", of: "travel" },
        equals: { read: { type: "dimension", id: "muteTravel" } },
      },
    ],
  },
  "microphone-desk-stand-muted": {
    create: () => asPartCase("case", AutoMovieArchetypeMicrophone.part({ ...MICROPHONE_INPUTS.deskStand, kg: MICROPHONE_INPUTS.deskStand.mass }), { seed: 1 }),
    state: (model) => ({
      muteButton: model.affordances.find(({ id }) => id === "muteButton")!.travel!,
    }),
    promises: [
      {
        name: "the mute button reaches the end of its inward travel",
        read: { type: "travel", joint: "muteButton" },
        equals: { read: { type: "size", site: "muteButton", of: "travel" } },
      },
    ],
  },
  "microphone-lavalier-reports-desk-dimension": {
    create: () => LegacyMicrophone.AutoMovieArchetypeMicrophone.create({ kind: "lavalier", ...LegacyMicrophone.AutoMovieArchetypeMicrophone.REFERENCE.lavalier, baseDiameter: 0.14 }, 1),
    faults: true,
  },
  "microphone-desk-stand-reports-handheld-dimension": {
    create: () => LegacyMicrophone.AutoMovieArchetypeMicrophone.create({ kind: "deskStand", ...LegacyMicrophone.AutoMovieArchetypeMicrophone.REFERENCE.deskStand, length: 0.18 }, 1),
    faults: true,
  },
};
