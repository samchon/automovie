import { AutoMovieGeometryMath } from "@automovie/geometry";
import { AutoMovieArchetypeSpider } from "../../templates/animals/AutoMovieArchetypeSpider";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";

const REFERENCE = AutoMovieArchetypeSpider.REFERENCE;
const spider = (
  changes: AutoMovieArchetypeSpider.IPartParams = {},
) =>
  AutoMovieArchetypeSpider.part({
    length: REFERENCE.length,
    massKg: REFERENCE.mass,
    build: AutoMovieArchetypeSpider.BUILD,
    ...changes,
  });

/** What a walk needs of the spider. */
export const spiderCases: Readonly<Record<string, IArchetypeCase>> = {
  "spider-rest": {
    create: () => spider(),
    promises: [
      MASS_PROMISE,
      RESTING_PROMISE,
      {
        name: "the left front foot is on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["leftLeg1Bone2"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
      },
      {
        name: "the right front foot is on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["rightLeg1Bone2"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
      },
      {
        name: "the left hind foot is on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["leftLeg4Bone2"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
      },
      {
        name: "the right hind foot is on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["rightLeg4Bone2"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
      },
      {
        name: "the knees stand over the back",
        read: {
          type: "distance",
          from: { parts: ["abdomen"], align: { y: "max" } },
          to: { parts: ["leftLeg2Bone1"], align: { y: "max" } },
          along: "y",
        },
        least: 0,
      },
      {
        name: "the front feet are ahead of the hind feet",
        read: {
          type: "distance",
          from: { parts: ["leftLeg4Bone2"] },
          to: { parts: ["leftLeg1Bone2"] },
          along: "z",
        },
        least: { read: { type: "dimension", id: "length" } },
      },
    ],
  },
  "spider-abdomen-raised": {
    create: () => spider(),
    state: { abdomenJoint1: [20, 0, 0] },
    promises: [
      {
        name: "the abdomen turns up about its stalk",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["abdomen"] },
          along: "y",
        },
        equals: {
          read: { type: "dimension", id: "length" },
          // Its middle lies 0.02 above and 0.26 behind the stalk, which is at 0.34.
          times:
            0.34 +
            0.02 * AutoMovieGeometryMath.cos(Math.PI / 9) +
            0.26 * AutoMovieGeometryMath.sin(Math.PI / 9),
        },
      },
    ],
  },
  "spider-on-six-legs": {
    create: () =>
      spider({
        build: { limbs: AutoMovieArchetypeSpider.BUILD.limbs.slice(1) },
      }),
    promises: [
      MASS_PROMISE,
      RESTING_PROMISE,
      {
        name: "the last left foot is on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["leftLeg4Bone2"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
      },
    ],
  },
  "spider-knee-twisted": {
    create: () => spider(),
    state: { leftLeg1Joint2: [0, 0, 1] },
    faults: true,
  },
  "spider-without-mass": {
    create: () => spider({ massKg: 0 }),
    faults: "The spider weighs something.",
  },
};
