import {
  AutoMovieArchetypeParallelBars,
  AutoMovieArchetypePullUpBar,
} from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieMotionPerformance } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanBar } from "../../../templates/activity/exercise/AutoMovieMotionHumanBar";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

type Cycle = Required<Omit<AutoMovieMotionHumanBar.ISet, "count">>;
type Pull = Pick<AutoMovieMotionHumanBar.IPullUp, "shoulder" | "elbow" | "spread">;

interface IBarStage {
  gym?: barFeatures.GymBar;
  parallel?: AutoMovieArchetypeParallelBars.IParams & { seed?: number };
  overhand?: Cycle & Pull;
  underhand?: Cycle & Pull;
  hanging?: Cycle & { knee: number };
  stay?: barFeatures.HangingEntry;
  dip?: Cycle & { pitch: number };
  supported?: Cycle & { knee: number };
}

/**
 * The bar sets. A pull-up set takes the bar with both hands the width its grip
 * states, pulls to the top and lowers to the hang for each repetition, and
 * drops to stand unless it stays. A set on parallel bars bears on a palm on each
 * bar. A knee raise reaches its raised and lowered events in turn.
 */
export function barFeatures(stage: IBarStage = {}): readonly IMotionFeatureCase[] {
  const overhead: IMotionFeatureCase[] = (
    [
      ["pull-up-overhand", "overhand", 0.6, PERFORMER, undefined],
      ["pull-up-underhand", "underhand", 0.4, PERFORMER, undefined],
      ["pull-up-small", "overhand", 0.5, { subject: "a", body: "f-small" }, SMALL_GYM_BAR],
    ] as const
  ).map(
    ([label, grip, width, performer, gym]): IMotionFeatureCase => ({
      name: `bar-${label}`,
      location: here(),
      performers: [performer],
      get props() { return [barFeatures.pullUpBar(gym ?? stage.gym)]; },
      get composition() {
        return AutoMovieMotionHumanChain.subject("a").play({
          id: "pullUp",
          location: here(),
          ...AutoMovieMotionHumanBar.pullUp({
            ...(stage[grip] ?? (grip === "underhand" ? DEFAULT_UNDERHAND_PULL : DEFAULT_PULL)),
            bar: BAR, count: 2, grip, width,
          }),
        });
      },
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
        // The chin comes over the bar and goes down again to the hang.
        {
          type: "past", point: { type: "region", region: "chin" }, of: BAR_POINT, along: UP, minimum: 0,
          during: { type: "at", instants: ["top1", "top2"] },
        },
        {
          type: "past", point: { type: "region", region: "chin" }, of: BAR_POINT, along: UP, maximum: -0.2,
          during: { type: "at", instants: ["hang", "bottom1", "bottom2"] },
        },
        ...(["palmLeft", "palmRight"] as const).map((region): IMotionFeaturePromise => ({
          type: "faces", point: { type: "region", region }, toward: { x: 0, y: 0, z: grip === "overhand" ? 1 : -1 }, maximum: 45,
          during: { type: "at", instants: ["hang"] },
        })),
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
      location: here(),
      performers: [PERFORMER],
      get props() { return [barFeatures.pullUpBar(stage.gym)]; },
      get composition() {
        return AutoMovieMotionHumanChain.subject("a").play({
          id: "hangingKneeRaise",
          location: here(),
          ...AutoMovieMotionHumanBar.hangingKneeRaise({ ...(stage.hanging ?? DEFAULT_HANGING_KNEE), bar: BAR, width: 0.6, count: 2 }),
        });
      },
      promises: [
        {
          type: "order",
          instants: ["hang", "raised1", "lowered1", "raised2", "lowered2"],
        },
        ...level(),
        { type: "end", base: "standing" },
      ],
    },
    {
      name: "bar-stay-hanging",
      location: here(),
      performers: [PERFORMER],
      get props() { return [barFeatures.pullUpBar(stage.gym)]; },
      get composition() {
        return AutoMovieMotionHumanChain.subject("a").play({
          id: "pullUp",
          location: here(),
          ...AutoMovieMotionHumanBar.pullUp({ ...(stage.stay ?? DEFAULT_STAY), bar: BAR, count: 1 }),
        });
      },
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
        ["dip", ["bottom1", "top1", "bottom2", "top2"]],
        [
          "supported-knee-raise",
          ["raised1", "lowered1", "raised2", "lowered2"],
        ],
      ] as const
    ).map(
      ([label, events]): IMotionFeatureCase => ({
        name: `bar-${label}`,
        location: here(),
        performers: [PERFORMER],
        get props() { return [parallelBars(stage.parallel)]; },
        get composition() {
          return AutoMovieMotionHumanChain.subject("a").play({
            id: "parallel",
            location: here(),
            ...(label === "dip"
              ? AutoMovieMotionHumanBar.dip({ ...(stage.dip ?? DEFAULT_DIP), left: LEFT, right: RIGHT, count: 2 })
              : AutoMovieMotionHumanBar.supportedKneeRaise({ ...(stage.supported ?? DEFAULT_SUPPORTED_KNEE), left: LEFT, right: RIGHT, count: 2 })),
          });
        },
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
          ...(label === "dip" ? dipped() : level()),
          { type: "end", base: "standing" },
        ],
      }),
    ),
  ];
}

/** Both thighs come up level at each `raised<n>`, a right angle at the hip. */
function level(): readonly IMotionFeaturePromise[] {
  return (["leftUpperLeg", "rightUpperLeg"] as const).map((bone): IMotionFeaturePromise => ({
    type: "bend", bone, axis: "flexion", during: { type: "at", instants: ["raised1", "raised2"] },
    minimum: 90 - AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT_ANGLE,
  }));
}

/** Both elbows are about square at each `bottom<n>` and straight at each `top<n>`, and the shoulders sink between the bars. */
function dipped(): readonly IMotionFeaturePromise[] {
  return [
    ...(["leftLowerArm", "rightLowerArm"] as const).flatMap((bone): readonly IMotionFeaturePromise[] => [
      { type: "bend", bone, axis: "flexion", during: { type: "at", instants: ["bottom1", "bottom2"] }, minimum: 75, maximum: 105 },
      { type: "bend", bone, axis: "flexion", during: { type: "at", instants: ["top1", "top2"] }, maximum: 15 },
    ]),
    ...[1, 2].map((round): IMotionFeaturePromise => ({
      type: "travel", point: { type: "joint", bone: "neck" }, from: `bottom${round}`, to: `top${round}`, measure: "height", minimum: 0.1,
    })),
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

function parallelBars(input: IBarStage["parallel"]): IAutoMovieMotionPerformance.IProp {
  const { seed, ...params } = input ?? DEFAULT_PARALLEL;
  return AutoMovieMotionHumanObject.prop({
    id: SUBJECT,
    location: here(),
    subject: AutoMovieArchetypeParallelBars.create(params, seed),
    frame: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
    fixed: true,
  });
}

/** The apparatus prop's subject. */
const SUBJECT: string = "apparatus";

/** The bar and the two parallel bars, named by their sites. */
const BAR = { type: "site", entity: SUBJECT, site: "bar" } as const;
const BAR_POINT = { type: "site", prop: SUBJECT, site: "bar" } as const;
const UP = { x: 0, y: 1, z: 0 } as const;
const LEFT = { type: "site", entity: SUBJECT, site: "barLeft" } as const;
const RIGHT = { type: "site", entity: SUBJECT, site: "barRight" } as const;

const HANDS = ["leftHand", "rightHand"] as const;

/** The one person, standing at the origin under or between the bars. */
const PERFORMER: IMotionFeatureCase.IPerformer = {
  subject: "a",
  body: "m-average",
};

export namespace barFeatures {
  export type HangingEntry = Omit<Cycle, "exit"> & Pull & Pick<AutoMovieMotionHumanBar.IPullUp, "grip" | "width">;
  export type GymBar = Extract<AutoMovieArchetypePullUpBar.IParams, { kind: "gym" }>;

  export function pullUpBar(gym?: GymBar): IAutoMovieMotionPerformance.IProp {
    return AutoMovieMotionHumanObject.prop({
      id: SUBJECT,
      location: here(),
      subject: AutoMovieArchetypePullUpBar.create(gym ?? DEFAULT_GYM_BAR),
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
      fixed: true,
    });
  }
}

const DEFAULT_GYM_BAR: barFeatures.GymBar = {
  location: here(),
  kind: "gym",
  height: 2.07,
  length: 1.15,
  diameter: 0.031,
  upright: 0.03,
  mass: 27.5,
};

/** The same bar as far over the smallest woman as the other is over the average man. */
const SMALL_GYM_BAR: barFeatures.GymBar = { ...DEFAULT_GYM_BAR, height: 1.75 };

const DEFAULT_PARALLEL: NonNullable<IBarStage["parallel"]> = {
  location: here(),
  kind: "dipStation",
  spacing: 0.55,
  upright: 0.025,
  mass: 30,
  height: 1.05,
  diameter: 0.04,
  length: 0.6,
  posts: 0.4,
  seed: 1,
};

const DEFAULT_CYCLE: Cycle = {
  mount: { reach: 0.4, lift: 0.3, shrug: 0.8 },
  out: 0.8,
  back: 0.7,
  exit: { land: 0.4, release: 0.3, shrug: 0.8 },
};

const DEFAULT_PULL: Cycle & Pull = { ...DEFAULT_CYCLE, ...AutoMovieMotionHumanBar.PULLS.overhand };

const DEFAULT_UNDERHAND_PULL: Cycle & Pull = { ...DEFAULT_CYCLE, ...AutoMovieMotionHumanBar.PULLS.underhand };

const DEFAULT_STAY: barFeatures.HangingEntry = {
  grip: "overhand",
  width: 0.6,
  mount: { reach: 0.4, lift: 0.3, shrug: 0.8 },
  out: 0.8,
  back: 0.7,
  ...AutoMovieMotionHumanBar.PULLS.overhand,
};

const DEFAULT_HANGING_KNEE: Cycle & { knee: number } = {
  ...DEFAULT_CYCLE,
  knee: 90,
};

const DEFAULT_DIP: Cycle & { pitch: number } = {
  ...DEFAULT_CYCLE,
  pitch: 15,
};

const DEFAULT_SUPPORTED_KNEE: Cycle & { knee: number } = {
  ...DEFAULT_CYCLE,
  knee: 90,
};
