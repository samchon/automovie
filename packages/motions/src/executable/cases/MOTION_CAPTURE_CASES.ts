import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { MotionBodies } from "../internal/MotionBodies";
import { affectionCases } from "./affectionCases";
import { affordanceCases } from "./affordanceCases";
import { aquaticCloseoutCases } from "./aquaticCloseoutCases";
import { athleticsCases } from "./athleticsCases";
import { ballSportCases } from "./ballSportCases";
import { ballStrikeCases } from "./ballStrikeCases";
import { baseballCases } from "./baseballCases";
import { carryCases } from "./carryCases";
import { climbCases } from "./climbCases";
import { colliderCases } from "./colliderCases";
import { crouchCases } from "./crouchCases";
import { danceCases } from "./danceCases";
import { dressCases } from "./dressCases";
import { everydayCases } from "./everydayCases";
import { exerciseCases } from "./exerciseCases";
import { floorCases } from "./floorCases";
import { galleryCases } from "./galleryCases";
import { grappleCases } from "./grappleCases";
import { gymnasticsCases } from "./gymnasticsCases";
import { handToFaceCases } from "./handToFaceCases";
import { handlingCases } from "./handlingCases";
import { householdCases } from "./householdCases";
import { jumpCases } from "./jumpCases";
import { locomotionCases } from "./locomotionCases";
import { martialArtCases } from "./martialArtCases";
import { motionDiversityCases } from "./motionDiversityCases";
import { racketCases } from "./racketCases";
import { reactionCases } from "./reactionCases";
import { sceneTemplateCases } from "./sceneTemplateCases";
import { selfCases } from "./selfCases";
import { stairsCases } from "./stairsCases";
import { standCases } from "./standCases";
import { stretchCases } from "./stretchCases";
import { strikingCases } from "./strikingCases";
import { swimCases } from "./swimCases";
import { throwCases } from "./throwCases";
import { toolCases } from "./toolCases";
import { variationCases } from "./variationCases";

/*
 * Every capture case by name: each factory builds one or more cases, so a sweep
 * or a proficiency fan expands into several outputs from one name. A factory
 * may read the harness's name filter and skip building the cases it rejects;
 * the harness filters again, so ignoring it is correct too.
 */
export const MOTION_CAPTURE_CASES: Readonly<
  Record<
    string,
    (only?: (name: string) => boolean) => Iterable<IMotionCaptureCase>
  >
> = {
  gallery: (): IMotionCaptureCase[] =>
    galleryCases().filter(
      (c: IMotionCaptureCase): boolean => c.name === "gallery",
    ),
  bodies: (): IMotionCaptureCase[] =>
    galleryCases().filter(
      (c: IMotionCaptureCase): boolean => c.name === "bodies",
    ),
  walk: (only?: (name: string) => boolean): Iterable<IMotionCaptureCase> =>
    locomotionCases("walk", only),
  run: (only?: (name: string) => boolean): Iterable<IMotionCaptureCase> =>
    locomotionCases("run", only),
  "jump-e1": function* (): Iterable<IMotionCaptureCase> {
    // One body at a time, so each body's sheets and verdicts are written as it finishes.
    for (const who of ["f-small", "m-average", "m-tall"] as const)
      yield* jumpCases(who);
  },
  "jump-e1-f-small": (): IMotionCaptureCase[] => jumpCases("f-small"),
  "jump-e1-m-average": (): IMotionCaptureCase[] => jumpCases("m-average"),
  "jump-e1-m-tall": (): IMotionCaptureCase[] => jumpCases("m-tall"),
  "jump-e1-sweep": function* (): Iterable<IMotionCaptureCase> {
    for (const who of MotionBodies.SWEEP) yield* jumpCases(who);
  },
  colliders: (only?: (name: string) => boolean): Iterable<IMotionCaptureCase> =>
    colliderCases(MotionBodies.SWEEP, only),
  stand: (): IMotionCaptureCase[] => standCases(),
  "stand-sweep": (): IMotionCaptureCase[] =>
    standCases(MotionBodies.SWEEP, "stand-sweep"),
  "everyday-approach": (): IMotionCaptureCase[] => everydayCases("approach"),
  "everyday-look": (): IMotionCaptureCase[] => everydayCases("look"),
  "everyday-gesture": (): IMotionCaptureCase[] => everydayCases("gesture"),
  "everyday-rest": (): IMotionCaptureCase[] => everydayCases("rest"),
  "everyday-seat": (): IMotionCaptureCase[] => everydayCases("seat"),
  "everyday-bend": (): IMotionCaptureCase[] => everydayCases("bend"),
  "everyday-step": (): IMotionCaptureCase[] => everydayCases("step"),
  "everyday-brace": (): IMotionCaptureCase[] => everydayCases("brace"),
  "everyday-type": (): IMotionCaptureCase[] => everydayCases("type"),
  "everyday-approach-sweep": (): IMotionCaptureCase[] =>
    everydayCases("approach", MotionBodies.SWEEP),
  "everyday-look-sweep": (): IMotionCaptureCase[] =>
    everydayCases("look", MotionBodies.SWEEP),
  "everyday-gesture-sweep": (): IMotionCaptureCase[] =>
    everydayCases("gesture", MotionBodies.SWEEP),
  "everyday-rest-sweep": (): IMotionCaptureCase[] =>
    everydayCases("rest", MotionBodies.SWEEP),
  "everyday-seat-sweep": (): IMotionCaptureCase[] =>
    everydayCases("seat", MotionBodies.SWEEP),
  "everyday-bend-sweep": (): IMotionCaptureCase[] =>
    everydayCases("bend", MotionBodies.SWEEP),
  "everyday-step-sweep": (): IMotionCaptureCase[] =>
    everydayCases("step", MotionBodies.SWEEP),
  "everyday-brace-sweep": (): IMotionCaptureCase[] =>
    everydayCases("brace", MotionBodies.SWEEP),
  "everyday-type-sweep": (): IMotionCaptureCase[] =>
    everydayCases("type", MotionBodies.SWEEP),
  reaction: (): IMotionCaptureCase[] => reactionCases(),
  "reaction-sweep": (): IMotionCaptureCase[] =>
    reactionCases(MotionBodies.SWEEP),
  "handling-handshake": (): IMotionCaptureCase[] => handlingCases("handshake"),
  "handling-grasp": (): IMotionCaptureCase[] => handlingCases("grasp"),
  "handling-handover": (): IMotionCaptureCase[] => handlingCases("handover"),
  striking: (only?: (name: string) => boolean): Iterable<IMotionCaptureCase> =>
    strikingCases(undefined, only),
  "striking-jab-cover": (
    only?: (name: string) => boolean,
  ): Iterable<IMotionCaptureCase> => strikingCases("striking-jab-cover", only),
  "striking-observed-cover": (
    only?: (name: string) => boolean,
  ): Iterable<IMotionCaptureCase> =>
    strikingCases("striking-observed-cover", only),
  "striking-crosses": (
    only?: (name: string) => boolean,
  ): Iterable<IMotionCaptureCase> => strikingCases("striking-crosses", only),
  "striking-kicks": (
    only?: (name: string) => boolean,
  ): Iterable<IMotionCaptureCase> => strikingCases("striking-kicks", only),
  "striking-redirect": (
    only?: (name: string) => boolean,
  ): Iterable<IMotionCaptureCase> => strikingCases("striking-redirect", only),
  "striking-fooled": (
    only?: (name: string) => boolean,
  ): Iterable<IMotionCaptureCase> => strikingCases("striking-fooled", only),
  "striking-knee": (
    only?: (name: string) => boolean,
  ): Iterable<IMotionCaptureCase> => strikingCases("striking-knee", only),
  "striking-air": (
    only?: (name: string) => boolean,
  ): Iterable<IMotionCaptureCase> => strikingCases("striking-air", only),
  variation: (only?: (name: string) => boolean): Iterable<IMotionCaptureCase> =>
    variationCases(only),
  diversity: (only?: (name: string) => boolean): Iterable<IMotionCaptureCase> =>
    motionDiversityCases(only),
  "hand-face": (): IMotionCaptureCase[] => handToFaceCases(),
  "hand-face-sweep": (): IMotionCaptureCase[] =>
    handToFaceCases(MotionBodies.SWEEP),
  crouch: (): IMotionCaptureCase[] => crouchCases(),
  "crouch-sweep": (): IMotionCaptureCase[] => crouchCases(MotionBodies.SWEEP),
  stairs: (): IMotionCaptureCase[] => stairsCases(),
  "stairs-sweep": (): IMotionCaptureCase[] => stairsCases(MotionBodies.SWEEP),
  throw: (): IMotionCaptureCase[] => throwCases(),
  "throw-sweep": (): IMotionCaptureCase[] => throwCases(MotionBodies.SWEEP),
  affordance: (): IMotionCaptureCase[] => affordanceCases(),
  "affordance-sweep": (): IMotionCaptureCase[] =>
    affordanceCases(MotionBodies.SWEEP),
  floor: (): IMotionCaptureCase[] => floorCases(),
  "floor-sweep": (): IMotionCaptureCase[] => floorCases(MotionBodies.SWEEP),
  climb: (): IMotionCaptureCase[] => climbCases(),
  "climb-sweep": (): IMotionCaptureCase[] => climbCases(MotionBodies.SWEEP),
  grapple: (): IMotionCaptureCase[] => grappleCases(),
  "grapple-sweep": (): IMotionCaptureCase[] => grappleCases(MotionBodies.SWEEP),
  ball: (): IMotionCaptureCase[] => ballStrikeCases(),
  "ball-sweep": (): IMotionCaptureCase[] => ballStrikeCases(MotionBodies.SWEEP),
  tool: (only?: (name: string) => boolean): IMotionCaptureCase[] =>
    toolCases(undefined, only),
  "tool-sweep": (only?: (name: string) => boolean): IMotionCaptureCase[] =>
    toolCases(MotionBodies.SWEEP, only),
  household: (): IMotionCaptureCase[] => householdCases(),
  "household-sweep": (): IMotionCaptureCase[] =>
    householdCases(MotionBodies.SWEEP),
  dress: (): IMotionCaptureCase[] => dressCases(),
  "dress-sweep": (): IMotionCaptureCase[] => dressCases(MotionBodies.SWEEP),
  carry: (): IMotionCaptureCase[] => carryCases(),
  "carry-sweep": (): IMotionCaptureCase[] => carryCases(MotionBodies.SWEEP),
  affection: (): IMotionCaptureCase[] => affectionCases(),
  "affection-sweep": (): IMotionCaptureCase[] =>
    affectionCases(MotionBodies.SWEEP),
  self: (): IMotionCaptureCase[] => selfCases(),
  "self-sweep": (): IMotionCaptureCase[] => selfCases(MotionBodies.SWEEP),
  exercise: (): IMotionCaptureCase[] => exerciseCases(),
  "exercise-sweep": (): IMotionCaptureCase[] =>
    exerciseCases(MotionBodies.SWEEP),
  stretch: (): IMotionCaptureCase[] => stretchCases(),
  "stretch-sweep": (): IMotionCaptureCase[] => stretchCases(MotionBodies.SWEEP),
  dance: (): IMotionCaptureCase[] => danceCases(),
  "dance-sweep": (): IMotionCaptureCase[] => danceCases(MotionBodies.SWEEP),
  athletics: (): IMotionCaptureCase[] => athleticsCases(),
  "athletics-sweep": (): IMotionCaptureCase[] =>
    athleticsCases(MotionBodies.SWEEP),
  gymnastics: (): IMotionCaptureCase[] => gymnasticsCases(),
  "gymnastics-sweep": (): IMotionCaptureCase[] =>
    gymnasticsCases(MotionBodies.SWEEP),
  martial: (): IMotionCaptureCase[] => martialArtCases(),
  "martial-sweep": (): IMotionCaptureCase[] =>
    martialArtCases(MotionBodies.SWEEP),
  "team-ball": (): IMotionCaptureCase[] => ballSportCases(),
  "team-ball-sweep": (): IMotionCaptureCase[] =>
    ballSportCases(MotionBodies.SWEEP),
  baseball: (): IMotionCaptureCase[] => baseballCases(),
  "baseball-sweep": (): IMotionCaptureCase[] =>
    baseballCases(MotionBodies.SWEEP),
  racket: (): IMotionCaptureCase[] => racketCases(),
  "racket-sweep": (): IMotionCaptureCase[] => racketCases(MotionBodies.SWEEP),
  scene: (): IMotionCaptureCase[] => sceneTemplateCases(),
  "scene-sweep": (): IMotionCaptureCase[] =>
    sceneTemplateCases(MotionBodies.SWEEP),
  "aquatic-closeout": (): IMotionCaptureCase[] => aquaticCloseoutCases(),
  "aquatic-closeout-sweep": (): IMotionCaptureCase[] =>
    aquaticCloseoutCases(MotionBodies.SWEEP),
  swim: (): IMotionCaptureCase[] => swimCases(),
  "swim-sweep": (): IMotionCaptureCase[] => swimCases(MotionBodies.SWEEP),
};
