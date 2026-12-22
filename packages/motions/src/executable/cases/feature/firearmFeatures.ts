import { AutoMovieArchetypeHandgun } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionPerformance,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanFirearm } from "../../../templates/firearm/AutoMovieMotionHumanFirearm";
import type { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

type Carriage = "aim" | "highReady" | "lowReady";

interface IFirearmStage {
  pistol?: IAutoMovieModelDeclaration;
  draw?: Omit<AutoMovieMotionHumanFirearm.IDraw, "prop" | "hand">;
  holster?: Pick<AutoMovieMotionHumanHandling.IPutDown, "carry" | "releaseSeconds" | "release" | "setback" | "retreat">;
  present?: Partial<Record<Carriage, Omit<AutoMovieMotionHumanFirearm.IPresent, "gun" | "hold">>>;
  fire?: Omit<AutoMovieMotionHumanFirearm.IFire, "gun">;
  surrender?: Omit<AutoMovieMotionHumanFirearm.ISurrender, "hold">;
}

/**
 * A pistol drawn from beside the hip is taken by its grip and lifted clear; a
 * pistol in hand is holstered and let go, brought to each carriage and kept
 * in hand, and fired, the trigger breaking before the muzzle rises; empty
 * hands surrender onto the head.
 */
export function firearmFeatures(stage: IFirearmStage = {}): readonly IMotionFeatureCase[] {
  const gun = () => pistol(stage.pistol ?? DEFAULT_PISTOL_MODEL);
  const heldGun = () => ({ ...gun(), held: { subject: "a", side: "right" as const, site: "grip" } });
  return [
    {
      name: "firearm-draw",
      location: { file: "packages/motions/src/executable/cases/feature/firearmFeatures.ts", line: 34, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get props() { return [gun()]; },
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "draw",
        location: { file: "packages/motions/src/executable/cases/feature/firearmFeatures.ts", line: 39, column: 9 },
        ...AutoMovieMotionHumanFirearm.draw({
          prop: "gun",
          hand: "right",
          ...(stage.draw ?? DRAW_STAGE),
        }),
      }),
      promises: [
        gripped({ type: "film", bound: "end" }, true),
        {
          type: "travel",
          point: { type: "site", prop: "gun", site: "grip" },
          from: { type: "film", bound: "start" },
          to: { type: "film", bound: "end" },
          measure: "height",
          minimum: LIFT - AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        },
      ],
    },
    {
      name: "firearm-holster",
      location: { file: "packages/motions/src/executable/cases/feature/firearmFeatures.ts", line: 56, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get props() { return [heldGun()]; },
      // The holster at the right hip, beside the hips' joint.
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "holster",
        location: { file: "packages/motions/src/executable/cases/feature/firearmFeatures.ts", line: 62, column: 9 },
        ...AutoMovieMotionHumanFirearm.holster({
          prop: "gun",
          hand: "right",
          ...(stage.holster ?? HOLSTER_TIMING),
          on: {
            bone: "hips",
            offset: { position: { x: -0.2, y: 0, z: 0 }, rotation: IDENTITY },
          },
        }),
      }),
      promises: [
        gripped({ type: "film", bound: "start" }, true),
        gripped({ type: "film", bound: "end" }, false),
      ],
    },
    ...(["aim", "highReady", "lowReady"] as const).map(
      (carriage): IMotionFeatureCase => ({
        name: `firearm-present-${carriage}`,
        location: { file: "packages/motions/src/executable/cases/feature/firearmFeatures.ts", line: 80, column: 9 },
        performers: [{ subject: "a", body: "m-average" }],
        get props() { return [heldGun()]; },
        get composition() {
          return AutoMovieMotionHumanChain.subject("a").play({
            id: "present",
            location: { file: "packages/motions/src/executable/cases/feature/firearmFeatures.ts", line: 86, column: 13 },
            ...AutoMovieMotionHumanFirearm.present({
              ...(stage.present?.[carriage] ?? DEFAULT_PRESENT[carriage]),
              gun: "gun",
              hold: 0.6,
            }),
          });
        },
        promises: [
          {
            type: "order",
            instants: [at("present", "presented"), { type: "film", bound: "end" }],
          },
          gripped(at("present", "presented"), true),
        ],
      }),
    ),
    {
      name: "firearm-fire",
      location: { file: "packages/motions/src/executable/cases/feature/firearmFeatures.ts", line: 105, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get props() { return [heldGun()]; },
      get composition() {
        return AutoMovieMotionHumanChain.subject("a").play({
          id: "fire",
          location: { file: "packages/motions/src/executable/cases/feature/firearmFeatures.ts", line: 111, column: 11 },
          ...AutoMovieMotionHumanFirearm.fire({
            ...(stage.fire ?? DEFAULT_FIRE),
            gun: "gun",
          }),
        });
      },
      promises: [
        { type: "order", instants: [at("fire", "break"), at("fire", "risen")] },
        gripped(at("fire", "risen"), true),
      ],
    },
    {
      name: "firearm-surrender",
      location: { file: "packages/motions/src/executable/cases/feature/firearmFeatures.ts", line: 124, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get composition() {
        return AutoMovieMotionHumanChain.subject("a").play({
          id: "surrender",
          location: { file: "packages/motions/src/executable/cases/feature/firearmFeatures.ts", line: 129, column: 11 },
          ...AutoMovieMotionHumanFirearm.surrender({
            ...(stage.surrender ?? DEFAULT_SURRENDER),
            hold: 1.2,
          }),
        });
      },
      promises: (["leftHand", "rightHand"] as const).map((part) => ({
        type: "contact",
        part,
        open: true,
        during: {
          type: "between",
          from: at("surrender", "surrendered"),
          to: { type: "film", bound: "end" },
        },
      })),
    },
  ];
}

/** The right hand grips the pistol, or no longer does, at an instant. */
function gripped(
  instant: IMotionFeatureCase.Instant,
  open: boolean,
): IMotionFeatureCase["promises"][number] {
  return {
    type: "contact",
    part: "rightHand",
    kind: "grip",
    with: "gun",
    open,
    during: { type: "at", instants: [instant] },
  };
}

/** An event of the shooter's action. */
function at(action: string, event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event, action };
}

/** A full-size self-loading pistol beside the right hip. */
function pistol(subject: IAutoMovieModelDeclaration): IAutoMovieMotionPerformance.IProp {
  return AutoMovieMotionHumanObject.prop({
    id: "gun",
    location: { file: "packages/motions/src/executable/cases/feature/firearmFeatures.ts", line: 175, column: 5 },
    subject,
    frame: { position: { x: -0.2, y: 0.95, z: 0.2 }, rotation: IDENTITY },
    fixed: false,
  });
}

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const GRIP_FORWARD: IAutoMovieQuaternion = { x: -0.5, y: -0.5, z: -0.5, w: 0.5 };
const AIM_FORWARD: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
  AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(180),
  AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-90),
);

function sightTarget(y: number, pitchDegrees: number): IAutoMovieMotionFrameTarget {
  return {
    type: "world",
    transform: {
      position: { x: -0.16, y, z: 0.45 },
      rotation: AutoMovieGeometryQuaternion.multiply(
        AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(pitchDegrees),
        AIM_FORWARD,
      ),
    },
  };
}

const DRAW_CARRY: IAutoMovieMotionFrameTarget = {
  type: "world",
  transform: { position: { x: -0.2, y: 1.12, z: 0.32 }, rotation: GRIP_FORWARD },
};

const DRAW_STAGE = {
  lift: 0.15,
  reach: 0.35,
  gripClosed: 0.12,
  liftOff: 0.25,
  lifted: 0.25,
  carry: DRAW_CARRY,
} as const;

const HOLSTER_TIMING = { carry: 0.4, releaseSeconds: 0.16, release: 0.35, setback: 0.05, retreat: 0.05 } as const;

const DEFAULT_PRESENT: Readonly<Record<Carriage, Omit<AutoMovieMotionHumanFirearm.IPresent, "gun" | "hold">>> = {
  aim: { goal: sightTarget(1.48, 0), raise: 0.6 },
  highReady: { goal: sightTarget(1.36, -15), raise: 0.6 },
  lowReady: { goal: sightTarget(1.22, 25), raise: 0.6 },
};

const DEFAULT_FIRE: NonNullable<IFirearmStage["fire"]> = {
  goal: sightTarget(1.48, 0),
  recoil: sightTarget(1.52, -10),
  press: 0.1,
  rise: 0.07,
  recover: 0.25,
};

const DEFAULT_SURRENDER: NonNullable<IFirearmStage["surrender"]> = {
  raise: 0.6,
};

const PISTOL_LOCATION: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/executable/cases/feature/firearmFeatures.ts",
  line: 240,
  column: 7,
};

const DEFAULT_PISTOL_MODEL: IAutoMovieModelDeclaration = AutoMovieArchetypeHandgun.create({
  location: PISTOL_LOCATION,
  frame: "fullSize",
  gripDepth: 0.048,
  triggerTravel: 0.012,
  id: "gun",
}, 1);

/** How far `AutoMovieMotionHumanFirearm.draw` promises to lift the gun clear, metres. */
const LIFT: number = 0.15;
