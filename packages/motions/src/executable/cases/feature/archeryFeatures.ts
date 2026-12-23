import { AutoMovieArchetypeArrow, AutoMovieArchetypeBow } from "@automovie/archetypes";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetAimed,
  IAutoMovieMotionPerformance,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanArchery } from "../../../templates/archery/AutoMovieMotionHumanArchery";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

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
 * meets the string at full draw beside the face, and the arrow leaves the hand at the release.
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
      location: here(),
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
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      get props() { return equipment(); },
      composition: setup().play({
        id: "nock",
        location: here(),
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
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      get props() { return equipment(); },
      get composition() {
        return setup()
          .play({
            id: "nock",
            location: here(),
            ...AutoMovieMotionHumanArchery.nock({ bow: "bow", arrow: "arrow", ...nockTiming }),
          })
          .play({
            id: "drawBow",
            location: here(),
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
        ...fullDraw("jawRight", 0.5),
      ],
    },
    {
      // Drawn past the cheek, the same bow opens farther.
      name: "archery-draw-ear",
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      get props() { return equipment(); },
      get composition() {
        return setup()
          .play({
            id: "nock",
            location: here(),
            ...AutoMovieMotionHumanArchery.nock({ bow: "bow", arrow: "arrow", ...nockTiming }),
          })
          .play({
            id: "drawBow",
            location: here(),
            ...AutoMovieMotionHumanArchery.drawBow({
              ...(stage.drawBow ?? DEFAULT_DRAW_BOW),
              anchor: AutoMovieMotionHumanArchery.ANCHORS.ear,
              bow: "bow",
            }),
          });
      },
      promises: fullDraw("earRight", 0.56),
    },
    {
      name: "archery-loose",
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      get props() { return equipment(); },
      get composition() {
        return setup()
          .play({
            id: "nock",
            location: here(),
            ...AutoMovieMotionHumanArchery.nock({ bow: "bow", arrow: "arrow", ...nockTiming }),
          })
          .play({
            id: "drawBow",
            location: here(),
            ...AutoMovieMotionHumanArchery.drawBow({
              ...(stage.drawBow ?? DEFAULT_DRAW_BOW),
              bow: "bow",
            }),
          })
          .play({
            id: "loose",
            location: here(),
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
        {
          // At 40 m/s the arrow is 6 m on after 0.15 s.
          type: "travel",
          point: { type: "root", subject: "arrow" },
          from: at("loose", "release"),
          to: at("loose", "followThrough"),
          along: AHEAD,
          minimum: 5.5,
        },
        {
          // The open hand goes back along the line as the string leaves it.
          type: "travel",
          point: { type: "socket", socket: "gripRight" },
          from: at("loose", "release"),
          to: { type: "event", subject: "a", action: "loose", event: "end" },
          along: AHEAD,
          maximum: -0.04,
        },
      ],
    },
  ];
}

/**
 * The hand is at its place on the face, the string at least so many metres behind the grip
 * of the bow, and the grip and the string at one height.
 */
function fullDraw(anchor: "jawRight" | "earRight", metres: number): readonly IMotionFeaturePromise[] {
  const during: IMotionFeatureCase.IAt = { type: "at", instants: [at("drawBow", "drawn")] };
  const grip: IMotionFeaturePoint = { type: "site", prop: "bow", site: "grip" };
  const string: IMotionFeaturePoint = { type: "site", prop: "bow", site: "string" };
  return [
    { type: "apart", a: { type: "socket", socket: "gripRight" }, b: { type: "region", region: anchor }, during, maximum: 0.09 },
    { type: "past", point: grip, of: string, along: AHEAD, during, minimum: metres },
    { type: "past", point: grip, of: string, along: { x: 0, y: 1, z: 0 }, during, minimum: -0.03, maximum: 0.03 },
    { type: "past", point: grip, of: string, along: { x: 1, y: 0, z: 0 }, during, minimum: -0.03, maximum: 0.03 },
  ];
}

/** Toward the mark. */
const AHEAD = { x: 0, y: 0, z: 1 } as const;

/** The archer stands, takes the bow in the left hand and the arrow in the right. */
function ready(stage: IArcheryStage): AutoMovieMotionHumanChainCore {
  return AutoMovieMotionHumanChain.subject("a")
    .play({
      id: "stand",
      location: here(),
      ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
    })
    .play({
      id: "pickUpBow",
      location: here(),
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
      location: here(),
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
    location: here(),
    subject: AutoMovieArchetypeBow.create({
      location: here(),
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
    location: here(),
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

const ARROW_LOCATION = here();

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
