import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionPerformance,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanFirearm } from "../../../templates/firearm/AutoMovieMotionHumanFirearm";
import type { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { need } from "./need";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

type Carriage = "aim" | "highReady" | "lowReady";

interface IFirearmStage {
  pistol?: IAutoMovieModelDeclaration;
  draw?: Omit<AutoMovieMotionHumanFirearm.IDraw, "prop" | "hand">;
  holster?: Pick<AutoMovieMotionHumanHandling.IPutDown, "carry" | "placed" | "release" | "setback" | "retreat">;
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
  const gun = () => pistol(need(stage.pistol, "Firearm cases need a pistol model declaration with grip and sight sites."));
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
              ...need(stage.present?.[carriage], `Presenting ${carriage} needs a sight goal frame and raise duration.`),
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
            ...need(stage.fire, "Firing a pistol needs goal, recoil frame and press, rise and recover durations."),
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
            ...need(stage.surrender, "Surrender needs a raise duration."),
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

const DRAW_CARRY: IAutoMovieMotionFrameTarget = {
  type: "world",
  transform: { position: { x: -0.2, y: 1.1, z: 0.2 }, rotation: IDENTITY },
};

const DRAW_STAGE = {
  reach: 0.35,
  gripClosed: 0.12,
  liftOff: 0.25,
  lifted: 0.25,
  carry: DRAW_CARRY,
} as const;

const HOLSTER_TIMING = { carry: 0.4, placed: 0.16, release: 0.35, setback: 0.05, retreat: 0.05 } as const;

/** How far `AutoMovieMotionHumanFirearm.draw` promises to lift the gun clear, metres. */
const LIFT: number = 0.15;
