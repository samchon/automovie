import { AutoMovieArchetypePourVessel } from "@automovie/archetypes";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";

interface IPourStage {
  pitcher?: IAutoMovieModelDeclaration;
  cup?: IAutoMovieModelDeclaration;
}

/**
 * A held pitcher pours into a placed cup: its lip comes over the cup's mouth,
 * the pitcher stays gripped through the flow and ends where it began.
 */
export function pourFeatures(stage: IPourStage = {}): readonly IMotionFeatureCase[] {
  const event = (name: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event: name,
    action: "pour",
  });
  const lip: IMotionFeaturePoint = {
    type: "site",
    prop: "pitcher",
    site: "lip",
  };
  return [
    {
      name: "handling-pour-into-cup",
      location: { file: "packages/motions/src/executable/cases/feature/pourFeatures.ts", line: 36, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get props() {
        return [
          {
            ...AutoMovieMotionHumanObject.prop({
              id: "pitcher",
              location: { file: "packages/motions/src/executable/cases/feature/pourFeatures.ts", line: 42, column: 15 },
              subject: stage.pitcher ?? DEFAULT_PITCHER_MODEL,
              frame: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
            }),
            held: { subject: "a", side: "right" as const, site: "handle" },
          },
          AutoMovieMotionHumanObject.prop({
            id: "cup",
            location: { file: "packages/motions/src/executable/cases/feature/pourFeatures.ts", line: 50, column: 13 },
            subject: stage.cup ?? DEFAULT_CUP_MODEL,
            frame: { position: { x: -0.1, y: 0.9, z: 0.35 }, rotation: IDENTITY },
          }),
        ];
      },
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "pour",
        location: { file: "packages/motions/src/executable/cases/feature/pourFeatures.ts", line: 59, column: 9 },
        ...AutoMovieMotionHumanHandling.pour({
          hand: "right",
          source: "pitcher",
          target: "cup",
          tilt: 70,
          gap: GAP,
          timing: {
            approach: 0.8,
            tip: 0.5,
            flow: 0.8,
            right: 0.5,
            retreat: 0.8,
          },
          sourceMl: 500,
          targetMl: 0,
          capacityMl: 250,
          transferMl: 150,
        }),
      }),
      promises: [
        { type: "order", instants: [event("flowStart"), event("flowEnd")] },
        {
          type: "meet",
          a: lip,
          b: { type: "site", prop: "cup", site: "mouth" },
          during: {
            type: "at",
            instants: [event("flowStart"), event("flowEnd")],
          },
          // The lip stands the asked gap above the mouth, a centimetre slack.
          within: GAP + 0.01,
        },
        {
          type: "travel",
          point: lip,
          from: { type: "film", bound: "start" },
          to: { type: "film", bound: "end" },
          measure: "distance",
          maximum: 0.01,
        },
        {
          type: "contact",
          part: "rightHand",
          kind: "grip",
          with: "pitcher",
          open: true,
          during: {
            type: "between",
            from: { type: "film", bound: "start" },
            to: { type: "film", bound: "end" },
          },
        },
      ],
    },
  ];
}

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** Metres the source's lip stands above the recipient's mouth. */
const GAP: number = 0.06;

const POUR_LOCATION: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/executable/cases/feature/pourFeatures.ts",
  line: 125,
  column: 7,
};

const DEFAULT_PITCHER_MODEL: IAutoMovieModelDeclaration = AutoMovieArchetypePourVessel.create({
  location: POUR_LOCATION,
  kind: "pitcher",
  id: "pitcher",
}, 1);

const DEFAULT_CUP_MODEL: IAutoMovieModelDeclaration = AutoMovieArchetypePourVessel.create({
  location: POUR_LOCATION,
  kind: "cup",
  id: "cup",
}, 1);
