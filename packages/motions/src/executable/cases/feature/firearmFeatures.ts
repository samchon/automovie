import { AutoMovieArchetypeHandgun, AutoMovieArchetypeStageBallProp } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionPerformance,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanFirearm } from "../../../templates/firearm/AutoMovieMotionHumanFirearm";
import { HAND_BREADTHS } from "../internal/bodyLengths";
import { fliesOff } from "../internal/fliesOff";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { siteAt, UP } from "./workCase";

type Carriage = "aim" | "highReady" | "lowReady";

/**
 * A pistol worn at the hip is taken by its grip and lifted clear; a pistol in
 * hand is holstered and let go, brought to each carriage with its bore on the
 * line that carriage states, and fired: the finger draws the trigger before
 * the muzzle rises, and the bore is back on the mark after the kick. Empty
 * hands surrender onto the head or up beside it.
 */
export function firearmFeatures(): readonly IMotionFeatureCase[] {
  const heldGun = () => ({ ...pistol(), held: { subject: "a", side: "right" as const, site: "grip" } });
  const wornGun = () => ({ ...pistol(), worn: { subject: "a", bone: "hips" as const, offset: AT_HIP } });
  return [
    {
      name: "firearm-draw",
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      get props() { return [wornGun()]; },
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "draw",
        location: here(),
        ...AutoMovieMotionHumanFirearm.draw({
          prop: "gun",
          hand: "right",
          ...DRAWING,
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
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      get props() { return [heldGun()]; },
      // The holster at the right hip, beside the hips' joint.
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "holster",
        location: here(),
        ...AutoMovieMotionHumanFirearm.holster({
          type: "bone",
          prop: "gun",
          hand: "right",
          ...HOLSTERING,
          on: {
            bone: "hips",
            offset: AT_HIP,
          },
        }),
      }),
      promises: [
        gripped({ type: "film", bound: "start" }, true),
        gripped({ type: "film", bound: "end" }, false),
        // The pistol hangs at the hip and stays there while the hand goes away.
        {
          type: "stays", point: siteAt("gun", "grip"), on: { type: "region", region: "hipRight" },
          during: { type: "between", from: at("holster", "release"), to: { type: "film", bound: "end" } },
        },
        {
          type: "apart", a: siteAt("gun", "grip"), b: { type: "region", region: "hipRight" },
          maximum: 2.2, per: HAND_BREADTHS,
          during: { type: "at", instants: [{ type: "film", bound: "end" }] },
        },
      ],
    },
    ...(["aim", "highReady", "lowReady"] as const).map(
      (carriage): IMotionFeatureCase => ({
        name: `firearm-present-${carriage}`,
        location: here(),
        performers: [{ subject: "a", body: "m-average" }],
        get props() { return [heldGun()]; },
        get composition() {
          return AutoMovieMotionHumanChain.subject("a").play({
            id: "present",
            location: here(),
            ...AutoMovieMotionHumanFirearm.present({
              goal: carried(carriage),
              raise: 0.6,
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
          // The bore looks where the carriage says from the first instant of the hold to the last.
          bore(BORES[carriage], { type: "between", from: at("present", "presented"), to: { type: "film", bound: "end" } }),
          ...(carriage === "aim" ? [levelWithEyes(at("present", "presented"))] : []),
        ],
      }),
    ),
    {
      name: "firearm-fire",
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      get props() { return [heldGun()]; },
      get composition() { return aimed(FIRING); },
      promises: shot(),
    },
    {
      // The same shot with a bullet, which leaves the muzzle and goes to the mark.
      name: "firearm-fire-round",
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      get props() { return [heldGun(), round()]; },
      get composition() { return aimed({ ...FIRING, shot: { prop: "round", speed: ROUND_SPEED, lock: 0.01 } }); },
      promises: [
        ...shot(),
        { type: "order", instants: [at("fire", "break"), at("fire", "launch"), at("fire", "risen")] },
        fliesOff("round", at("fire", "launch"), AHEAD, ROUND_SPEED, 0.03),
      ],
    },
    {
      name: "firearm-surrender",
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      get composition() {
        return AutoMovieMotionHumanChain.subject("a").play({
          id: "surrender",
          location: here(),
          ...AutoMovieMotionHumanFirearm.surrender({
            raise: SURRENDER,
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
    {
      name: "firearm-surrender-hands-up",
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      get composition() {
        return AutoMovieMotionHumanChain.subject("a").play({
          id: "surrender",
          location: here(),
          ...AutoMovieMotionHumanFirearm.surrender({
            raise: SURRENDER, hold: 1.2, at: AutoMovieMotionHumanFirearm.HANDS_UP,
          }),
        });
      },
      promises: (["palmLeft", "palmRight"] as const).flatMap((region): IMotionFeaturePromise[] => {
        const during = { type: "between", from: at("surrender", "surrendered"), to: { type: "film", bound: "end" } } as const;
        return [
          { type: "faces", point: { type: "region", region }, toward: AHEAD, maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE_ATTITUDE, during },
          { type: "past", point: { type: "region", region }, of: { type: "region", region: "mouth" }, along: UP, minimum: 0, during },
        ];
      }),
    },
  ];
}

/** The pistol is brought onto the mark and then fired. */
function aimed(fire: Omit<AutoMovieMotionHumanFirearm.IFire, "gun">): IMotionFeatureCase["composition"] {
  return AutoMovieMotionHumanChain.subject("a")
    .play({
      id: "present", location: here(),
      ...AutoMovieMotionHumanFirearm.present({ goal: carried("aim"), raise: 0.6, gun: "gun", hold: 0.6 }),
    })
    .play({ id: "fire", location: here(), ...AutoMovieMotionHumanFirearm.fire({ ...fire, gun: "gun" }) });
}

/** What one shot does to the pistol. */
function shot(): readonly IMotionFeaturePromise[] {
  const still = { type: "between", from: at("fire", "start"), to: at("fire", "break") } as const;
  return [
    { type: "order", instants: [at("fire", "break"), at("fire", "risen")] },
    gripped(at("fire", "risen"), true),
    // The finger lies on the trigger and draws it back in a pistol that keeps to the mark.
    bore(AHEAD, still),
    {
      type: "travel", point: siteAt("gun", "trigger"), from: at("fire", "start"), to: at("fire", "break"), along: AHEAD,
      minimum: -TRIGGER - SITE, maximum: -TRIGGER + SITE,
    },
    {
      type: "meet", on: "surface", a: { type: "region", region: "indexPadRight" }, b: siteAt("gun", "trigger"),
      during: { type: "at", instants: [at("fire", "break")] },
    },
    // The kick throws the muzzle up, and the bore comes back.
    bore(raised(AutoMovieMotionHumanFirearm.CARRIAGES.recoil.rise), { type: "at", instants: [at("fire", "risen")] }),
    bore(AHEAD, { type: "at", instants: [{ type: "film", bound: "end" }] }),
  ];
}

/** The muzzle looks along a direction of the world. */
function bore(toward: IAutoMovieVector3, during: IMotionFeatureCase.Span): IMotionFeaturePromise {
  return {
    type: "faces", point: siteAt("gun", "muzzle"), toward, during,
    maximum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT_ANGLE,
  };
}

/** The front sight is as high as the eyes that look over it. */
function levelWithEyes(instant: IMotionFeatureCase.Instant): IMotionFeaturePromise {
  return {
    type: "past", point: siteAt("gun", "frontSight"), of: { type: "joint", bone: "rightEye" }, along: UP,
    minimum: -SITE, maximum: SITE, during: { type: "at", instants: [instant] },
  };
}

/** Straight ahead, raised by these degrees. */
function raised(degrees: number): IAutoMovieVector3 {
  const angle: number = (degrees * Math.PI) / 180;
  return { x: 0, y: Math.sin(angle), z: Math.cos(angle) };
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

/**
 * A bullet in the barrel, which leaves by the muzzle: 0.3555 in across, the greatest
 * diameter SAAMI allows a 9 mm Luger bullet, and 124 grains, the usual service weight.
 * The film shows it as a ball of that diameter.
 */
function round(): IAutoMovieMotionPerformance.IProp {
  return {
    ...AutoMovieMotionHumanObject.prop({
      id: "round", location: here(), fixed: false,
      subject: AutoMovieArchetypeStageBallProp.create({
        location: here(), id: "round", diameter: 0.3555 * 0.0254, mass: 124 * 0.00006479891,
      }, 1),
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
    }),
    mounted: { prop: "gun", point: "muzzle", offset: { position: { x: 0, y: -0.03, z: 0 }, rotation: IDENTITY } },
  };
}

/** A full-size self-loading pistol. */
function pistol(): IAutoMovieMotionPerformance.IProp {
  return AutoMovieMotionHumanObject.prop({
    id: "gun",
    location: here(),
    subject: AutoMovieArchetypeHandgun.create({
      location: here(), id: "gun", frame: "fullSize", gripDepth: 0.048, triggerTravel: TRIGGER,
    }, 1),
    frame: { position: { x: -0.2, y: 0.95, z: 0.2 }, rotation: IDENTITY },
    fixed: false,
  });
}

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** The right side of the pelvis, where the pistol hangs. */
const AT_HIP = { position: { x: -0.2, y: 0, z: 0 }, rotation: IDENTITY } as const;

const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

const { FILM_SITE: SITE } = AutoMovieGeometryFilmToleranceOperations;

/** Metres a second at which the bullet leaves the muzzle. */
const ROUND_SPEED = 365.2;

/** Metres the trigger is drawn. */
const TRIGGER = 0.012;

/** A mark far down the range on the line of a level gaze, so that every eye looks at it straight ahead. */
const MARK: IAutoMovieMotionFrameTarget = {
  type: "proportional", of: { type: "link", link: "rightEye" }, axes: "world", z: { metres: 25 },
};

/** The directions of the bore in each carriage. */
const BORES: Readonly<Record<Carriage, IAutoMovieVector3>> = {
  aim: AHEAD,
  highReady: raised(AutoMovieMotionHumanFirearm.CARRIAGES.highReady.rise),
  lowReady: raised(AutoMovieMotionHumanFirearm.CARRIAGES.lowReady.rise),
};

const carried = (carriage: keyof typeof AutoMovieMotionHumanFirearm.CARRIAGES): IAutoMovieMotionFrameTarget =>
  AutoMovieMotionHumanFirearm.carried("right", MARK, AutoMovieMotionHumanFirearm.CARRIAGES[carriage]);

/** The grip before the ribs with the barrel ahead, in the arm of the performer. */
const DRAW_CARRY: IAutoMovieMotionFrameTarget = {
  type: "proportional", of: { type: "place", name: "shoulder", side: "right" },
  y: { shares: { upperArm: -0.4, forearm: -0.4 } }, z: { shares: { upperArm: 0.5, forearm: 0.5 } },
  facing: { y: { x: 1, y: 0, z: 0 }, z: { x: 0, y: 1, z: 0 } },
};

/** How far the pistol is lifted clear, metres. */
const LIFT = 0.15;

const DRAWING = {
  lift: LIFT,
  reach: 0.35,
  gripClosed: 0.12,
  liftOff: 0.25,
  lifted: 0.25,
  carry: DRAW_CARRY,
} as const;

const HOLSTERING = { carry: 0.4, releaseSeconds: 0.16, release: 0.35, setback: 0.05, retreat: 0.05 } as const;

const FIRING: Omit<AutoMovieMotionHumanFirearm.IFire, "gun"> = {
  goal: carried("aim"),
  recoil: carried("recoil"),
  press: 0.1,
  rise: 0.07,
  recover: 0.25,
};

/** Seconds in which the hands go up. */
const SURRENDER = 0.6;
