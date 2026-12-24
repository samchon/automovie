import { AutoMovieArchetypeStageJacket } from "@automovie/archetypes";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";

import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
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
 * edge and draws it to where it is told. Each is done by two unlike people, the
 * hair by either hand and the garment either way.
 */
export function groomingFeatures(): readonly IMotionFeatureCase[] {
  return [
    hairTuck("grooming-hair-tuck", "m-average", "right"),
    hairTuck("grooming-hair-tuck-left", "f-small", "left"),
    garmentPinch("grooming-garment-pinch", "m-average", 0.04),
    garmentPinch("grooming-garment-pinch-aside", "f-small", -0.03),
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

/** A fingertip sweep of one hand from its temple along the head side to its ear. */
function hairTuck(name: string, body: string, side: AutoMovieHumanSide): IMotionFeatureCase {
  const left: boolean = side === "left";
  const temple = left ? "templeLeft" : "templeRight";
  const ear = left ? "earLeft" : "earRight";
  const tip = left ? "indexTipLeft" : "indexTipRight";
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
      side, shape: "point", curl: 25, start: "approach", end: "relax",
    }),
    AutoMovieMotionHumanGrooming.head<string>({
      side, region: temple, contact: "touch",
      start: "temple", end: "along",
    }),
    AutoMovieMotionHumanGrooming.sweep<string>({
      effector: { type: "hand", side, surface: "indexTip" },
      frame: {
        type: "proportional",
        of: { type: "site", site: temple },
        axes: "heading",
      },
      path: {
        type: "polyline",
        points: [
          { x: 0, y: 0, z: 0 },
          { x: left ? 0.02 : -0.02, y: -0.01, z: -0.03 },
        ],
      },
      touch: ["along", "towardEar"],
      start: "along",
      end: "towardEar",
    }),
    AutoMovieMotionHumanGrooming.head<string>({
      side, region: ear, contact: "touch",
      start: "ear", end: "relax",
    }),
  ];
  const at = (event: string): IMotionFeatureCase.IEvent => ({
    type: "event", subject: "a", event, action: "hairTuck",
  });
  return {
    name,
    location: here(),
    performers: [{ subject: "a", body }],
    composition: AutoMovieMotionHumanChain.subject("a")
      .play({
        id: "stand",
        location: here(),
        ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
      })
      .play({
        id: "hairTuck",
        location: here(),
        name: "hairTuck",
        law: {
          type: "human", timing: { type: "input" },
          base: { type: "entered", props: {} },
          parts: [{ type: "inputs", name: "work", over: ["base"] }],
          policy: { decisive: "ear" },
        },
        binding: {
          timing: { phases },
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
        a: { type: "region", subject: "a", region: tip },
        b: { type: "region", subject: "a", region: temple },
        during: { type: "at", instants: [at("temple")] },
      },
      {
        // The path is laid from the temple as it is held.
        type: "travel",
        point: { type: "region", subject: "a", region: tip },
        along: { x: 0, y: 0, z: -1 },
        from: at("along"),
        to: at("towardEar"),
        minimum: 0.025,
        maximum: 0.035,
      },
      {
        type: "meet",
        a: { type: "region", subject: "a", region: tip },
        b: { type: "region", subject: "a", region: ear },
        during: { type: "at", instants: [at("ear")] },
      },
      {
        // One finger points while the others lie in the palm.
        type: "bend",
        bone: left ? "leftMiddleIntermediate" : "rightMiddleIntermediate",
        axis: "flexion",
        during: { type: "between", from: at("temple"), to: at("relax") },
        minimum: 60,
      },
    ],
  };
}

/** The fingertips pinch a worn jacket's collar edge and draw it so many metres to the wearer's left. */
function garmentPinch(name: string, body: string, pull: number): IMotionFeatureCase {
  const jacket = () => AutoMovieArchetypeStageJacket.create({
    location: here(),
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
          position: { x: pull, y: 0, z: 0 },
          rotation: AutoMovieGeometryQuaternion.identity(),
        },
      }],
    }),
  ];
  const at = (event: string): IMotionFeatureCase.IEvent => ({
    type: "event", subject: "a", event, action: "garmentPinch",
  });
  return {
    name,
    location: here(),
    performers: [{ subject: "a", body }],
    get props() {
      return [
        AutoMovieMotionHumanObject.prop({
          id: "jacket",
          location: here(),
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
        location: here(),
        ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
      })
      .play({
        id: "pickUp",
        location: here(),
        ...AutoMovieMotionHumanHandling.pickUp({
          prop: "jacket", handle: "hold", hand: "left", lift: 0.02, reach: 0.45,
          gripClosed: 0.12, liftOff: 0.15, lifted: 0.3,
        }),
      })
      .play({
        id: "jacketOn",
        location: here(),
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
        location: here(),
        name: "garmentPinch",
        law: {
          type: "human", timing: { type: "input" },
          base: { type: "entered", props: {} },
          parts: [{ type: "inputs", name: "work", over: ["base"] }],
          policy: { decisive: "pulled" },
        },
        binding: {
          timing: { phases },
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
      {
        // The way the author gave, and not another.
        type: "travel",
        point: { type: "site", prop: "jacket", site: "hold" },
        along: { x: Math.sign(pull), y: 0, z: 0 },
        from: at("pinched"),
        to: at("pulled"),
        minimum: 0.01,
      },
    ],
  };
}
