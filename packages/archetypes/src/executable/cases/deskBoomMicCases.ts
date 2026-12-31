import { AutoMovieGeometryMath } from "@automovie/geometry";
import { AutoMovieArchetypeDeskBoomMic } from "../../templates/music/AutoMovieArchetypeDeskBoomMic";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { facingPromise } from "./internal/facingPromise";
import { partReaches } from "./internal/partReaches";
import { travelEndState } from "./internal/travelEndState";

const R = AutoMovieArchetypeDeskBoomMic.REFERENCE;

type Changes = Partial<Record<AutoMovieArchetypeDeskBoomMic.Dimension, number>>;

const boom = (changes: Changes = {}) =>
  AutoMovieArchetypeDeskBoomMic.part({
    ...R,
    ...changes,
    kg: changes.mass ?? R.mass,
  });

const fault = (changes: Changes, reason: string): IArchetypeCase => ({
  create: () => boom(changes),
  faults: reason,
});

const POP_FACE =
  R.clampDepth / 2 +
  R.lowerReach +
  R.upperReach +
  R.micLength / 2 +
  R.popGap +
  R.popThickness;

/** The lower arm, whose grip runs along it, leans from the vertical. */
const lowerArmLeans = (degrees: number): IArchetypePromise => ({
  name: `the lower arm leans ${degrees} degrees from the vertical`,
  read: { type: "angle", from: { site: "armGrip", axis: "x" }, to: "y" },
  equals: degrees,
  within: 1e-6,
});

/** The lower arm's lean from the vertical at rest. */
const LEAN = (AutoMovieGeometryMath.atan2(R.lowerReach, R.lowerRise) * 180) / Math.PI;

/** What a desk and a speaker need of the boom microphone. */
export const deskBoomMicCases: Readonly<Record<string, IArchetypeCase>> = {
  "deskBoomMic-rest": {
    create: () => boom(),
    promises: [
      facingPromise("deskClamp", "y", 180),
      facingPromise("micMount", "z", 0),
      facingPromise("popFilterFace", "z", 0),
      {
        name: "a hand has the lower arm up to its springs",
        read: { type: "size", site: "armGrip", of: "length" },
        equals: AutoMovieArchetypeDeskBoomMic.BUILD.springs.lower.from * AutoMovieGeometryMath.hypot(R.lowerRise, R.lowerReach),
        within: 1e-9,
      },
      partReaches("popFilter", "z", "max", POP_FACE),
      {
        name: "the jaws take the desk between them",
        read: { type: "gap", from: ["bottomJaw"], to: ["topJaw"] },
        equals: R.tableThickness,
        within: 1e-6,
      },
      {
        name: "the microphone touches nothing of the arm",
        read: { type: "gap", from: ["microphone"], to: ["upperArm"] },
        least: 0.002,
      },
    ],
  },
  "deskBoomMic-turned": {
    create: () => boom(),
    state: travelEndState("baseYaw"),
    promises: [facingPromise("micMount", "z", R.yawTravel)],
  },
  "deskBoomMic-turned-back": {
    create: () => boom(),
    state: travelEndState("baseYaw", "reverse"),
    promises: [facingPromise("micMount", "z", R.yawTravel)],
  },
  "deskBoomMic-lowered": {
    create: () => boom(),
    state: travelEndState("lowerPitch"),
    promises: [lowerArmLeans(LEAN + R.lowerTravel)],
  },
  "deskBoomMic-pushed-back": {
    create: () => boom(),
    state: travelEndState("lowerPitch", "reverse"),
    promises: [lowerArmLeans(R.lowerTravel - LEAN)],
  },
  "deskBoomMic-elbow-folded": {
    create: () => boom(),
    state: travelEndState("upperPitch"),
    promises: [facingPromise("micMount", "y", 90 + R.upperTravel)],
  },
  "deskBoomMic-elbow-raised": {
    create: () => boom(),
    state: travelEndState("upperPitch", "reverse"),
    promises: [facingPromise("micMount", "y", 90 - R.upperTravel)],
  },
  "deskBoomMic-head-tipped-down": {
    create: () => boom(),
    state: travelEndState("headTilt"),
    promises: [
      facingPromise("micMount", "y", 90 + R.headDown),
      {
        name: "the tipped microphone clears the arm",
        read: { type: "gap", from: ["microphone"], to: ["upperArm"] },
        least: 0.001,
      },
    ],
  },
  "deskBoomMic-head-tipped-up": {
    create: () => boom(),
    state: travelEndState("headTilt", "reverse"),
    promises: [facingPromise("micMount", "y", 90 - R.headUp)],
  },
  "deskBoomMic-pop-filter-off": {
    create: () => boom(),
    state: travelEndState("popRemoval"),
    promises: [partReaches("popFilter", "z", "max", POP_FACE + R.popTravel)],
  },
  "deskBoomMic-long": {
    create: () =>
      AutoMovieArchetypeDeskBoomMic.part({
        ...R,
        clampDepth: 0.08,
        tableThickness: 0.045,
        armDiameter: 0.03,
        lowerRise: 0.4,
        lowerReach: 0.2,
        upperDrop: 0.1,
        upperReach: 0.35,
        micDiameter: 0.06,
        micLength: 0.2,
        popGap: 0.06,
        kg: 2.4,
        build: { ring: { radius: 1.2, tube: 0.1, cord: 0.02 } },
      }),
    promises: [
      facingPromise("micMount", "z", 0),
      partReaches("popFilter", "z", "max", 0.756),
      {
        name: "the shock ring is as wide as its author drew it",
        read: { type: "extent", parts: ["shockRing"], along: "x" },
        equals: 0.156,
        within: 1e-3,
      },
      {
        name: "the jaws take the thicker desk between them",
        read: { type: "gap", from: ["bottomJaw"], to: ["topJaw"] },
        equals: 0.045,
        within: 1e-6,
      },
    ],
  },
  "deskBoomMic-end-below-shoulder": fault(
    { upperDrop: 0.5 },
    "The arm's end stays above the shoulder.",
  ),
  "deskBoomMic-post-off-jaw": fault(
    { clampDepth: 0.02 },
    "The post stands on the upper jaw.",
  ),
};
