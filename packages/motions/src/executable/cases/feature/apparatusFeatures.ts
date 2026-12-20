import {
  AutoMovieArchetypePullUpBar,
  AutoMovieArchetypeStillRings,
} from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieMotionPerformance } from "@automovie/interface";

import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanBar } from "../../../templates/activity/exercise/AutoMovieMotionHumanBar";
import { AutoMovieMotionHumanApparatus } from "../../../templates/activity/exercise/AutoMovieMotionHumanApparatus";
import { AutoMovieMotionHumanWorkout } from "../../../templates/activity/exercise/AutoMovieMotionHumanWorkout";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * Gymnastics on a fixed bar. A hold takes the bar with both hands at the
 * supported instant and keeps them there to its end, hanging. A swing from the
 * hang keeps both grips, crosses the bottom in turn, and the wider the
 * amplitude the farther the body goes from the bar's plumb line.
 */
export function apparatusFeatures(): readonly IMotionFeatureCase[] {
  return [
    {
      name: "apparatus-hold-bar",
      location: { file: "packages/motions/src/executable/cases/feature/apparatusFeatures.ts", line: 27, column: 7 },
      performers: [PERFORMER],
      props: [bar()],
      composition: hung().play({
        id: "hold",
        location: { file: "packages/motions/src/executable/cases/feature/apparatusFeatures.ts", line: 32, column: 9 },
        ...AutoMovieMotionHumanApparatus.hold({
          apparatus: "bar",
          left: BAR,
          right: BAR,
          approach: 0.8,
          hold: 2,
        }),
      }),
      promises: [
        { type: "order", instants: ["supported", "held"] },
        { type: "last", from: "supported", to: "held", minimum: 2 },
        ...grips("supported", "held"),
        { type: "end", base: "hanging" },
      ],
    },
    {
      name: "apparatus-ring-hang",
      location: { file: "packages/motions/src/executable/cases/feature/apparatusFeatures.ts", line: 50, column: 7 },
      performers: [PERFORMER],
      props: [rings()],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "hangRings",
        location: { file: "packages/motions/src/executable/cases/feature/apparatusFeatures.ts", line: 55, column: 9 },
        ...AutoMovieMotionHumanWorkout.hangRings({
          left: { type: "site", entity: "rings", site: "leftGrip" },
          right: { type: "site", entity: "rings", site: "rightGrip" },
          approach: 0.8,
          hold: 2,
        }),
      }),
      promises: [
        { type: "order", instants: ["supported", "held"] },
        {
          type: "last",
          from: "supported",
          to: "held",
          minimum: 2 - AutoMovieGeometryFilmToleranceOperations.FILM_RIGID,
        },
        ...(["leftHand", "rightHand"] as const).map(
          (part): IMotionFeaturePromise => ({
            type: "contact",
            part,
            kind: "grip",
            with: "rings",
            open: true,
            during: { type: "between", from: "supported", to: "held" },
          }),
        ),
        { type: "end", base: "hanging" },
      ],
    },
    {
      name: "apparatus-dead-hang",
      location: { file: "packages/motions/src/executable/cases/feature/apparatusFeatures.ts", line: 86, column: 7 },
      performers: [PERFORMER],
      props: [bar()],
      composition: hung().play({
        id: "deadHang",
        location: { file: "packages/motions/src/executable/cases/feature/apparatusFeatures.ts", line: 91, column: 9 },
        ...AutoMovieMotionHumanWorkout.deadHang({ left: BAR, right: BAR, approach: 0.8, hold: 2 }),
      }),
      promises: [
        { type: "order", instants: [deadHang("supported"), deadHang("held")] },
        {
          type: "last",
          from: deadHang("supported"),
          to: deadHang("held"),
          minimum: 2,
        },
        ...grips(deadHang("supported"), deadHang("held")),
        { type: "end", base: "hanging" },
      ],
    },
    ...([20, 60] as const).map(
      (amplitude): IMotionFeatureCase => ({
        name: `apparatus-swing-${amplitude}`,
        location: { file: "packages/motions/src/executable/cases/feature/apparatusFeatures.ts", line: 109, column: 9 },
        performers: [PERFORMER],
        props: [bar()],
        composition: hung().play({
          id: "swing",
          location: { file: "packages/motions/src/executable/cases/feature/apparatusFeatures.ts", line: 114, column: 11 },
          ...AutoMovieMotionHumanApparatus.swing({
            grips: [
              { side: "left", target: BAR },
              { side: "right", target: BAR },
            ],
            amplitude,
            seconds: 4,
          }),
        }),
        promises: [
          { type: "order", instants: ["bottom1", "bottom2"] },
          // The swing starts at its turning point, away from the plumb line.
          {
            type: "travel",
            point: { type: "joint", bone: "hips" },
            from: { type: "film", bound: "start" },
            to: "bottom1",
            measure: "floor",
            minimum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
          },
          ...grips(
            { type: "film", bound: "start" },
            { type: "film", bound: "end" },
          ),
          { type: "end", base: "hanging" },
        ],
      }),
    ),
  ];
}

/** Still rings staged with their grips 2.1 m up, within overhead reach. */
function rings(): IAutoMovieMotionPerformance.IProp {
  const model = requireArchetypeFixture(AutoMovieArchetypeStillRings.create());
  return AutoMovieMotionHumanObject.prop({
    id: "rings",
    location: { file: "packages/motions/src/executable/cases/feature/apparatusFeatures.ts", line: 151, column: 5 },
    subject: model,
    frame: { position: {
      x: 0,
      y: 2.1 - model.affordance("leftGrip").frame.translation.y,
      z: 0,
    }, rotation: AutoMovieGeometryQuaternion.identity() },
    fixed: true,
  });
}

/** An instant of the dead hang, apart from the pull-up that led into it. */
function deadHang(event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", action: "deadHang", event };
}

/** Both hands grip the bar from one instant to another. */
function grips(
  from: IMotionFeatureCase.Instant,
  to: IMotionFeatureCase.Instant,
): IMotionFeaturePromise[] {
  return (["leftHand", "rightHand"] as const).map(
    (part): IMotionFeaturePromise => ({
      type: "contact",
      part,
      kind: "grip",
      with: SUBJECT,
      open: true,
      during: { type: "between", from, to },
    }),
  );
}

/** The performer takes the bar and stays hanging from it. */
function hung() {
  return AutoMovieMotionHumanChain.subject("a").play({
    id: "takeBar",
    location: { file: "packages/motions/src/executable/cases/feature/apparatusFeatures.ts", line: 188, column: 5 },
    ...AutoMovieMotionHumanBar.pullUp({ bar: BAR, count: 1, stay: true }),
  });
}

function bar(): IAutoMovieMotionPerformance.IProp {
  return AutoMovieMotionHumanObject.prop({
    id: SUBJECT,
    location: { file: "packages/motions/src/executable/cases/feature/apparatusFeatures.ts", line: 196, column: 5 },
    subject: requireArchetypeFixture(AutoMovieArchetypePullUpBar.create({ kind: "gym" })),
    frame: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
    fixed: true,
  });
}

/** The bar prop's subject. */
const SUBJECT: string = "apparatus";

const BAR = { type: "site", entity: SUBJECT, site: "bar" } as const;

const PERFORMER: IMotionFeatureCase.IPerformer = {
  subject: "a",
  body: "m-average",
};
