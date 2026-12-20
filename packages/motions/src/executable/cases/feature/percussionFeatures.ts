import {
  AutoMovieArchetypeInstrument,
  AutoMovieArchetypeSideDrum,
} from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  IAutoMovieAffordance,
  IAutoMovieCompilerLocation,
  IAutoMovieMotionPerformance,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanPercussion } from "../../../templates/performance/percussion/AutoMovieMotionHumanPercussion";
import { toolCaseContact } from "../internal/toolCaseContact";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

interface IPercussionStage {
  drum?: Omit<AutoMovieArchetypeSideDrum.IParams, "location" | "id"> & { seed?: number };
  stick?: Omit<AutoMovieArchetypeInstrument.ICreateDrumstickParams, "location" | "id">;
  height?: AutoMovieMotionHumanPercussion.IStick["height"];
}

/**
 * A held stick meets the drum's batter head at its stroke and comes away from it
 * again, in the same grip from first to last.
 */
export function percussionFeatures(stage: IPercussionStage = {}): readonly IMotionFeatureCase[] {
  const heldStick = (): IAutoMovieMotionPerformance.IProp => stick(
    stage.stick ?? DEFAULT_STICK,
  );
  return [
    {
      name: "percussion-side-drum",
      location: { file: "packages/motions/src/executable/cases/feature/percussionFeatures.ts", line: 36, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get placement(): NonNullable<IMotionFeatureCase["placement"]> {
        const { seed, ...drumParams } = stage.drum ?? { seed: 1 };
        const model = AutoMovieArchetypeSideDrum.create(
          {
            ...drumParams,
            id: "drum",
            location: { file: "packages/motions/src/executable/cases/feature/percussionFeatures.ts", line: 42, column: 13 },
          },
          seed,
        );
        return {
          model,
          site: "head",
          place: (head) => ({
            props: [
              AutoMovieMotionHumanObject.prop({
                id: "drum",
                location: { file: "packages/motions/src/executable/cases/feature/percussionFeatures.ts", line: 54, column: 15 },
                subject: model,
                frame: {
                  position: { x: -0.15, y: 0.9 - head.y, z: 0.45 },
                  rotation: IDENTITY,
                },
                fixed: true,
              }),
              heldStick(),
            ],
          }),
        };
      },
      get composition() {
        return AutoMovieMotionHumanChain.subject("a").play({
          id: "strike",
          location: { file: "packages/motions/src/executable/cases/feature/percussionFeatures.ts", line: 70, column: 11 },
          ...AutoMovieMotionHumanPercussion.sideDrumStrike({
            drum: "drum",
            stick: "stick",
            hand: "right",
            height: stage.height ?? 0.12,
            raise: 0.25,
            fall: 0.15,
            rebound: 0.15,
            recover: 0.3,
          }),
        });
      },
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
      location: { file: "packages/motions/src/executable/cases/feature/percussionFeatures.ts", line: 105, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get props() { return [cymbal(), heldStick()]; },
      get composition() {
        return AutoMovieMotionHumanChain.subject("a").play({
          id: "strike",
          location: { file: "packages/motions/src/executable/cases/feature/percussionFeatures.ts", line: 111, column: 11 },
          ...AutoMovieMotionHumanPercussion.cymbalStrike({
            cymbal: "cymbal",
            stick: "stick",
            hand: "right",
            height: stage.height ?? 0.12,
            raise: 0.25,
            fall: 0.15,
            rebound: 0.15,
            recover: 0.3,
          }),
        });
      },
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
  const location: IAutoMovieCompilerLocation = { file: "packages/motions/src/executable/cases/feature/percussionFeatures.ts", line: 149, column: 3 };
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
      rotation: IDENTITY,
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
              rest: { translation: { x: 0, y: 0, z: 0 }, rotation: IDENTITY, scale: { x: 1, y: 1, z: 1 } },
            }],
          },
          bodies: [], slots: [], effectors: [],
          sites: [{ id: contact.id, link: "cymbal", affordance: contact }],
        },
      },
    },
  };
}

/** A drumstick held in the right hand. */
function stick(
  params: Omit<AutoMovieArchetypeInstrument.ICreateDrumstickParams, "location" | "id">,
): IAutoMovieMotionPerformance.IProp {
  const location: IAutoMovieCompilerLocation = { file: "packages/motions/src/executable/cases/feature/percussionFeatures.ts", line: 192, column: 3 };
  return {
    ...AutoMovieMotionHumanObject.prop({
      id: "stick",
      location,
      subject: AutoMovieArchetypeInstrument.createDrumstick({ ...params, id: "stick", location }),
      frame: {
        position: { x: -0.22, y: 0.95, z: 0.15 },
        rotation: IDENTITY,
      },
    }),
    held: { subject: "a", side: "right", site: "grip" },
  };
}

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

const DEFAULT_STICK: NonNullable<IPercussionStage["stick"]> = {
  bead: 0.009,
  grip: 0.105,
  shaftFraction: 0.8,
  neckRatio: 0.55,
  mass: 0.05,
};
