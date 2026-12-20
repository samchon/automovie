import {
  AutoMovieArchetypeParallelBars,
  AutoMovieArchetypePullUpBar,
} from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieMotionPerformance } from "@automovie/interface";

import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanBar } from "../../../templates/activity/exercise/AutoMovieMotionHumanBar";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * The bar sets. A pull-up set takes the bar with both hands the width its grip
 * states, pulls to the top and lowers to the hang for each repetition, and
 * drops to stand unless it stays. A set on parallel bars bears on a palm on each
 * bar. A knee raise reaches its raised and lowered events in turn.
 */
export function barFeatures(): readonly IMotionFeatureCase[] {
  const overhead: IMotionFeatureCase[] = (
    [
      ["pull-up-overhand", "overhand", 0.6],
      ["pull-up-underhand", "underhand", 0.4],
    ] as const
  ).map(
    ([label, grip, width]): IMotionFeatureCase => ({
      name: `bar-${label}`,
      location: { file: "packages/motions/src/executable/cases/feature/barFeatures.ts", line: 30, column: 7 },
      performers: [PERFORMER],
      props: [pullUpBar()],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "pullUp",
        location: { file: "packages/motions/src/executable/cases/feature/barFeatures.ts", line: 35, column: 9 },
        ...AutoMovieMotionHumanBar.pullUp({ bar: BAR, count: 2, grip }),
      }),
      promises: [
        {
          type: "order",
          instants: [
            "grip",
            "hang",
            "top1",
            "bottom1",
            "top2",
            "bottom2",
            "landed",
            "stood",
          ],
        },
        gripWidth("hang", width),
        ...HANDS.map(
          (part): IMotionFeaturePromise => ({
            type: "contact",
            part,
            kind: "grip",
            with: SUBJECT,
            open: true,
            during: { type: "between", from: "grip", to: "landed" },
          }),
        ),
        { type: "end", base: "standing" },
      ],
    }),
  );
  return [
    ...overhead,
    {
      name: "bar-hanging-knee-raise",
      location: { file: "packages/motions/src/executable/cases/feature/barFeatures.ts", line: 71, column: 7 },
      performers: [PERFORMER],
      props: [pullUpBar()],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "hangingKneeRaise",
        location: { file: "packages/motions/src/executable/cases/feature/barFeatures.ts", line: 76, column: 9 },
        ...AutoMovieMotionHumanBar.hangingKneeRaise({ bar: BAR, count: 2 }),
      }),
      promises: [
        {
          type: "order",
          instants: ["hang", "raised1", "lowered1", "raised2", "lowered2"],
        },
        {
          type: "bend",
          bone: "leftUpperLeg",
          axis: "flexion",
          during: { type: "at", instants: ["raised1", "raised2"] },
          // The thighs come up level, a right angle at the hip.
          minimum: 90 - AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT_ANGLE,
        },
        { type: "end", base: "standing" },
      ],
    },
    {
      name: "bar-stay-hanging",
      location: { file: "packages/motions/src/executable/cases/feature/barFeatures.ts", line: 97, column: 7 },
      performers: [PERFORMER],
      props: [pullUpBar()],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "pullUp",
        location: { file: "packages/motions/src/executable/cases/feature/barFeatures.ts", line: 102, column: 9 },
        ...AutoMovieMotionHumanBar.pullUp({ bar: BAR, count: 1, stay: true }),
      }),
      promises: [
        { type: "order", instants: ["grip", "hang", "top1", "bottom1"] },
        ...HANDS.map(
          (part): IMotionFeaturePromise => ({
            type: "contact",
            part,
            kind: "grip",
            with: SUBJECT,
            open: true,
            during: { type: "at", instants: [{ type: "film", bound: "end" }] },
          }),
        ),
        { type: "end", base: "hanging" },
      ],
    },
    ...(
      [
        ["dip", AutoMovieMotionHumanBar.dip, ["bottom1", "top1", "bottom2", "top2"]],
        [
          "supported-knee-raise",
          AutoMovieMotionHumanBar.supportedKneeRaise,
          ["raised1", "lowered1", "raised2", "lowered2"],
        ],
      ] as const
    ).map(
      ([label, template, events]): IMotionFeatureCase => ({
        name: `bar-${label}`,
        location: { file: "packages/motions/src/executable/cases/feature/barFeatures.ts", line: 132, column: 9 },
        performers: [PERFORMER],
        props: [parallelBars()],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          id: "parallel",
          location: { file: "packages/motions/src/executable/cases/feature/barFeatures.ts", line: 137, column: 11 },
          ...template({ left: LEFT, right: RIGHT, count: 2 }),
        }),
        promises: [
          { type: "order", instants: ["grip", "support", ...events, "landed", "stood"] },
          ...HANDS.map(
            (part): IMotionFeaturePromise => ({
              type: "contact",
              part,
              kind: "bear",
              with: SUBJECT,
              open: true,
              during: { type: "between", from: "support", to: "landed" },
            }),
          ),
          { type: "end", base: "standing" },
        ],
      }),
    ),
  ];
}

/** The hands are this far apart on the bar at `instant`, as the grip states. */
function gripWidth(instant: string, width: number): IMotionFeaturePromise {
  return {
    type: "apart",
    a: { type: "socket", socket: "gripLeft" },
    b: { type: "socket", socket: "gripRight" },
    during: { type: "at", instants: [instant] },
    minimum: width - AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
    maximum: width + AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
  };
}

function pullUpBar(): IAutoMovieMotionPerformance.IProp {
  return AutoMovieMotionHumanObject.prop({
    id: SUBJECT,
    location: { file: "packages/motions/src/executable/cases/feature/barFeatures.ts", line: 174, column: 5 },
    subject: requireArchetypeFixture(AutoMovieArchetypePullUpBar.create({ kind: "gym" })),
    frame: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
    fixed: true,
  });
}

function parallelBars(): IAutoMovieMotionPerformance.IProp {
  return AutoMovieMotionHumanObject.prop({
    id: SUBJECT,
    location: { file: "packages/motions/src/executable/cases/feature/barFeatures.ts", line: 184, column: 5 },
    subject: requireArchetypeFixture(
      AutoMovieArchetypeParallelBars.create({ kind: "parallelBars" }),
    ),
    frame: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
    fixed: true,
  });
}

/** The apparatus prop's subject. */
const SUBJECT: string = "apparatus";

/** The bar and the two parallel bars, named by their sites. */
const BAR = { type: "site", entity: SUBJECT, site: "bar" } as const;
const LEFT = { type: "site", entity: SUBJECT, site: "barLeft" } as const;
const RIGHT = { type: "site", entity: SUBJECT, site: "barRight" } as const;

const HANDS = ["leftHand", "rightHand"] as const;

/** The one person, standing at the origin under or between the bars. */
const PERFORMER: IMotionFeatureCase.IPerformer = {
  subject: "a",
  body: "m-average",
};
