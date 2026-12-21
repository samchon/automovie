import { AutoMovieArchetypeDog } from "@automovie/archetypes";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import type { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanScene } from "../../../templates/scene/AutoMovieMotionHumanScene";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

interface IDogPartnerStage {
  gap?: number;
  pat?: Omit<AutoMovieMotionHumanEveryday.IPatSurface, "target">;
}

/**
 * On a cue the partner walks up to a standing dog and, when a touch is asked,
 * lays the right palm on the named site as the hand arrives.
 */
export function dogPartnerFeatures(stage: IDogPartnerStage = {}): readonly IMotionFeatureCase[] {
  const gap = stage.gap ?? 0.5;
  const pat = stage.pat ?? DEFAULT_PAT;
  return [
    {
      name: "scene-dog-partner-touch",
      location: { file: "packages/motions/src/executable/cases/feature/dogPartnerFeatures.ts", line: 16, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      props: [
        AutoMovieMotionHumanObject.prop({
          id: "dog",
          location: { file: "packages/motions/src/executable/cases/feature/dogPartnerFeatures.ts", line: 21, column: 11 },
          subject: AutoMovieArchetypeDog.create(
            {
              location: { file: "packages/motions/src/executable/cases/feature/dogPartnerFeatures.ts", line: 23, column: 15 },
              mass: AutoMovieArchetypeDog.REFERENCE.mass,
              collar: { width: 0.03, thickness: 0.005, leadLength: 1.2, leadRadius: 0.005 },
            },
            1,
          ),
          // Two metres ahead, facing the partner.
          frame: { position: { x: 0, y: 0, z: 2 }, rotation: { x: 0, y: 1, z: 0, w: 0 } },
        }),
      ],
      cues: { call: [{ name: "go", time: 0.5 }] },
      composition: AutoMovieMotionHumanScene.dogPartner(
        AutoMovieMotionHumanChain.subject("a"),
        {
          location: { file: "packages/motions/src/executable/cases/feature/dogPartnerFeatures.ts", line: 36, column: 11 },
          dog: "dog",
          cue: { type: "cue", track: "call", event: "go", index: 0 },
          // The lead's handle, the one site the stock dog offers a hand.
          site: "lead",
          gap,
          touch: true,
          pat,
        },
      ),
      promises: [
        {
          type: "travel",
          point: { type: "joint", subject: "a", bone: "hips" },
          from: { type: "film", bound: "start" },
          to: ARRIVED,
          measure: "floor",
          minimum: 0.5,
        },
        {
          type: "meet",
          a: { type: "region", subject: "a", region: "palmRight" },
          b: { type: "site", prop: "dog", site: "lead" },
          during: { type: "at", instants: [ARRIVED] },
        },
      ],
    },
  ];
}

/** The second the touching hand arrives. */
const ARRIVED: IMotionFeatureCase.IEvent = {
  type: "event",
  subject: "a",
  event: "ready",
  action: "touch",
};

const DEFAULT_PAT: NonNullable<IDogPartnerStage["pat"]> = {
  hand: "right",
  above: {
    type: "offset",
    of: { type: "site", entity: "dog", site: "lead" },
    axes: "world",
    transform: { position: { x: 0, y: 0.08, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  },
  count: 2,
  cycleSeconds: 0.4,
  hold: 0.3,
};
