import { AutoMovieArchetypeClinicalMedical, AutoMovieArchetypeSeat } from "@automovie/archetypes";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionPerformance,
} from "@automovie/interface";

import { AutoMovieMotionHumanMedical as Medical } from "../../../templates/everyday/tasks/AutoMovieMotionHumanMedical";
import { AutoMovieMotionHumanSeatedTransitions } from "../../../templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions";
import { AutoMovieMotionHumanEmergency as Emergency } from "../../../templates/interaction/social/AutoMovieMotionHumanEmergency";
import { socialActCase } from "../internal/socialActCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

const { ONE, FACING, at, bystander, fixture, inHand, siteOf, withPartner, world } = socialActCase;

const LOCATION: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/executable/cases/feature/medicalFeatures.ts",
  line: 1,
  column: 1,
};
const TIMING = { approach: 0.7, withdraw: 0.6 } as const;
/** The examined person stands face to face with the examiner. */
const EXAMINED = { ...TIMING, patient: "b", hand: "right" } as const;
const EXAMINATION = { performers: FACING, others: [bystander()] } as const;

/** Examinations, care, collapse and rescue, showing only what each states. */
export function medicalFeatures(): readonly IMotionFeatureCase[] {
  return [
    ...(["radialPulse", "carotidPulse", "foreheadHand"] as const).map((mode) =>
      one(`medical-vitals-${mode.toLowerCase()}`, () => Medical.checkVitals({
        ...EXAMINED, mode, holdSeconds: 2, checkWatch: mode === "radialPulse",
      }), ["contact", "relax"], EXAMINATION)),
    one("medical-vitals-thermometer", () => Medical.checkVitals({
      ...EXAMINED, mode: "thermometer", holdSeconds: 2, checkWatch: false,
      thermometer: { prop: "thermometer", site: "probeTip" }, region: "mouth",
    }), ["contact", "relax"], {
      ...EXAMINATION, props: () => [instrument("thermometer", "medicalThermometer", "grip")],
    }),
    one("medical-stethoscope", () => Medical.auscultateStethoscope({
      ...EXAMINED, stethoscope: "stethoscope", chestPiece: "chestpiece",
      sites: ["chestUpperLeft", "chestUpperRight", "chestLowerLeft"],
      dwellPerSiteSeconds: 1.2, travelSeconds: 0.5, donAndDoff: { donSeconds: 0.8, doffSeconds: 0.8 },
    }), ["donned", "site0", "site2", "doffing"], {
      ...EXAMINATION, props: () => [instrument("stethoscope", "stethoscope", "chestGrip")],
    }),
    one("medical-injection", () => Medical.administerInjection({
      ...EXAMINED, syringe: "syringe", tip: "needleTip", region: "deltoidLeft", injectSeconds: 1.5,
      swab: { seconds: 1.2, strokes: 3, strokeMetres: 0.03, clearSeconds: 0.6 },
    }), ["swab", "swabbed", "inject", "relax"], {
      ...EXAMINATION,
      // The cap is off the needle, drawn its whole length.
      props: () => [instrument("syringe", "syringe", "barrelGrip", {
        cap: AutoMovieArchetypeClinicalMedical.REFERENCE.syringe.capLength,
      })],
    }),
    one("medical-faint-drop", () => faint(2), ["sway", "drop", "seated"]),
    one("medical-wall-slump", () => Medical.faintAndCollapse({
      kind: "wallSlump", preSwaySeconds: Medical.PRE_SWAY_SECONDS, dropSeconds: 1.5,
      restSeconds: 2, look: Medical.LOOKS.faint,
    }), ["sway", "drop", "seated"]),
    // The chair's front edge stands just behind the heels.
    one("medical-chair-slump", () => Medical.chairSlump({
      preSwaySeconds: Medical.PRE_SWAY_SECONDS, slumpSeconds: 1.2, holdSeconds: 2,
      slumpDegrees: 30, headDegrees: 30, look: Medical.LOOKS.slump,
    }), ["sway", "slump", "out"], {
      props: () => [fixture("chair", AutoMovieArchetypeSeat.create({
        location: LOCATION, kind: "office", mass: 14, seatWidth: 0.48,
      }, 1), at(0, 0, -0.32))],
      before: () => [AutoMovieMotionHumanSeatedTransitions.sit({
        seat: siteOf("chair", "seat"), descent: 0.9, forward: 0.6, settle: 0.5, hold: 0.5,
      })],
    }),
    one("medical-regain-consciousness", () => Medical.regainConsciousness({
      wakeSeconds: 1.5, riseSeconds: 2.5, lead: "right", face: Medical.LOOKS.comingRound.face,
      route: [
        { stage: "sit", time: "seated", posture: { both: { hip: 90, knee: 90 } } },
        { stage: "squat", time: "rise", posture: { both: { hip: 110, knee: 115 } } },
      ],
    }), ["wake", "rise"], { before: () => [faint(0.5)] }),
    // The casualty stands with the back to the rescuer, who walks backward.
    socialActCase({
      name: "medical-rescue-drag", performers: withPartner(0, 0.35, 0), order: ["drag", "release"],
      tracks: [["a", "act", () => drag()[0]!], ["b", "act", () => drag()[1]!]],
    }),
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
  travels?: Readonly<Record<string, number>>,
): IAutoMovieMotionPerformance.IProp {
  return inHand(id, AutoMovieArchetypeClinicalMedical.create({
    location: LOCATION, kind, ...AutoMovieArchetypeClinicalMedical.REFERENCE[kind],
  }), "right", site, travels);
}

function one(
  name: string,
  play: () => IAutoMovieMotionHumanPlay,
  order: readonly string[],
  { performers = ONE, others = [], props, before }: {
    performers?: readonly IMotionFeatureCase.IPerformer[];
    others?: readonly socialActCase.Track[];
    props?: () => IAutoMovieMotionPerformance.IProp[];
    before?: () => readonly IAutoMovieMotionHumanPlay[];
  } = {},
): IMotionFeatureCase {
  return socialActCase({
    name, performers, order, ...(props === undefined ? {} : { props: props() }),
    tracks: [["a", "act", play, before?.()], ...others],
  });
}
