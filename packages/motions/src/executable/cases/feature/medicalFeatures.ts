import { AutoMovieMotionHumanEmergency as Emergency } from "../../../templates/interaction/social/AutoMovieMotionHumanEmergency";
import { AutoMovieMotionHumanMedical as Medical } from "../../../templates/everyday/tasks/AutoMovieMotionHumanMedical";
import { socialActCase } from "../internal/socialActCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

const { ONE, FACING, prop } = socialActCase;

const TIMING = { approach: 0.7, withdraw: 0.6 } as const;

const patient = prop("patient", { x: 0, y: 1, z: 0.4 }, {
  wristLeft: { x: 0.2, y: 0, z: 0 }, neckLeft: { x: 0.05, y: 0.45, z: 0 },
  forehead: { x: 0, y: 0.6, z: 0 }, chestLeft: { x: 0.1, y: 0.3, z: -0.05 },
  chestRight: { x: -0.1, y: 0.3, z: -0.05 }, ribsLeft: { x: 0.15, y: 0.15, z: -0.05 },
  upperArmLeft: { x: 0.2, y: 0.3, z: 0 },
});
const instrument = prop("instrument", { x: 0.25, y: 1, z: 0.2 }, {
  tip: { x: 0, y: 0, z: 0.08 },
});

/** Examinations, care, collapse and rescue, showing only what each states. */
export function medicalFeatures(): readonly IMotionFeatureCase[] {
  return [
    ...(["radialPulse", "carotidPulse", "foreheadHand", "thermometer"] as const).map((mode) =>
      one(`medical-vitals-${mode.toLowerCase()}`, () => Medical.checkVitals({
        ...TIMING, mode, patient: "patient", hand: "right", holdSeconds: 2,
        checkWatch: mode === "radialPulse",
        thermometer: { prop: "instrument", site: "tip" },
      }), ["contact", "relax"], [patient, instrument])),
    one("medical-stethoscope", () => Medical.auscultateStethoscope({
      ...TIMING, stethoscope: "instrument", chestPiece: "tip", patient: "patient",
      sites: ["chestUpperLeft", "chestUpperRight", "chestLowerLeft"], hand: "right",
      dwellPerSiteSeconds: 1.2, donAndDoff: { left: "left", right: "right", seconds: 0.8 },
    }), ["donned", "site0", "site2", "doffing"], [patient, instrument]),
    one("medical-injection", () => Medical.administerInjection({
      ...TIMING, syringe: "instrument", tip: "tip", patient: "patient",
      region: "deltoidLeft", hand: "right", injectSeconds: 1.5,
      swab: { seconds: 1.2, strokes: 3, strokeMetres: 0.03 },
    }), ["swab", "swabbed", "inject", "relax"], [patient, instrument]),
    one("medical-faint-drop", () => Medical.faintAndCollapse({
      kind: "faintDrop", preSwaySeconds: Medical.PRE_SWAY_SECONDS, dropSeconds: 0.8,
      restSeconds: 0.8, holdSeconds: 2,
    }), ["sway", "drop", "seated"]),
    one("medical-wall-slump", () => Medical.faintAndCollapse({
      kind: "wallSlump", preSwaySeconds: Medical.PRE_SWAY_SECONDS, dropSeconds: 1.5,
      restSeconds: 2, holdSeconds: 1,
    }), ["sway", "drop", "seated"]),
    one("medical-chair-slump", () => Medical.chairSlump({
      preSwaySeconds: Medical.PRE_SWAY_SECONDS, slumpSeconds: 1.2, holdSeconds: 2,
      slumpDegrees: 30, headDegrees: 30,
    }), ["sway", "slump", "out"]),
    socialActCase({
      name: "medical-regain-consciousness", performers: ONE, order: ["wake", "rise"],
      tracks: [["a", "act", () => Medical.regainConsciousness({
        wakeSeconds: 1.5, riseSeconds: 2.5, lead: "right",
        route: [
          { stage: "sit", time: "seated", posture: { both: { hip: 90, knee: 90 } } },
          { stage: "squat", time: "rise", posture: { both: { hip: 110, knee: 115 } } },
        ],
      }), Medical.faintAndCollapse({
        kind: "faintDrop", preSwaySeconds: Medical.PRE_SWAY_SECONDS, dropSeconds: 0.8,
        restSeconds: 0.8, holdSeconds: 0.5,
      })]],
    }),
    socialActCase({
      name: "medical-rescue-drag", performers: FACING, order: ["drag", "release"],
      tracks: [
        ["a", "act", () => drag()[0]!],
        ["b", "act", () => drag()[1]!],
      ],
    }),
  ];
}

function drag() {
  return Emergency.rescueCarry({
    style: "underarmDrag", approach: 0.7, hold: 3, withdraw: 0.6,
    rescuer: { performer: "a", action: "act" },
    casualty: { performer: "b", action: "act" },
    sites: { left: "shoulderLeft", right: "shoulderRight" },
    route: { target: { type: "world", transform: {
      position: { x: 0, y: 0, z: -1.5 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
    } } },
    leanDegrees: 15,
  });
}

function one(
  name: string,
  play: () => ReturnType<Parameters<typeof socialActCase>[0]["tracks"][number][2]>,
  order: readonly string[],
  props: ReturnType<typeof prop>[] = [],
): IMotionFeatureCase {
  return socialActCase({ name, performers: ONE, order, props, tracks: [["a", "act", play]] });
}
