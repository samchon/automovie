import { AutoMovieArchetypeArrow, AutoMovieArchetypeBow } from "@automovie/archetypes";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetAimed,
  IAutoMovieMotionPerformance,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanArchery } from "../../../templates/archery/AutoMovieMotionHumanArchery";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

interface IArcheryStage {
  arrow?: IAutoMovieModelDeclaration;
  pickUpBow?: Pick<AutoMovieMotionHumanHandling.IPickUp, "reach" | "gripClosed">;
  quiverDraw?: Pick<AutoMovieMotionHumanArchery.IQuiverDraw, "reach" | "gripClosed" | "liftOff" | "carry" | "lift">;
  nock?: Pick<AutoMovieMotionHumanArchery.INock, "duration" | "hold" | "release">;
  drawBow?: Omit<AutoMovieMotionHumanArchery.IDrawBow, "bow">;
  loose?: Omit<AutoMovieMotionHumanArchery.ILoose, "bow" | "arrow" | "speed">;
}

/**
 * An archer takes an arrow between the fingertips while the other hand keeps
 * the bow, lays it on the string of the bow in the other hand,
 * draws and looses: the arrow's nock meets the string's nock, the drawing hand
 * meets the string at full draw, and the arrow leaves the hand at the release.
 */
export function archeryFeatures(stage: IArcheryStage = {}): readonly IMotionFeatureCase[] {
  const equipment = (): readonly IAutoMovieMotionPerformance.IProp[] => [
    bow(),
    arrow(stage.arrow ?? DEFAULT_ARROW_MODEL),
  ];
  const nockTiming = stage.nock ?? NOCK_TIMING;
  const setup = () => ready(stage);
  return [
    {
      name: "archery-quiver-draw",
      location: { file: "packages/motions/src/executable/cases/feature/archeryFeatures.ts", line: 36, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get props() { return equipment(); },
      composition: setup(),
      promises: [
        {
          type: "contact",
          part: "rightHand",
          kind: "grip",
          with: "arrow",
          open: true,
          during: { type: "at", instants: [at("quiverDraw", "drawn")] },
        },
        {
          type: "contact",
          part: "leftHand",
          kind: "grip",
          with: "bow",
          open: true,
          during: { type: "at", instants: [at("quiverDraw", "drawn")] },
        },
      ],
    },
    {
      name: "archery-nock",
      location: { file: "packages/motions/src/executable/cases/feature/archeryFeatures.ts", line: 61, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get props() { return equipment(); },
      composition: setup().play({
        id: "nock",
        location: { file: "packages/motions/src/executable/cases/feature/archeryFeatures.ts", line: 66, column: 9 },
        ...AutoMovieMotionHumanArchery.nock({ bow: "bow", arrow: "arrow", ...nockTiming }),
      }),
      promises: [
        {
          type: "meet",
          a: { type: "site", prop: "arrow", site: "nock" },
          b: { type: "site", prop: "bow", site: "nock" },
          during: { type: "at", instants: [at("nock", "release")] },
        },
        {
          type: "order",
          instants: [at("nock", "nocked"), at("nock", "release")],
        },
      ],
    },
    {
      name: "archery-draw",
      location: { file: "packages/motions/src/executable/cases/feature/archeryFeatures.ts", line: 84, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get props() { return equipment(); },
      get composition() {
        return setup()
          .play({
            id: "nock",
            location: { file: "packages/motions/src/executable/cases/feature/archeryFeatures.ts", line: 91, column: 13 },
            ...AutoMovieMotionHumanArchery.nock({ bow: "bow", arrow: "arrow", ...nockTiming }),
          })
          .play({
            id: "drawBow",
            location: { file: "packages/motions/src/executable/cases/feature/archeryFeatures.ts", line: 96, column: 13 },
            ...AutoMovieMotionHumanArchery.drawBow({
              ...(stage.drawBow ?? DEFAULT_DRAW_BOW),
              bow: "bow",
            }),
          });
      },
      promises: [
        {
          type: "meet",
          a: { type: "socket", socket: "gripRight" },
          b: { type: "site", prop: "bow", site: "string" },
          during: { type: "at", instants: [at("drawBow", "drawn")] },
        },
        {
          type: "order",
          instants: [at("drawBow", "draw"), at("drawBow", "drawn")],
        },
      ],
    },
    {
      name: "archery-loose",
      location: { file: "packages/motions/src/executable/cases/feature/archeryFeatures.ts", line: 118, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get props() { return equipment(); },
      get composition() {
        return setup()
          .play({
            id: "nock",
            location: { file: "packages/motions/src/executable/cases/feature/archeryFeatures.ts", line: 125, column: 13 },
            ...AutoMovieMotionHumanArchery.nock({ bow: "bow", arrow: "arrow", ...nockTiming }),
          })
          .play({
            id: "drawBow",
            location: { file: "packages/motions/src/executable/cases/feature/archeryFeatures.ts", line: 130, column: 13 },
            ...AutoMovieMotionHumanArchery.drawBow({
              ...(stage.drawBow ?? DEFAULT_DRAW_BOW),
              bow: "bow",
            }),
          })
          .play({
            id: "loose",
            location: { file: "packages/motions/src/executable/cases/feature/archeryFeatures.ts", line: 138, column: 13 },
            ...AutoMovieMotionHumanArchery.loose({
              ...(stage.loose ?? DEFAULT_LOOSE),
              bow: "bow",
              arrow: "arrow",
              speed: ARROW_SPEED,
            }),
          });
      },
      promises: [
        {
          type: "order",
          instants: [at("drawBow", "drawn"), at("loose", "release")],
        },
        {
          type: "contact",
          part: "rightHand",
          kind: "grip",
          with: "arrow",
          open: false,
          during: { type: "at", instants: [at("loose", "followThrough")] },
        },
        {
          type: "contact",
          part: "leftHand",
          kind: "grip",
          with: "bow",
          open: true,
          during: { type: "at", instants: [at("loose", "followThrough")] },
        },
      ],
    },
  ];
}

/** The archer stands, takes the bow in the left hand and the arrow in the right. */
function ready(stage: IArcheryStage): AutoMovieMotionHumanChainCore {
  return AutoMovieMotionHumanChain.subject("a")
    .play({
      id: "stand",
      location: { file: "packages/motions/src/executable/cases/feature/archeryFeatures.ts", line: 176, column: 7 },
      ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
    })
    .play({
      id: "pickUpBow",
      location: { file: "packages/motions/src/executable/cases/feature/archeryFeatures.ts", line: 181, column: 7 },
      ...AutoMovieMotionHumanHandling.pickUp({
        prop: "bow",
        handle: "grip",
        hand: "left",
        lift: 0,
        ...(stage.pickUpBow ?? PICK_UP_BOW_TIMING),
      }),
    })
    .play({
      id: "quiverDraw",
      location: { file: "packages/motions/src/executable/cases/feature/archeryFeatures.ts", line: 186, column: 7 },
      ...AutoMovieMotionHumanArchery.quiverDraw({
        arrow: "arrow",
        bow: "bow",
        ...(stage.quiverDraw ?? QUIVER_DRAW_STAGE),
      }),
    });
}

/** An event of the archer's action. */
function at(action: string, event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event, action };
}

/** A horse bow standing at the left hand's reach. */
function bow(): IAutoMovieMotionPerformance.IProp {
  return AutoMovieMotionHumanObject.prop({
    id: "bow",
    location: { file: "packages/motions/src/executable/cases/feature/archeryFeatures.ts", line: 200, column: 5 },
    subject: AutoMovieArchetypeBow.create({
      location: { file: "packages/motions/src/executable/cases/feature/archeryFeatures.ts", line: 202, column: 7 },
      kind: "horseBow",
      model: "warrior",
      depth: 0.032,
      nockHeight: 0.01,
      riserLength: 0.25,
    }, 1),
    frame: { position: { x: 0.25, y: 1.0, z: 0.3 }, rotation: IDENTITY },
    fixed: false,
  });
}

/** A war arrow lying at the right hand's reach. */
function arrow(subject: IAutoMovieModelDeclaration): IAutoMovieMotionPerformance.IProp {
  return AutoMovieMotionHumanObject.prop({
    id: "arrow",
    location: { file: "packages/motions/src/executable/cases/feature/archeryFeatures.ts", line: 214, column: 5 },
    subject,
    frame: { position: { x: -0.24, y: 0.92, z: 0.12 }, rotation: IDENTITY },
    fixed: false,
  });
}

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

const PICK_UP_BOW_TIMING = { reach: 0.35, gripClosed: 0 } as const;

const QUIVER_DRAW_CARRY: IAutoMovieMotionFrameTarget = {
  type: "world",
  transform: { position: { x: -0.26, y: 1.08, z: 0.2 }, rotation: IDENTITY },
};

const QUIVER_DRAW_STAGE = {
  reach: 0.35,
  gripClosed: 0.12,
  lift: 0.12,
  liftOff: 0.3,
  carry: QUIVER_DRAW_CARRY,
} as const;

const NOCK_TIMING = { duration: 0.4, hold: 0.15, release: 0.16 } as const;

const AIM_LINE: IAutoMovieMotionFrameTargetAimed = {
  type: "aimed",
  at: { type: "world", transform: { position: { x: 0, y: 1.55, z: 0 }, rotation: IDENTITY } },
  toward: { type: "world", transform: { position: { x: 0, y: 1.55, z: 10 }, rotation: IDENTITY } },
  roll: {
    type: "world",
    transform: {
      position: { x: 0, y: 1.55, z: 0 },
      rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-90),
    },
  },
};

const DEFAULT_DRAW_BOW: NonNullable<IArcheryStage["drawBow"]> = {
  line: AIM_LINE,
  raise: 0.5,
  draw: 0.8,
  hold: 0.3,
};

const DEFAULT_LOOSE: NonNullable<IArcheryStage["loose"]> = {
  line: AIM_LINE,
  delay: 0.1,
  release: 0.15,
  followThrough: 0.4,
};

const ARROW_LOCATION: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/executable/cases/feature/archeryFeatures.ts",
  line: 270,
  column: 7,
};

const DEFAULT_ARROW_MODEL: IAutoMovieModelDeclaration = AutoMovieArchetypeArrow.create({
  location: ARROW_LOCATION,
  model: "westminster",
  length: 0.78,
  pinch: 0.04,
  id: "arrow",
}, 1);

/**
 * The arrow's speed off a Turkish horn war bow of 72.1 lb at 28 in with a
 * 100.3 g arrow, metres per second (Karpowicz, Turkish Bow Tests, 2005).
 */
const ARROW_SPEED: number = 40.0;
