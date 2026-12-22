import { AutoMovieArchetypeProjectile, AutoMovieArchetypeStageStockBowProp } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionPerformance,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { AutoMovieMotionHumanCrossbow } from "../../../templates/siege/AutoMovieMotionHumanCrossbow";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

interface ICrossbowStage {
  bolt?: IAutoMovieModelDeclaration;
  pickUp?: Pick<AutoMovieMotionHumanHandling.IPickUp, "reach" | "gripClosed">;
  loadBolt?: Pick<AutoMovieMotionHumanCrossbow.ILoadBolt, "carry" | "releaseSeconds" | "release" | "setback" | "retreat">;
  aim?: Omit<AutoMovieMotionHumanCrossbow.IAim, "crossbow">;
  shoot?: Omit<Extract<AutoMovieMotionHumanCrossbow.IShoot, { bolt?: never }>, "crossbow">;
  spanStirrup?: Omit<AutoMovieMotionHumanCrossbow.ISpanStirrup, "crossbow">;
  spanCranequin?: Omit<AutoMovieMotionHumanCrossbow.ISpanCranequin, "crossbow">;
}

/**
 * A crossbowman takes the crossbow by its grip, brings it to the line of aim
 * and shoots: the trigger hand keeps the grip through the aim and the kick.
 * Spanning by the stirrup holds the foot in it while the hand draws the string;
 * spanning by the crank turns it in the hand; both draw the string's nock away
 * from where it rested. A loaded bolt's nock sits on the crossbow's and the
 * hand has let the bolt go.
 */
export function crossbowFeatures(stage: ICrossbowStage = {}): readonly IMotionFeatureCase[] {
  return [
    {
      name: "crossbow-aim",
      location: { file: "packages/motions/src/executable/cases/feature/crossbowFeatures.ts", line: 38, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      props: [crossbow()],
      get composition() {
        return held(stage).play({
          id: "aim",
          location: { file: "packages/motions/src/executable/cases/feature/crossbowFeatures.ts", line: 44, column: 11 },
          ...AutoMovieMotionHumanCrossbow.aim({
            ...(stage.aim ?? DEFAULT_AIM),
            crossbow: "crossbow",
          }),
        });
      },
      promises: [gripped("aim", "aimed")],
    },
    {
      name: "crossbow-shoot",
      location: { file: "packages/motions/src/executable/cases/feature/crossbowFeatures.ts", line: 55, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      props: [crossbow()],
      get composition() {
        return held(stage)
          .play({
            id: "aim",
            location: { file: "packages/motions/src/executable/cases/feature/crossbowFeatures.ts", line: 62, column: 13 },
            ...AutoMovieMotionHumanCrossbow.aim({
              ...(stage.aim ?? DEFAULT_AIM),
              crossbow: "crossbow",
            }),
          })
          .play({
            id: "shoot",
            location: { file: "packages/motions/src/executable/cases/feature/crossbowFeatures.ts", line: 70, column: 13 },
            ...AutoMovieMotionHumanCrossbow.shoot({
              ...(stage.shoot ?? DEFAULT_SHOOT),
              crossbow: "crossbow",
            }),
          });
      },
      promises: [
        {
          type: "order",
          instants: [at("aim", "aimed"), at("shoot", "break"), at("shoot", "risen")],
        },
        gripped("shoot", "risen"),
      ],
    },
    {
      name: "crossbow-span-stirrup",
      location: { file: "packages/motions/src/executable/cases/feature/crossbowFeatures.ts", line: 87, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      props: [standing()],
      get composition() {
        return AutoMovieMotionHumanChain.subject("a").play({
          id: "span",
          location: { file: "packages/motions/src/executable/cases/feature/crossbowFeatures.ts", line: 93, column: 11 },
          ...AutoMovieMotionHumanCrossbow.spanStirrup({
            ...(stage.spanStirrup ?? DEFAULT_SPAN_STIRRUP),
            crossbow: "crossbow",
          }),
        });
      },
      promises: [
        { type: "order", instants: [at("span", "draw"), at("span", "spanned")] },
        {
          type: "contact",
          part: "leftFoot",
          with: "crossbow",
          open: true,
          during: { type: "between", from: at("span", "draw"), to: at("span", "spanned") },
        },
        {
          type: "contact",
          part: "rightHand",
          with: "crossbow",
          open: true,
          during: { type: "at", instants: [at("span", "spanned")] },
        },
        drawn("span"),
      ],
    },
    {
      name: "crossbow-span-cranequin",
      location: { file: "packages/motions/src/executable/cases/feature/crossbowFeatures.ts", line: 121, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      props: [crossbow()],
      get composition() {
        return AutoMovieMotionHumanChain.subject("a").play({
          id: "span",
          location: { file: "packages/motions/src/executable/cases/feature/crossbowFeatures.ts", line: 127, column: 11 },
          ...AutoMovieMotionHumanCrossbow.spanCranequin({
            ...(stage.spanCranequin ?? DEFAULT_SPAN_CRANEQUIN),
            crossbow: "crossbow",
          }),
        });
      },
      promises: [
        { type: "order", instants: [at("span", "wind"), at("span", "spanned")] },
        {
          type: "contact",
          part: "rightHand",
          with: "crossbow",
          open: true,
          during: { type: "between", from: at("span", "wind"), to: at("span", "spanned") },
        },
        drawn("span"),
      ],
    },
    {
      name: "crossbow-load-bolt",
      location: { file: "packages/motions/src/executable/cases/feature/crossbowFeatures.ts", line: 148, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get props() {
        return [
          crossbow(),
          bolt(stage.bolt ?? DEFAULT_BOLT_MODEL),
        ];
      },
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "load",
        location: { file: "packages/motions/src/executable/cases/feature/crossbowFeatures.ts", line: 158, column: 9 },
        ...AutoMovieMotionHumanCrossbow.loadBolt({
          crossbow: "crossbow",
          bolt: "bolt",
          hand: "right",
          ...(stage.loadBolt ?? LOAD_BOLT_TIMING),
        }),
      }),
      promises: [
        {
          type: "meet",
          a: { type: "site", prop: "bolt", site: "nock" },
          b: { type: "site", prop: "crossbow", site: "nock" },
          during: { type: "at", instants: [{ type: "film", bound: "end" }] },
        },
        {
          type: "contact",
          part: "rightHand",
          kind: "grip",
          with: "bolt",
          open: false,
          during: { type: "at", instants: [{ type: "film", bound: "end" }] },
        },
      ],
    },
  ];
}

/** The string's nock leaves where it rested by the time the bow is spanned. */
function drawn(action: string): IMotionFeatureCase["promises"][number] {
  return {
    type: "travel",
    point: { type: "site", prop: "crossbow", site: "nock" },
    from: { type: "film", bound: "start" },
    to: at(action, "spanned"),
    minimum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
  };
}

/**
 * The crossbow stood on its stirrup before the left foot, the stock upright
 * and the butt at the top, as a crossbowman sets it to span it by the foot.
 */
function standing(): IAutoMovieMotionPerformance.IProp {
  return AutoMovieMotionHumanObject.prop({
    id: "crossbow",
    location: { file: "packages/motions/src/executable/cases/feature/crossbowFeatures.ts", line: 199, column: 5 },
    subject: AutoMovieArchetypeStageStockBowProp.create({
      location: { file: "packages/motions/src/executable/cases/feature/crossbowFeatures.ts", line: 201, column: 7 },
      id: "crossbow",
      spanning: "stirrup",
      triggerTravel: 0.012,
    }, 1),
    frame: {
      position: { x: 0.1, y: STOCK, z: 0.35 },
      rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
    },
    fixed: false,
  });
}

/** A bolt held in the right hand by the grip ahead of its nock. */
function bolt(subject: IAutoMovieModelDeclaration): IAutoMovieMotionPerformance.IProp {
  return {
    ...AutoMovieMotionHumanObject.prop({
      id: "bolt",
      location: { file: "packages/motions/src/executable/cases/feature/crossbowFeatures.ts", line: 217, column: 7 },
      subject,
      frame: { position: { x: -0.2, y: 0.9, z: 0.3 }, rotation: IDENTITY },
      fixed: false,
    }),
    held: { subject: "a", side: "right", site: "nockGrip" },
  };
}

/** The crossbowman stands and takes the crossbow by its grip in the right hand. */
function held(stage: ICrossbowStage): AutoMovieMotionHumanChainCore {
  return AutoMovieMotionHumanChain.subject("a")
    .play({
      id: "stand",
      location: { file: "packages/motions/src/executable/cases/feature/crossbowFeatures.ts", line: 231, column: 7 },
      ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
    })
    .play({
      id: "pickUp",
      location: { file: "packages/motions/src/executable/cases/feature/crossbowFeatures.ts", line: 236, column: 7 },
      ...AutoMovieMotionHumanHandling.pickUp({
        prop: "crossbow",
        handle: "grip",
        hand: "right",
        lift: 0,
        ...(stage.pickUp ?? PICK_UP_TIMING),
      }),
    });
}

/** The right hand holds the crossbow at an instant of an action. */
function gripped(
  action: string,
  event: string,
): IMotionFeatureCase["promises"][number] {
  return {
    type: "contact",
    part: "rightHand",
    kind: "grip",
    with: "crossbow",
    open: true,
    during: { type: "at", instants: [at(action, event)] },
  };
}

/** An event of the crossbowman's action. */
function at(action: string, event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event, action };
}

/** The butt's height, metres, at which the upright stock stands on the floor. */
const STOCK: number = 0.92;

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

const PICK_UP_TIMING = { reach: 0.35, gripClosed: 0 } as const;

const LOAD_BOLT_TIMING = { carry: 0.45, releaseSeconds: 0.16, release: 0.35, setback: 0.04, retreat: 0.04 } as const;

function aimGoal(pitchDegrees: number): IAutoMovieMotionFrameTarget {
  return {
    type: "world",
    transform: {
      position: { x: -0.14, y: 1.38, z: 0.25 },
      rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(pitchDegrees),
    },
  };
}

const DEFAULT_AIM: NonNullable<ICrossbowStage["aim"]> = {
  goal: aimGoal(0),
  raise: 0.6,
  hold: 0.4,
};

const DEFAULT_SHOOT: NonNullable<ICrossbowStage["shoot"]> = {
  goal: aimGoal(0),
  recoil: aimGoal(-6),
  press: 0.12,
  rise: 0.08,
  recover: 0.25,
};

const DEFAULT_SPAN_STIRRUP: NonNullable<ICrossbowStage["spanStirrup"]> = {
  travel: 0.1397,
  lean: 18,
  approach: 0.5,
  draw: 0.9,
  release: 0.5,
};

const DEFAULT_SPAN_CRANEQUIN: NonNullable<ICrossbowStage["spanCranequin"]> = {
  angle: 360,
  approach: 0.5,
  wind: 0.7,
  release: 0.4,
  steady: true,
};

const BOLT_LOCATION: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/executable/cases/feature/crossbowFeatures.ts",
  line: 300,
  column: 7,
};

const DEFAULT_BOLT_MODEL: IAutoMovieModelDeclaration = AutoMovieArchetypeProjectile.create({
  location: BOLT_LOCATION,
  kind: "bolt",
  model: "nmm11461",
  headWidth: 0.018,
  mass: 0.065,
  pinch: 0.03,
  id: "bolt",
}, 1);

/** A stock bow lying at the right hand's reach. */
function crossbow(): IAutoMovieMotionPerformance.IProp {
  return AutoMovieMotionHumanObject.prop({
    id: "crossbow",
    location: { file: "packages/motions/src/executable/cases/feature/crossbowFeatures.ts", line: 271, column: 5 },
    subject: AutoMovieArchetypeStageStockBowProp.create({
      location: { file: "packages/motions/src/executable/cases/feature/crossbowFeatures.ts", line: 273, column: 7 },
      id: "crossbow",
      triggerTravel: 0.012,
      spanning: "cranequin",
    }, 1),
    frame: { position: { x: -0.2, y: 0.9, z: 0.1 }, rotation: IDENTITY },
    fixed: false,
  });
}
