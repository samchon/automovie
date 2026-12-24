import { AutoMovieArchetypeClinicalMedical, AutoMovieArchetypeSeat } from "@automovie/archetypes";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionPerformance,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanMedical as Medical } from "../../../templates/everyday/tasks/AutoMovieMotionHumanMedical";
import { AutoMovieMotionHumanSeatedTransitions } from "../../../templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions";
import { AutoMovieMotionHumanEmergency as Emergency } from "../../../templates/interaction/social/AutoMovieMotionHumanEmergency";
import { socialActCase } from "../internal/socialActCase";
import { actingAt, actingDuring, actingEvent, actingRises, actingShows } from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { region, siteAt } from "./workCase";

const { ONE, FACING, at, bystander, fixture, inHand, withPartner, world } = socialActCase;

const LOCATION = here();
const TIMING = { approach: 0.7, withdraw: 0.6 } as const;
/** The examined person stands face to face with the examiner. */
const EXAMINED = { ...TIMING, patient: "b", hand: "right" } as const;
/** Metres the plunger is drawn as the needle comes. */
const DRAWN: number = 0.04;
const EXAMINATION = { performers: FACING, others: [bystander()] } as const;

/** Examinations, care, collapse and rescue, showing only what each states. */
export function medicalFeatures(): readonly IMotionFeatureCase[] {
  return [
    ...(["radialPulse", "carotidPulse", "foreheadHand"] as const).map((mode) =>
      one(`medical-vitals-${mode.toLowerCase()}`, () => Medical.checkVitals({
        ...EXAMINED, mode, holdSeconds: 2, checkWatch: mode === "radialPulse",
      }), ["contact", "relax"], { ...EXAMINATION, seen: [
        onPatient(region(mode === "foreheadHand" ? "handBackRight" : "middlePadRight"), CHECKED[mode], "contact", "relax"),
        {
          type: "aim", bone: "leftEye", during: actingAt("relax"), maximum: GAZE,
          at: mode === "radialPulse" ? region("wristLeft") : { type: "region", region: CHECKED[mode], subject: "b" },
        },
      ] })),
    one("medical-vitals-right-pulse", () => Medical.checkVitals({
      ...EXAMINED, mode: "radialPulse", on: "right", holdSeconds: 1, checkWatch: false,
    }), ["contact", "relax"], { ...EXAMINATION, seen: [onPatient(region("middlePadRight"), "wristRight", "contact", "relax")] }),
    one("medical-vitals-thermometer", () => Medical.checkVitals({
      ...EXAMINED, mode: "thermometer", holdSeconds: 2, checkWatch: false,
      thermometer: { prop: "thermometer", site: "probeTip" }, region: "mouth",
    }), ["contact", "relax"], {
      ...EXAMINATION, props: () => [instrument("thermometer", "medicalThermometer", "grip")],
      seen: [onPatient(siteAt("thermometer", "probeTip"), "mouth", "contact", "relax")],
    }),
    one("medical-stethoscope", () => Medical.auscultateStethoscope({
      ...EXAMINED, stethoscope: "stethoscope", chestPiece: "chestpiece",
      sites: ["chestUpperLeft", "chestUpperRight", "chestLowerLeft"],
      dwellPerSiteSeconds: 1.2, travelSeconds: 0.5, donAndDoff: { donSeconds: 0.8, doffSeconds: 0.8 },
    }), ["donned", "site0", "site2", "doffing"], {
      ...EXAMINATION, props: () => [instrument("stethoscope", "stethoscope", "chestGrip")],
      seen: (["chestUpperLeft", "chestUpperRight", "chestLowerLeft"] as const).map((site, i): IMotionFeaturePromise => ({
        type: "meet", a: siteAt("stethoscope", "chestpiece"), b: { type: "region", region: Medical.AUSCULTATION_SITES[site], subject: "b" }, during: actingAt(`site${i}`),
      })),
    }),
    one("medical-injection", () => Medical.administerInjection({
      ...EXAMINED, syringe: "syringe", tip: "needleTip", region: "deltoidLeft", injectSeconds: 1.5,
      plunger: { articulation: "plunger", pad: "plungerPad", travel: -DRAWN },
      swab: { seconds: 1.2, strokes: 3, strokeMetres: 0.03, clearSeconds: 0.6 },
    }), ["swab", "swabbed", "inject", "relax"], {
      ...EXAMINATION, props: () => [{ ...instrument("syringe", "syringe", "flange"), travels: { plunger: DRAWN } }],
      seen: [
        { type: "meet", a: region("indexPadLeft"), b: { type: "region", region: "upperArmLeft", subject: "b" }, during: actingAt("swab") },
        { type: "swings", point: region("indexPadLeft"), along: { x: 0, y: 0, z: 1 }, count: 3, least: 0.02, during: actingDuring("swab", "swabbed") },
        { type: "meet", a: siteAt("syringe", "needleTip"), b: { type: "region", region: "upperArmLeft", subject: "b" }, during: actingDuring("inject", "relax") },
        { type: "meet", a: region("thumbPadRight"), b: siteAt("syringe", "plungerPad"), during: actingDuring("inject", "relax") },
        ...([["inject", 0], ["relax", DRAWN]] as const).map(([event, pushed]): IMotionFeaturePromise => ({
          type: "apart", a: siteAt("syringe", "plungerPad"), b: siteAt("syringe", "flange"), during: actingAt(event),
          ...(pushed === 0 ? { minimum: DRAWN } : { maximum: DRAWN }),
        })),
        { type: "travel", point: siteAt("syringe", "plungerPad"), from: actingEvent("inject"), to: actingEvent("relax"), minimum: DRAWN - 0.005, maximum: DRAWN + 0.005 },
      ],
    }),
    one("medical-faint-drop", () => faint(2), ["sway", "drop", "seated", "down"], { seen: [
      ...fallen("seated"), { type: "contact", part: "back", open: true, during: actingAt("down", "end") }, { type: "end", base: "lying" },
    ] }),
    one("medical-wall-slump", () => Medical.faintAndCollapse({
      kind: "wallSlump", preSwaySeconds: Medical.PRE_SWAY_SECONDS, dropSeconds: 1.5,
      restSeconds: 2, look: Medical.LOOKS.faint,
    }), ["sway", "drop", "seated"], { seen: [...fallen("seated"), { type: "end", base: "seated" }] }),
    // The chair's front edge stands just behind the heels.
    one("medical-chair-slump", () => Medical.chairSlump({
      preSwaySeconds: Medical.PRE_SWAY_SECONDS, slumpSeconds: 1.2, holdSeconds: 2,
      slumpDegrees: 30, headDegrees: 30, look: Medical.LOOKS.slump,
    }), ["sway", "slump", "out"], {
      props: () => [fixture("chair", AutoMovieArchetypeSeat.create({
        location: LOCATION, kind: "office", mass: 14, seatWidth: 0.48,
      }, 1), at(0, 0, -0.32))],
      before: () => [AutoMovieMotionHumanSeatedTransitions.sit({
        seat: { carrier: "chair", point: "seat" }, descent: 0.9, forward: 0.6, settle: 0.5, hold: 0.5,
      })],
      seen: [
        { type: "contact", part: "seat", with: "chair", open: true, during: actingDuring("start", "end") },
        // The breastbone goes ahead of the hips and stays there, and the lids are shut.
        { type: "travel", point: region("sternum"), from: actingEvent("slump"), to: actingEvent("out"), along: { x: 0, y: 0, z: 1 }, minimum: 0.1 },
        { type: "travel", point: region("sternum"), from: actingEvent("out"), to: actingEvent("end"), maximum: 0.01 },
        actingShows("eyeBlinkLeft", "out", 1),
      ],
    }),
    one("medical-regain-consciousness", () => Medical.regainConsciousness({
      wakeSeconds: 1.5, lead: "right", face: Medical.LOOKS.comingRound.face,
      route: [
        { stage: "sit", seconds: 1.4, posture: { both: { hip: 90, knee: 90 } } },
        { stage: "squat", seconds: 1, posture: { both: { hip: 110, knee: 115 } } },
        { stage: "stood", seconds: 1.1, posture: { both: { hip: 0, knee: 0 } } },
      ],
    }), ["wake", "rise", "sit", "squat"], {
      before: () => [faint(0.5)],
      seen: [
        { type: "contact", part: "back", open: true, during: actingAt("start") }, actingRises("sternum", "rise", "sit", { minimum: 0.3 }),
        actingRises("sternum", "squat", "end", { minimum: 0.3 }), { type: "end", base: "standing" },
      ],
    }),
    // The casualty stands with the back to the rescuer, who walks backward.
    socialActCase({
      name: "medical-rescue-drag", performers: withPartner(0, 0.35, 0), order: ["drag", "release"],
      tracks: [["a", "act", () => drag()[0]!], ["b", "act", () => drag()[1]!]],
    }),
  ];
}

/** Where each check by hand is felt. */
const CHECKED = { radialPulse: "wristLeft", carotidPulse: "neckLeft", foreheadHand: "forehead" } as const;

/** Degrees by which an eye may miss the middle of what it watches. */
const GAZE: number = 10;

/** A finger or an instrument lies on the patient's skin all the while. */
function onPatient(point: IMotionFeaturePoint, on: AutoMovieHumanoidRegion, from: string, to: string): IMotionFeaturePromise {
  return { type: "meet", a: point, b: { type: "region", region: on, subject: "b" }, during: actingDuring(from, to) };
}

/** The body is on the floor on its seat, lower than it stood, with shut lids. */
function fallen(event: string): readonly IMotionFeaturePromise[] {
  return [
    { type: "contact", part: "seat", open: true, during: actingAt(event) }, actingRises("sternum", "drop", event, { maximum: -0.5 }),
    actingShows("eyeBlinkLeft", event, 1),
    // The hips are never faster than on the way down, and gravity alone gives a fall from hip height 4.2 m/s.
    { type: "fastest", point: { type: "joint", bone: "hips" }, during: actingDuring("drop", event), maximum: 4.2 },
  ];
}

function faint(holdSeconds: number): IAutoMovieMotionHumanPlay {
  return Medical.faintAndCollapse({
    kind: "faintDrop", preSwaySeconds: Medical.PRE_SWAY_SECONDS, dropSeconds: 0.8,
    restSeconds: 0.8, holdSeconds, look: Medical.LOOKS.faint,
  });
}

function drag(): readonly IAutoMovieMotionHumanPlay[] {
  return Emergency.rescueCarry({
    style: "underarmDrag", approach: 0.7, hold: 3, withdraw: 0.6,
    rescuer: { performer: "a", action: "act" },
    casualty: { performer: "b", action: "act" },
    sites: { left: "ribsLeft", right: "ribsRight" },
    route: { target: world(0, 0, -1.5), facing: "entry" },
    leanDegrees: 15,
  });
}

/** An instrument at its authored size, in the examiner's right hand. */
function instrument(
  id: string,
  kind: "medicalThermometer" | "stethoscope" | "syringe",
  site: string,
): IAutoMovieMotionPerformance.IProp {
  return inHand(id, AutoMovieArchetypeClinicalMedical.create({
    location: LOCATION, kind, ...AutoMovieArchetypeClinicalMedical.REFERENCE[kind],
  }), "right", site);
}

function one(
  name: string,
  play: () => IAutoMovieMotionHumanPlay,
  order: readonly string[],
  { performers = ONE, others = [], props, before, seen = [] }: {
    performers?: readonly IMotionFeatureCase.IPerformer[];
    others?: readonly socialActCase.Track[];
    props?: () => IAutoMovieMotionPerformance.IProp[];
    before?: () => readonly IAutoMovieMotionHumanPlay[];
    /** What the bodies and the props show beside the order. */
    seen?: readonly IMotionFeaturePromise[];
  } = {},
): IMotionFeatureCase {
  return socialActCase({
    name, performers, order, seen, ...(props === undefined ? {} : { props: props() }),
    tracks: [["a", "act", play, before?.()], ...others],
  });
}
