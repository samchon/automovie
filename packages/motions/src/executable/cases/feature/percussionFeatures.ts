import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion, AutoMovieGeometryTransform } from "@automovie/geometry";
import { AutoMovieArchetypeSideDrum } from "@automovie/archetypes";

import type {
  IAutoMovieAffordance,
  IAutoMovieCompilerLocation,
  IAutoMovieMotionPerformance,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanPercussion } from "../../../templates/performance/percussion/AutoMovieMotionHumanPercussion";
import { toolCaseContact } from "../internal/toolCaseContact";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * A held stick meets the drum's batter head at its stroke and comes away from it
 * again, in the same grip from first to last.
 */
export function percussionFeatures(): readonly IMotionFeatureCase[] {
  return [
    {
      name: "percussion-side-drum",
      location: { file: "packages/motions/src/executable/cases/feature/percussionFeatures.ts", line: 26, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      props: [drum(), stick()],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "strike",
        location: { file: "packages/motions/src/executable/cases/feature/percussionFeatures.ts", line: 31, column: 9 },
        ...AutoMovieMotionHumanPercussion.sideDrumStrike({ drum: "drum", stick: "stick", hand: "right" }),
      }),
      promises: [
        { type: "order", instants: ["contact1", "recover"] },
        {
          type: "meet",
          a: { type: "site", prop: "stick", site: "face" },
          b: { type: "site", prop: "drum", site: "head" },
          during: { type: "at", instants: ["contact1"] },
        },
        {
          type: "apart",
          a: { type: "site", prop: "stick", site: "face" },
          b: { type: "site", prop: "drum", site: "head" },
          during: { type: "at", instants: ["recover"] },
          minimum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        },
        {
          type: "contact",
          part: "rightHand",
          kind: "grip",
          with: "stick",
          open: true,
          during: { type: "at", instants: ["contact1", "recover"] },
        },
      ],
    },
    {
      name: "percussion-cymbal",
      location: { file: "packages/motions/src/executable/cases/feature/percussionFeatures.ts", line: 61, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      props: [cymbal(), stick()],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "strike",
        location: { file: "packages/motions/src/executable/cases/feature/percussionFeatures.ts", line: 66, column: 9 },
        ...AutoMovieMotionHumanPercussion.cymbalStrike({ cymbal: "cymbal", stick: "stick", hand: "right" }),
      }),
      promises: [
        { type: "order", instants: ["contact1", "recover"] },
        {
          type: "meet",
          a: { type: "site", prop: "stick", site: "face" },
          b: { type: "site", prop: "cymbal", site: "edge" },
          during: { type: "at", instants: ["contact1"] },
        },
        {
          type: "apart",
          a: { type: "site", prop: "stick", site: "face" },
          b: { type: "site", prop: "cymbal", site: "edge" },
          during: { type: "at", instants: ["recover"] },
          minimum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        },
        {
          type: "contact",
          part: "rightHand",
          kind: "grip",
          with: "stick",
          open: true,
          during: { type: "at", instants: ["contact1", "recover"] },
        },
      ],
    },
  ];
}

/** A mounted cymbal's level near edge, 1 m up before the right hand. */
function cymbal(): IAutoMovieMotionPerformance.IProp {
  const location: IAutoMovieCompilerLocation = { file: "packages/motions/src/executable/cases/feature/percussionFeatures.ts", line: 99, column: 3 };
  const contact: IAutoMovieAffordance = toolCaseContact(
    "edge",
    "surface",
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 1, z: 0 },
    { x: 1, y: 0, z: 0 },
  );
  return {
    id: "cymbal", location,
    frame: {
      position: { x: -0.15, y: 1, z: 0.45 },
      rotation: AutoMovieGeometryQuaternion.identity(),
    },
    points: {},
    fixed: true,
    subject: {
      type: "supplied-model", id: "cymbal", location,
      source: {
        type: "rig",
        entity: {
          profile: null,
          rig: {
            id: "cymbal",
            bones: [{
              bone: "cymbal", parent: null, joint: { type: "fixed" },
              rest: AutoMovieGeometryTransform.identity(),
            }],
          },
          bodies: [], slots: [], effectors: [],
          sites: [{ id: contact.id, link: "cymbal", affordance: contact }],
        },
      },
    },
  };
}

/** The drum on a fixed stand, its head 0.9 m up before the right hand. */
function drum(): IAutoMovieMotionPerformance.IProp {
  const model = requireArchetypeFixture(AutoMovieArchetypeSideDrum.create());
  return AutoMovieMotionHumanObject.prop({
    id: "drum",
    location: { file: "packages/motions/src/executable/cases/feature/percussionFeatures.ts", line: 141, column: 5 },
    subject: model,
    frame: { position: {
      x: -0.15,
      y: 0.9 - model.affordance("head").frame.translation.y,
      z: 0.45,
    }, rotation: AutoMovieGeometryQuaternion.identity() },
    fixed: true,
  });
}

/** A drumstick held in the right hand, its face 0.31 m along +Z. */
function stick(): IAutoMovieMotionHumanProp {
  return {
    subject: "stick",
    frame: {
      position: { x: -0.22, y: 0.95, z: 0.15 },
      rotation: AutoMovieGeometryQuaternion.identity(),
    },
    points: {},
    shapes: [
      {
        id: "shaft",
        material: "wood",
        transform: {
          position: { x: 0, y: 0, z: 0.14 },
          rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({
            x: 1,
            y: 0,
            z: 0,
          })(90),
        },
        kind: "capsule",
        radius: 0.007,
        halfLength: 0.17,
      },
    ],
    affordances: [
      toolCaseContact(
        "grip",
        "handle",
        { x: 0, y: 0, z: 0 },
        { x: 0, y: 1, z: 0 },
        { x: 0, y: 0, z: 1 },
        { grip: "precision", aperture: 0.014, length: 0.06 },
      ),
      toolCaseContact(
        "face",
        "surface",
        { x: 0, y: 0, z: 0.31 },
        { x: 0, y: -1, z: 0 },
        { x: 1, y: 0, z: 0 },
      ),
    ],
    held: { subject: "a", side: "right", site: "grip" },
  };
}
