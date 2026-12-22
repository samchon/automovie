import { AutoMovieArchetypeStageJacket } from "@automovie/archetypes";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";

import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanGrooming } from "../../../primitives/human/authoring/grooming/AutoMovieMotionHumanGrooming";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanWardrobe } from "../../../templates/everyday/dressing/AutoMovieMotionHumanWardrobe";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * Casual self-touch: curved fingers sweep from the temple along the side of
 * the head to the ear, and a precision grip pinches a worn jacket's collar
 * edge and draws it toward the chest.
 */
export function groomingFeatures(): readonly IMotionFeatureCase[] {
  const performer: IMotionFeatureCase.IPerformer = { subject: "a", body: "m-average" };
  return [
    hairTuck(performer),
    garmentPinch(performer),
  ];
}

/** The jacket's worn seat on the chest link, shared by donning and the draw. */
const WornPlace = {
  type: "offset",
  of: { type: "link", link: "chest" },
  transform: {
    position: { x: 0, y: 0.16, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
} as const satisfies IAutoMovieMotionFrameTarget;

/** A fingertip sweep from the temple along the head side to the ear. */
function hairTuck(performer: IMotionFeatureCase.IPerformer): IMotionFeatureCase {
  const phases: IAutoMovieMotionHumanPhases.IPhase[] = [
    { name: "approach", length: 0.4, fixed: true, event: false },
    { name: "temple", length: 0.2, fixed: true },
    { name: "along", length: 0.8, fixed: true },
    { name: "towardEar", length: 0.15, fixed: true },
    { name: "ear", length: 0.2, fixed: true },
    { name: "relax", length: 0.4, fixed: true },
  ];
  const parts: IAutoMovieMotionHumanOperand[] = [
    AutoMovieMotionHumanGrooming.fingers<string>({
      side: "right", shape: "point", curl: 25, start: "approach", end: "relax",
    }),
    AutoMovieMotionHumanGrooming.head<string>({
      side: "right", region: "templeRight", contact: "touch",
      start: "temple", end: "along",
    }),
    AutoMovieMotionHumanGrooming.sweep<string>({
      effector: { type: "hand", side: "right", surface: "indexTip" },
      frame: {
        type: "proportional",
        of: { type: "site", site: "templeRight" },
        axes: "heading",
      },
      path: {
        type: "polyline",
        points: [
          { x: 0, y: 0, z: 0 },
          { x: -0.02, y: -0.01, z: -0.03 },
        ],
      },
      touch: ["along", "towardEar"],
      start: "along",
      end: "towardEar",
    }),
    AutoMovieMotionHumanGrooming.head<string>({
      side: "right", region: "earRight", contact: "touch",
      start: "ear", end: "relax",
    }),
  ];
  const at = (event: string): IMotionFeatureCase.IEvent => ({
    type: "event", subject: "a", event, action: "hairTuck",
  });
  return {
    name: "grooming-hair-tuck",
    location: { file: "packages/motions/src/executable/cases/feature/groomingFeatures.ts", line: 28, column: 5 },
    performers: [performer],
    composition: AutoMovieMotionHumanChain.subject("a")
      .play({
        id: "stand",
        location: { file: "packages/motions/src/executable/cases/feature/groomingFeatures.ts", line: 78, column: 9 },
        ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
      })
      .play({
        id: "hairTuck",
        location: { file: "packages/motions/src/executable/cases/feature/groomingFeatures.ts", line: 84, column: 9 },
        name: "hairTuck",
        law: {
          type: "human", timing: { type: "input" },
          base: { type: "entered", props: {} },
          parts: [{ type: "inputs", name: "work", over: ["base"] }],
          policy: { decisive: "ear" },
        },
        binding: {
          timing: { phases, names: { end: "relax" } },
          groups: { work: parts },
        },
      }),
    promises: [
      {
        type: "order",
        instants: [at("temple"), at("ear")],
      },
      {
        type: "meet",
        a: { type: "region", subject: "a", region: "indexTipRight" },
        b: { type: "region", subject: "a", region: "templeRight" },
        during: { type: "at", instants: [at("temple")] },
      },
      {
        type: "meet",
        a: { type: "region", subject: "a", region: "indexTipRight" },
        b: { type: "region", subject: "a", region: "earRight" },
        during: { type: "at", instants: [at("ear")] },
      },
    ],
  };
}

/** The fingertips pinch a worn jacket's collar edge and draw it to the chest. */
function garmentPinch(performer: IMotionFeatureCase.IPerformer): IMotionFeatureCase {
  const jacket = () => AutoMovieArchetypeStageJacket.create({
    location: { file: "packages/motions/src/executable/cases/feature/groomingFeatures.ts", line: 138, column: 5 },
    id: "jacket",
    mass: 0.46,
    width: 0.39,
    depth: 0.3,
    sleeveWidth: 0.19,
    sleeveLength: 0.04,
    length: 0.48,
    zipTravel: 0.15,
  });
  const phases: IAutoMovieMotionHumanPhases.IPhase[] = [
    { name: "reach", length: 0.4, fixed: true, event: false },
    { name: "pinched", length: 0.4, fixed: true },
    { name: "pulled", length: 0.5, fixed: true },
    { name: "relax", length: 0.3, fixed: true },
  ];
  const parts: IAutoMovieMotionHumanOperand[] = [
    AutoMovieMotionHumanGrooming.pinch<string>({
      side: "right",
      target: { type: "site", entity: "jacket", site: "hold" },
      start: "reach",
      time: "pinched",
    }),
    AutoMovieMotionHumanGrooming.draw<string>({
      prop: "jacket",
      lead: "right",
      frame: WornPlace,
      path: [{
        time: "pulled",
        pose: {
          position: { x: 0.04, y: 0, z: 0 },
          rotation: AutoMovieGeometryQuaternion.identity(),
        },
      }],
    }),
  ];
  const at = (event: string): IMotionFeatureCase.IEvent => ({
    type: "event", subject: "a", event, action: "garmentPinch",
  });
  return {
    name: "grooming-garment-pinch",
    location: { file: "packages/motions/src/executable/cases/feature/groomingFeatures.ts", line: 178, column: 5 },
    performers: [performer],
    get props() {
      return [
        AutoMovieMotionHumanObject.prop({
          id: "jacket",
          location: { file: "packages/motions/src/executable/cases/feature/groomingFeatures.ts", line: 190, column: 11 },
          subject: jacket(),
          frame: {
            position: { x: 0, y: 1.06, z: 0.24 },
            rotation: AutoMovieGeometryQuaternion.identity(),
          },
        }),
      ];
    },
    composition: AutoMovieMotionHumanChain.subject("a")
      .play({
        id: "stand",
        location: { file: "packages/motions/src/executable/cases/feature/groomingFeatures.ts", line: 202, column: 9 },
        ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
      })
      .play({
        id: "pickUp",
        location: { file: "packages/motions/src/executable/cases/feature/groomingFeatures.ts", line: 207, column: 9 },
        ...AutoMovieMotionHumanHandling.pickUp({
          prop: "jacket", handle: "hold", hand: "left", lift: 0.02, reach: 0.45,
          gripClosed: 0.12, liftOff: 0.15, lifted: 0.3,
        }),
      })
      .play({
        id: "jacketOn",
        location: { file: "packages/motions/src/executable/cases/feature/groomingFeatures.ts", line: 215, column: 9 },
        ...AutoMovieMotionHumanWardrobe.jacketOn({
          prop: "jacket",
          hand: "left",
          seat: WornPlace,
          setback: 0.04,
          retreat: 0.08,
          approach: 0.5,
          recover: 0.45,
        }),
      })
      .play({
        id: "garmentPinch",
        location: { file: "packages/motions/src/executable/cases/feature/groomingFeatures.ts", line: 237, column: 9 },
        name: "garmentPinch",
        law: {
          type: "human", timing: { type: "input" },
          base: { type: "entered", props: {} },
          parts: [{ type: "inputs", name: "work", over: ["base"] }],
          policy: { decisive: "pulled" },
        },
        binding: {
          timing: { phases, names: { end: "relax" } },
          groups: { work: parts },
        },
      }),
    promises: [
      {
        type: "order",
        instants: [at("pinched"), at("pulled")],
      },
      {
        type: "contact",
        subject: "a",
        part: "rightHand",
        kind: "grip",
        with: "jacket",
        open: true,
        during: { type: "between", from: at("pinched"), to: { type: "film", bound: "end" } },
      } satisfies IMotionFeaturePromise.IContact,
      {
        type: "travel",
        point: { type: "site", prop: "jacket", site: "hold" },
        from: at("pinched"),
        to: at("pulled"),
        measure: "distance",
        minimum: 0.01,
        maximum: 0.08,
      },
    ],
  };
}
