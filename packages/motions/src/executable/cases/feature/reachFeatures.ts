import { AutoMovieArchetypeBox } from "@automovie/archetypes";
import type {
  IAutoMovieMotionPerformance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";

import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

interface IReachStage {
  box?: Omit<AutoMovieArchetypeBox.IParams, "location" | "sideHandles"> & { seed?: number };
}

/**
 * A hand sent to a low place keeps both feet where they stand and lowers the
 * body to it, so the grip meets the handle; a place beyond the body's reach is
 * refused with the axis that names it.
 */
export function reachFeatures(stage: IReachStage = {}): readonly IMotionFeatureCase[] {
  return [
    ...BODIES.map(
      (body): IMotionFeatureCase => ({
        name: `reach-low-${body}`,
        location: { file: "packages/motions/src/executable/cases/feature/reachFeatures.ts", line: 26, column: 9 },
        performers: [{ subject: "a", body }],
        get props() { return [crate(LOW, stage.box)]; },
        composition: takeByHandle(),
        promises: [
          {
            type: "meet",
            a: { type: "site", prop: "load", site: "right" },
            b: { type: "socket", subject: "a", socket: "gripRight" },
            during: { type: "at", instants: [{ type: "film", bound: "end" }] },
          },
          {
            type: "contact",
            part: "rightHand",
            kind: "grip",
            with: "load",
            open: true,
            during: { type: "at", instants: [{ type: "film", bound: "end" }] },
          },
          // The handle lies below a hand hanging at the side, so the pelvis ends
          // lower than it began, by more than the measuring tolerance.
          {
            type: "travel",
            point: { type: "joint", subject: "a", bone: "hips" },
            from: { type: "film", bound: "start" },
            to: { type: "film", bound: "end" },
            measure: "height",
            maximum: -AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
          },
          // Both feet stay where they stood, from the first second to the last.
          ...(["leftFoot", "rightFoot"] as const).map(
            (bone): IMotionFeaturePromise => ({
              type: "travel",
              point: { type: "joint", subject: "a", bone },
              from: { type: "film", bound: "start" },
              to: { type: "film", bound: "end" },
              measure: "floor",
              maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
            }),
          ),
        ],
      }),
    ),
    {
      // The index finger is raised toward a mark ahead and above the shoulder
      // and the arm comes back to where it entered.
      name: "reach-point-at",
      location: { file: "packages/motions/src/executable/cases/feature/reachFeatures.ts", line: 73, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "pointAt",
        location: { file: "packages/motions/src/executable/cases/feature/reachFeatures.ts", line: 77, column: 9 },
        ...AutoMovieMotionHumanEveryday.pointAt({
          side: "right",
          target: { type: "world", transform: { position: AHEAD, rotation: IDENTITY } },
          approach: 0.6,
          recovery: 0.4,
        }),
      }),
      promises: [
        {
          type: "order",
          instants: [
            { type: "event", subject: "a", event: "point", action: "pointAt" },
            { type: "event", subject: "a", event: "relax", action: "pointAt" },
          ],
        },
        {
          type: "travel",
          point: { type: "region", subject: "a", region: "indexTipRight" },
          from: { type: "film", bound: "start" },
          to: { type: "event", subject: "a", event: "point", action: "pointAt" },
          measure: "distance",
          minimum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        },
        {
          type: "travel",
          point: { type: "region", subject: "a", region: "indexTipRight" },
          from: { type: "film", bound: "start" },
          to: { type: "film", bound: "end" },
          measure: "distance",
          maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        },
      ],
    },
    {
      // A mark behind the shoulder cannot be pointed at over it.
      name: "reach-point-behind-the-shoulder",
      location: { file: "packages/motions/src/executable/cases/feature/reachFeatures.ts", line: 114, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "pointAt",
        location: { file: "packages/motions/src/executable/cases/feature/reachFeatures.ts", line: 118, column: 9 },
        ...AutoMovieMotionHumanEveryday.pointAt({
          side: "right",
          target: { type: "world", transform: { position: BEHIND, rotation: IDENTITY } },
          approach: 0.6,
          recovery: 0.4,
        }),
      }),
      promises: [{ type: "refuse", axis: "operands[0].props.target" }],
    },
    {
      name: "reach-beyond-the-arm",
      location: { file: "packages/motions/src/executable/cases/feature/reachFeatures.ts", line: 130, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get props() { return [crate(FAR, stage.box)]; },
      composition: takeByHandle(),
      promises: [{ type: "refuse", axis: "groups[0][0].props.leans[0].goal.target" }],
    },
  ];
}

/** Stand, then take the crate by its right handle without lifting it. */
function takeByHandle(): IMotionFeatureCase["composition"] {
  return AutoMovieMotionHumanChain.subject("a")
    .play({
      id: "stand",
      location: { file: "packages/motions/src/executable/cases/feature/reachFeatures.ts", line: 144, column: 7 },
      ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
    })
    .play({
      id: "pickUp",
      location: { file: "packages/motions/src/executable/cases/feature/reachFeatures.ts", line: 149, column: 7 },
      ...AutoMovieMotionHumanHandling.pickUp({ prop: "load", handle: "right", hand: "right", lift: 0, reach: 0.4, gripClosed: 0 }),
    });
}

/** An empty carton with two side handles on the floor at a place. */
function crate(at: IAutoMovieVector3, spec?: IReachStage["box"]): IAutoMovieMotionPerformance.IProp {
  const { seed, ...box } = spec ?? DEFAULT_BOX;
  return AutoMovieMotionHumanObject.prop({
    id: "load",
    location: { file: "packages/motions/src/executable/cases/feature/reachFeatures.ts", line: 159, column: 5 },
    subject: AutoMovieArchetypeBox.create({
        ...box,
        location: { file: "packages/motions/src/executable/cases/feature/reachFeatures.ts", line: 161, column: 9 },
        sideHandles: true,
      }, seed),
    frame: { position: at, rotation: AutoMovieGeometryQuaternion.identity() },
  });
}

/** A mark ahead of the right shoulder, above it and to its side. */
const AHEAD: IAutoMovieVector3 = { x: -0.2, y: 1.35, z: 1.2 };

/** A mark behind the person, at shoulder height. */
const BEHIND: IAutoMovieVector3 = { x: 0, y: 1.3, z: -0.5 };

/** No turn. */
const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

/** The small, the average and the tall person of the body sweep. */
const BODIES: readonly string[] = ["f-small", "m-average", "m-tall"];

/** The crate stands on the floor, a stride to the front and to the side. */
const LOW: IAutoMovieVector3 = { x: -0.2, y: 0, z: 0.35 };

/** The crate stands three metres away, past any stride the stance allows. */
const FAR: IAutoMovieVector3 = { x: -0.2, y: 0, z: 3 };

/** Synthetic authored carton dimensions and mass for reach-low cases. */
const DEFAULT_BOX: NonNullable<IReachStage["box"]> = {
  width: 0.3,
  depth: 0.28,
  height: 0.2,
  mass: 0.6,
  seed: 1,
};
