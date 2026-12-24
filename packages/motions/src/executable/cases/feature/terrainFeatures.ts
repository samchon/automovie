import { AutoMovieArchetypeStairs } from "@automovie/archetypes";
import type {
  IAutoMovieMotionHumanClimbStairs,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryFilmToleranceOperations as Tolerance } from "@automovie/geometry";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanTerrain } from "../../../templates/locomotion/terrain/AutoMovieMotionHumanTerrain";
import { actPromises as See } from "../internal/actPromises";
import { gaitPromises } from "../internal/gaitPromises";
import { socialActCase } from "../internal/socialActCase";
import { need } from "./need";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

interface ITerrainStage {
  stairs?: IAutoMovieMotionHumanClimbStairs.ISteps;
  allFours?: {
    standingDuration: number;
    allFoursDuration: number;
    bear: number;
  };
}

/**
 * Ground that is not a plain level floor: water and sand slow a walk that ends on
 * the point it was sent to, and a flight of stairs carries the body from tread to
 * tread onto its last one.
 */
export function terrainFeatures(stage: ITerrainStage = {}): readonly IMotionFeatureCase[] {
  return [
    ...(
      [
        ["firm", undefined],
        ["water", [{ type: "water", depth: 0.2 }]],
        ["sand", [{ type: "sand", depth: 0.05 }]],
        // A gale from straight ahead, metres a second.
        ["wind", [{ type: "wind", velocity: { x: 0, y: 0, z: -18 } }]],
      ] as const
    ).map(
      // The same person walks the same way on each, and only firm ground lets them go at full pace.
      ([label, medium]): IMotionFeatureCase => ({
        name: `terrain-medium-walk-${label}`,
        location: here(),
        performers: [{ subject: "a", body: "m-average" }],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          id: "mediumWalk",
          location: here(),
          ...AutoMovieMotionHumanTerrain.mediumWalk(medium === undefined ? { to: AHEAD } : { to: AHEAD, medium }),
        }),
        promises: [
          {
            type: "meet",
            a: { type: "joint", bone: "hips" },
            b: { type: "world", point: AHEAD },
            during: { type: "at", instants: ["arrived"] },
            on: "floor",
          },
          (medium === undefined ? gaitPromises.cruises : gaitPromises.lags)(
            { at: (event) => event === "arrive" ? "arrived" : event, along: { x: 0, y: 0, z: 1 } }, gaitPromises.SPEED.normal, 0.5,
          ),
          ...(label === "wind" ? [
            See.leansTo("a", { x: 0, y: 0, z: 1 }, { type: "at", instants: [
              { type: "share", from: { type: "film", bound: "start" }, to: "arrived", share: 0.5 },
            ] }),
          ] : []),
          { type: "end", base: "standing" },
        ],
      }),
    ),
    ...(
      // One foot goes to each tread and the last one follows, or both feet go to each.
      [
        ["up", { count: TREADS, direction: "up" }, TREADS + 1],
        ["down", { count: TREADS, direction: "down" }, TREADS + 1],
        ["up-step-by-step", { count: TREADS, direction: "up", pattern: "stepByStep" }, 2 * TREADS],
        ["up-left-first", { count: TREADS, direction: "up", lead: "left" }, TREADS + 1],
        ["up-rail", { count: TREADS, direction: "up", on: "stairs", rail: { hand: "left", point: "leftRail" } }, TREADS + 1],
      ] as const
    ).map(
      ([label, params, contacts]): IMotionFeatureCase => ({
        name: `terrain-climb-stairs-${label}`,
        location: here(),
        performers: [{ subject: "a", body: "m-average" }],
        ...("rail" in params ? { props: [FLIGHT] } : {}),
        get composition() {
          return AutoMovieMotionHumanChain.subject("a").play({
            id: "climbStairs",
            location: here(),
            ...AutoMovieMotionHumanTerrain.climbStairs({
              riser: RISER, tread: TREAD, ...params,
              steps: need(stage.stairs, "Stair climbing needs step period, swing, settle, clearance and edge setback."),
            }),
          });
        },
        promises: [
          {
            type: "order",
            instants: [
              ...Array.from({ length: contacts }, (_, i) => [`toeOff${i + 1}`, `treadContact${i + 1}`]).flat(), "end",
            ],
          },
          // The flight takes the body as high or as low as its risers do.
          {
            type: "travel", measure: "height", point: { type: "joint", bone: "hips" },
            from: { type: "film", bound: "start" }, to: { type: "film", bound: "end" },
            minimum: (params.direction === "up" ? 1 : -1) * TREADS * RISER - Tolerance.FILM_SITE,
            maximum: (params.direction === "up" ? 1 : -1) * TREADS * RISER + Tolerance.FILM_SITE,
          },
          // The first foot is on the first tread while the other still stands on the floor.
          {
            type: "travel", measure: "height",
            point: { type: "region", region: "lead" in params ? "soleLeft" : "soleRight" },
            from: { type: "film", bound: "start" }, to: "treadContact1",
            minimum: (params.direction === "up" ? 1 : -1) * RISER - Tolerance.FILM_SITE,
            maximum: (params.direction === "up" ? 1 : -1) * RISER + Tolerance.FILM_SITE,
          },
          ...("rail" in params ? [
            {
              type: "contact", part: "leftHand", with: "stairs", open: true,
              during: { type: "between", from: "treadContact1", to: `treadContact${TREADS}` },
            } as const,
            // It slides along the bar beside the body.
            {
              type: "travel", point: { type: "region", region: "palmLeft" }, measure: "height",
              from: "treadContact1", to: `treadContact${TREADS}`, minimum: (TREADS - 2) * RISER,
            } as const,
          ] : []),
          ...(["leftFoot", "rightFoot"] as const).map(
            (part): IMotionFeaturePromise => ({
              type: "contact",
              part,
              kind: "plant",
              open: true,
              during: { type: "at", instants: ["arrived"] },
            }),
          ),
          { type: "end", base: "standing" },
        ],
      }),
    ),
    ...(
      [
        ["level", false],
        ["glide", true],
      ] as const
    ).map(
      ([label, slide]): IMotionFeatureCase => ({
        name: `terrain-traverse-${label}`,
        location: here(),
        performers: [{ subject: "a", body: "m-average" }],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          id: "traverse",
          location: here(),
          ...AutoMovieMotionHumanTerrain.traverse({
            steps: [
              step("left", 0.4, 0.6),
              step("right", 0.8, 0.6),
              { ...step("left", 1.2, 0.6), slide },
            ],
            lift: LIFT,
            settle: 0.5,
          }),
        }),
        promises: [
          { type: "order", instants: ["footfall1", "footfall2", "arrived"] },
          // Each sole comes down on its place, and the body goes on with the last one.
          See.meets(["a", "soleLeft"], See.world(0.1, 0, 0.4), { type: "at", instants: ["footfall1"] }),
          See.meets(["a", "soleRight"], See.world(-0.1, 0, 0.8), { type: "at", instants: ["footfall2"] }),
          See.meets(["a", "soleLeft"], See.world(0.1, 0, 1.2), { type: "at", instants: ["arrived"] }),
          {
            type: "travel",
            point: { type: "joint", bone: "hips" },
            from: "footfall1",
            to: "arrived",
            along: { x: 0, y: 0, z: 1 },
            minimum: 0.4,
          },
          // A sliding foot bears all the way, and a stepping one is at its lift halfway.
          ...(slide ? [
            {
              type: "height", bones: ["leftFoot"], maximum: Tolerance.FILM_SITE,
              during: { type: "between", from: "footfall2", to: "arrived" },
            },
            {
              type: "contact", part: "leftFoot", open: true, during: { type: "between", from: "footfall2", to: "arrived" },
            },
          ] as const : [{
            type: "height", bones: ["leftFoot"], minimum: LIFT - Tolerance.FILM_SITE, maximum: LIFT + Tolerance.FILM_SITE,
            during: { type: "at", instants: [{ type: "share", from: "footfall2", to: "arrived", share: 0.5 }] },
          }] as const),
          ...(["leftFoot", "rightFoot"] as const).map(
            (part): IMotionFeaturePromise => ({
              type: "contact",
              part,
              kind: "plant",
              open: true,
              during: { type: "at", instants: ["arrived"] },
            }),
          ),
          { type: "end", base: "standing" },
        ],
      }),
    ),
    {
      // The body is carried from standing onto hands and knees: the hands and
      // knees bear where the second stance holds, and the feet bear no more.
      name: "terrain-support-all-fours",
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      get composition() {
        const spec = need(
          stage.allFours,
          "Support transfer to all fours needs stance durations and bear transfer timing.",
        );
        return AutoMovieMotionHumanChain.subject("a").play({
          id: "support",
          location: here(),
          ...AutoMovieMotionHumanTerrain.support({
            stances: [
              {
                contacts: [
                  { part: "leftFoot", kind: "bear" },
                  { part: "rightFoot", kind: "bear" },
                ],
                duration: spec.standingDuration,
                event: "standing",
              },
              {
                contacts: [
                  { part: "leftHand", kind: "bear" },
                  { part: "rightHand", kind: "bear" },
                  { part: "leftKnee", kind: "bear" },
                  { part: "rightKnee", kind: "bear" },
                ],
                duration: spec.allFoursDuration,
                bear: spec.bear,
                event: "allFours",
              },
            ],
          }),
        });
      },
      promises: [
        { type: "order", instants: ["standing", "allFours"] },
        // A knee bears through its lower leg.
        ...(["leftHand", "rightHand", "leftLowerLeg", "rightLowerLeg"] as const).map(
          (part): IMotionFeaturePromise => ({
            type: "contact",
            part,
            open: true,
            during: { type: "at", instants: ["allFours"] },
          }),
        ),
        ...(["leftFoot", "rightFoot"] as const).map(
          (part): IMotionFeaturePromise => ({
            type: "contact",
            part,
            open: false,
            during: { type: "at", instants: ["allFours"] },
          }),
        ),
      ],
    },
  ];
}

/** One footfall of a level traverse, `z` metres ahead of the origin. */
function step(
  side: "left" | "right",
  z: number,
  seconds: number,
): AutoMovieMotionHumanTerrain.ITraverseStep & { slide?: boolean } {
  return {
    side,
    seconds,
    target: {
      type: "world",
      transform: {
        position: { x: side === "left" ? 0.1 : -0.1, y: 0, z },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    },
  };
}

/** The treads of each flight, and the metres of one. */
const TREADS: number = 4;
const RISER: number = 0.17;
const TREAD: number = 0.28;

/** The flight whose rail is held. */
const FLIGHT = socialActCase.fixture("stairs", AutoMovieArchetypeStairs.create({
  location: here(), id: "stairs", steps: TREADS, tread: TREAD, riser: RISER, mass: 40, rail: "both", occupancy: "under50",
}, 1), socialActCase.at(0, 0, 0.2));

/** Metres a foot is lifted in a step of the traverse. */
const LIFT = 0.06;

/** The floor point the medium walks go to, 4 m ahead of the origin. */
const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 4 };
