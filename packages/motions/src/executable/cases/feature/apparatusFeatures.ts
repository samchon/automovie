import {
  AutoMovieArchetypeStillRings,
} from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { AutoMovieHumanSide, IAutoMovieVector3 } from "@automovie/interface";

import { sided } from "../../../internal/social-act/sided";
import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanBar } from "../../../templates/activity/exercise/AutoMovieMotionHumanBar";
import { AutoMovieMotionHumanApparatus } from "../../../templates/activity/exercise/AutoMovieMotionHumanApparatus";
import { AutoMovieMotionHumanWorkout } from "../../../templates/activity/exercise/AutoMovieMotionHumanWorkout";
import { barFeatures } from "./barFeatures";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

interface IStage {
  gym?: barFeatures.GymBar;
  entry?: barFeatures.HangingEntry;
  rings?: AutoMovieArchetypeStillRings.IParams & { seed?: number };
}

/**
 * Gymnastics on a fixed bar. A hold takes the bar with both hands at the
 * supported instant and keeps them there to its end, hanging. A swing from the
 * hang keeps both grips, crosses the bottom in turn, and the wider the
 * amplitude the farther the body goes from the bar's plumb line.
 */
export function apparatusFeatures(stage: IStage = {}): readonly IMotionFeatureCase[] {
  return [
    {
      name: "apparatus-hold-bar",
      location: here(),
      performers: [PERFORMER],
      get props() { return [barFeatures.pullUpBar(stage.gym)]; },
      get composition() {
        return hung(stage).play({
          id: "hold",
          location: here(),
          ...AutoMovieMotionHumanApparatus.hold({
            apparatus: "bar",
            left: BAR,
            right: BAR,
            approach: 0.8,
            hold: 2,
          }),
        });
      },
      promises: [
        { type: "order", instants: ["supported", "held"] },
        { type: "last", from: "supported", to: "held", minimum: 2 },
        ...grips("supported", "held"),
        ...hanging("supported", "held"),
        { type: "end", base: "hanging" },
      ],
    },
    {
      name: "apparatus-ring-hang",
      location: here(),
      performers: [PERFORMER],
      get placement() { return rings(stage.rings); },
      get composition() {
        return AutoMovieMotionHumanChain.subject("a").play({
          id: "hangRings",
          location: here(),
          ...AutoMovieMotionHumanWorkout.hangRings({
            left: { type: "site", entity: "rings", site: "leftGrip" },
            right: { type: "site", entity: "rings", site: "rightGrip" },
            approach: 0.8,
            hold: 2,
          }),
        });
      },
      promises: [
        { type: "order", instants: ["supported", "held"] },
        {
          type: "last",
          from: "supported",
          to: "held",
          minimum: 2 - AutoMovieGeometryFilmToleranceOperations.FILM_RIGID,
        },
        ...SIDES.map((side): IMotionFeaturePromise => ({
          type: "meet", a: { type: "socket", socket: sided("grip", side) },
          b: { type: "site", prop: "rings", site: `${side}Grip` }, during: { type: "between", from: "supported", to: "held" },
        })),
        ...hanging("supported", "held"),
        { type: "end", base: "hanging" },
      ],
    },
    {
      name: "apparatus-dead-hang",
      location: here(),
      performers: [PERFORMER],
      get props() { return [barFeatures.pullUpBar(stage.gym)]; },
      get composition() {
        return hung(stage).play({
          id: "deadHang",
          location: here(),
          ...AutoMovieMotionHumanWorkout.deadHang({ left: BAR, right: BAR, approach: 0.8, hold: 2 }),
        });
      },
      promises: [
        { type: "order", instants: [deadHang("supported"), deadHang("held")] },
        {
          type: "last",
          from: deadHang("supported"),
          to: deadHang("held"),
          minimum: 2,
        },
        ...grips(deadHang("supported"), deadHang("held")),
        ...hanging(deadHang("supported"), deadHang("held")),
        { type: "end", base: "hanging" },
      ],
    },
    ...([20, 60] as const).map(
      (amplitude): IMotionFeatureCase => ({
        name: `apparatus-swing-${amplitude}`,
        location: here(),
        performers: [PERFORMER],
        get props() { return [barFeatures.pullUpBar(stage.gym)]; },
        get composition() {
          return hung(stage).play({
            id: "swing",
            location: here(),
            ...AutoMovieMotionHumanApparatus.swing({
              grips: [
                { side: "left", target: BAR },
                { side: "right", target: BAR },
              ],
              amplitude,
              seconds: 4,
            }),
          });
        },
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
function rings(input: IStage["rings"]): NonNullable<IMotionFeatureCase["placement"]> {
  const { seed, ...params } = input ?? DEFAULT_RINGS;
  const model = AutoMovieArchetypeStillRings.create(params, seed);
  return {
    model, site: "leftGrip",
    place: ({ y }) => ({
      props: [AutoMovieMotionHumanObject.prop({
        id: "rings",
        location: here(),
        subject: model,
        frame: { position: { x: 0, y: 2.1 - y, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
        fixed: true,
      })],
    }),
  };
}

/** An instant of the dead hang, apart from the pull-up that led into it. */
function deadHang(event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", action: "deadHang", event };
}

/** The whole body hangs plumb from straight arms, both feet off the floor. */
function hanging(from: IMotionFeatureCase.Instant, to: IMotionFeatureCase.Instant): readonly IMotionFeaturePromise[] {
  const during: IMotionFeatureCase.Span = { type: "between", from, to };
  return [
    { type: "height", bones: ["leftFoot", "rightFoot"], during, minimum: 0 },
    {
      type: "past", as: "share", point: { type: "joint", bone: "neck" }, of: { type: "joint", bone: "hips" },
      along: UP, during, minimum: 0.95,
    },
    ...SIDES.flatMap((side): IMotionFeaturePromise[] => [
      {
        type: "past", point: { type: "region", region: sided("palm", side) }, of: { type: "region", region: "crown" },
        along: UP, during, minimum: 0.1,
      },
      { type: "bend", bone: `${side}LowerArm`, axis: "flexion", during, minimum: -5, maximum: 20 },
    ]),
  ];
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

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
function hung(stage: IStage) {
  return AutoMovieMotionHumanChain.subject("a").play({
    id: "takeBar",
    location: here(),
    ...AutoMovieMotionHumanBar.pullUp({ ...(stage.entry ?? DEFAULT_ENTRY), bar: BAR, count: 1 }),
  });
}

/** The bar prop's subject. */
const SUBJECT: string = "apparatus";

const BAR = { type: "site", entity: SUBJECT, site: "bar" } as const;

const PERFORMER: IMotionFeatureCase.IPerformer = {
  subject: "a",
  body: "m-average",
};

const DEFAULT_RINGS: NonNullable<IStage["rings"]> = {
  location: here(),
  mass: 147,
  ringMass: 0.3,
  strapMass: 0.15,
  cableMass: 0.3,
  seed: 1,
};

const DEFAULT_ENTRY: barFeatures.HangingEntry = {
  grip: "overhand",
  width: 0.6,
  mount: { reach: 0.4, lift: 0.3, elevation: 20 },
  out: 0.8,
  back: 0.7,
  shoulder: 135,
  elbow: 110,
  spread: 45,
};
