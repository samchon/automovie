import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { MotionBodies } from "../internal/MotionBodies";
import { affectionCases } from "./affectionCases";
import { affordanceCases } from "./affordanceCases";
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
 * The names of the capture cases, in capture order.
 */
export function listMotionCaptureCases(): readonly string[] {
  return [
    "gallery",
    "bodies",
    "walk",
    "run",
    "jump-e1",
    "jump-e1-f-small",
    "jump-e1-m-average",
    "jump-e1-m-tall",
    "jump-e1-sweep",
    "colliders",
    "stand",
    "stand-sweep",
    "everyday-approach",
    "everyday-look",
    "everyday-gesture",
    "everyday-rest",
    "everyday-seat",
    "everyday-bend",
    "everyday-step",
    "everyday-brace",
    "everyday-type",
    "everyday-approach-sweep",
    "everyday-look-sweep",
    "everyday-gesture-sweep",
    "everyday-rest-sweep",
    "everyday-seat-sweep",
    "everyday-bend-sweep",
    "everyday-step-sweep",
    "everyday-brace-sweep",
    "everyday-type-sweep",
    "reaction",
    "reaction-sweep",
    "handling-handshake",
    "handling-grasp",
    "handling-handover",
    "striking",
    "striking-jab-cover",
    "striking-observed-cover",
    "striking-crosses",
    "striking-kicks",
    "striking-redirect",
    "striking-fooled",
    "striking-knee",
    "striking-air",
    "variation",
    "diversity",
    "hand-face",
    "hand-face-sweep",
    "crouch",
    "crouch-sweep",
    "stairs",
    "stairs-sweep",
    "throw",
    "throw-sweep",
    "affordance",
    "affordance-sweep",
    "floor",
    "floor-sweep",
    "climb",
    "climb-sweep",
    "grapple",
    "grapple-sweep",
    "ball",
    "ball-sweep",
    "tool",
    "tool-sweep",
    "household",
    "household-sweep",
    "dress",
    "dress-sweep",
    "carry",
    "carry-sweep",
    "affection",
    "affection-sweep",
    "self",
    "self-sweep",
    "exercise",
    "exercise-sweep",
    "stretch",
    "stretch-sweep",
    "dance",
    "dance-sweep",
    "athletics",
    "athletics-sweep",
    "gymnastics",
    "gymnastics-sweep",
    "martial",
    "martial-sweep",
    "team-ball",
    "team-ball-sweep",
    "baseball",
    "baseball-sweep",
    "racket",
    "racket-sweep",
    "swim",
    "swim-sweep",
  ];
}

/*
 * The captures one name stands for, or none for an unknown name: a sweep or a
 * proficiency fan expands into several. It may read the harness's name filter
 * and skip building the cases it rejects; the harness filters again.
 */
export function prepareMotionCaptureCases(
  name: string,
  only?: (name: string) => boolean,
): Iterable<IMotionCaptureCase> | undefined {
  switch (name) {
    case "gallery":
      return galleryCases().filter(
      (c: IMotionCaptureCase): boolean => c.name === "gallery",
    );
    case "bodies":
      return galleryCases().filter(
      (c: IMotionCaptureCase): boolean => c.name === "bodies",
    );
    case "walk":
      return locomotionCases("walk", only);
    case "run":
      return locomotionCases("run", only);
    case "jump-e1":
      return jumpE1Captures();
    case "jump-e1-f-small":
      return jumpCases("f-small");
    case "jump-e1-m-average":
      return jumpCases("m-average");
    case "jump-e1-m-tall":
      return jumpCases("m-tall");
    case "jump-e1-sweep":
      return jumpE1SweepCaptures();
    case "colliders":
      return colliderCases(MotionBodies.SWEEP, only);
    case "stand":
      return standCases();
    case "stand-sweep":
      return standCases(MotionBodies.SWEEP, "stand-sweep");
    case "everyday-approach":
      return everydayCases("approach");
    case "everyday-look":
      return everydayCases("look");
    case "everyday-gesture":
      return everydayCases("gesture");
    case "everyday-rest":
      return everydayCases("rest");
    case "everyday-seat":
      return everydayCases("seat");
    case "everyday-bend":
      return everydayCases("bend");
    case "everyday-step":
      return everydayCases("step");
    case "everyday-brace":
      return everydayCases("brace");
    case "everyday-type":
      return everydayCases("type");
    case "everyday-approach-sweep":
      return everydayCases("approach", MotionBodies.SWEEP);
    case "everyday-look-sweep":
      return everydayCases("look", MotionBodies.SWEEP);
    case "everyday-gesture-sweep":
      return everydayCases("gesture", MotionBodies.SWEEP);
    case "everyday-rest-sweep":
      return everydayCases("rest", MotionBodies.SWEEP);
    case "everyday-seat-sweep":
      return everydayCases("seat", MotionBodies.SWEEP);
    case "everyday-bend-sweep":
      return everydayCases("bend", MotionBodies.SWEEP);
    case "everyday-step-sweep":
      return everydayCases("step", MotionBodies.SWEEP);
    case "everyday-brace-sweep":
      return everydayCases("brace", MotionBodies.SWEEP);
    case "everyday-type-sweep":
      return everydayCases("type", MotionBodies.SWEEP);
    case "reaction":
      return reactionCases();
    case "reaction-sweep":
      return reactionCases(MotionBodies.SWEEP);
    case "handling-handshake":
      return handlingCases("handshake");
    case "handling-grasp":
      return handlingCases("grasp");
    case "handling-handover":
      return handlingCases("handover");
    case "striking":
      return strikingCases(undefined, only);
    case "striking-jab-cover":
      return strikingCases("striking-jab-cover", only);
    case "striking-observed-cover":
      return strikingCases("striking-observed-cover", only);
    case "striking-crosses":
      return strikingCases("striking-crosses", only);
    case "striking-kicks":
      return strikingCases("striking-kicks", only);
    case "striking-redirect":
      return strikingCases("striking-redirect", only);
    case "striking-fooled":
      return strikingCases("striking-fooled", only);
    case "striking-knee":
      return strikingCases("striking-knee", only);
    case "striking-air":
      return strikingCases("striking-air", only);
    case "variation":
      return variationCases(only);
    case "diversity":
      return motionDiversityCases(only);
    case "hand-face":
      return handToFaceCases();
    case "hand-face-sweep":
      return handToFaceCases(MotionBodies.SWEEP);
    case "crouch":
      return crouchCases();
    case "crouch-sweep":
      return crouchCases(MotionBodies.SWEEP);
    case "stairs":
      return stairsCases();
    case "stairs-sweep":
      return stairsCases(MotionBodies.SWEEP);
    case "throw":
      return throwCases();
    case "throw-sweep":
      return throwCases(MotionBodies.SWEEP);
    case "affordance":
      return affordanceCases();
    case "affordance-sweep":
      return affordanceCases(MotionBodies.SWEEP);
    case "floor":
      return floorCases();
    case "floor-sweep":
      return floorCases(MotionBodies.SWEEP);
    case "climb":
      return climbCases();
    case "climb-sweep":
      return climbCases(MotionBodies.SWEEP);
    case "grapple":
      return grappleCases();
    case "grapple-sweep":
      return grappleCases(MotionBodies.SWEEP);
    case "ball":
      return ballStrikeCases();
    case "ball-sweep":
      return ballStrikeCases(MotionBodies.SWEEP);
    case "tool":
      return toolCases(undefined, only);
    case "tool-sweep":
      return toolCases(MotionBodies.SWEEP, only);
    case "household":
      return householdCases();
    case "household-sweep":
      return householdCases(MotionBodies.SWEEP);
    case "dress":
      return dressCases();
    case "dress-sweep":
      return dressCases(MotionBodies.SWEEP);
    case "carry":
      return carryCases();
    case "carry-sweep":
      return carryCases(MotionBodies.SWEEP);
    case "affection":
      return affectionCases();
    case "affection-sweep":
      return affectionCases(MotionBodies.SWEEP);
    case "self":
      return selfCases();
    case "self-sweep":
      return selfCases(MotionBodies.SWEEP);
    case "exercise":
      return exerciseCases();
    case "exercise-sweep":
      return exerciseCases(MotionBodies.SWEEP);
    case "stretch":
      return stretchCases();
    case "stretch-sweep":
      return stretchCases(MotionBodies.SWEEP);
    case "dance":
      return danceCases();
    case "dance-sweep":
      return danceCases(MotionBodies.SWEEP);
    case "athletics":
      return athleticsCases();
    case "athletics-sweep":
      return athleticsCases(MotionBodies.SWEEP);
    case "gymnastics":
      return gymnasticsCases();
    case "gymnastics-sweep":
      return gymnasticsCases(MotionBodies.SWEEP);
    case "martial":
      return martialArtCases();
    case "martial-sweep":
      return martialArtCases(MotionBodies.SWEEP);
    case "team-ball":
      return ballSportCases();
    case "team-ball-sweep":
      return ballSportCases(MotionBodies.SWEEP);
    case "baseball":
      return baseballCases();
    case "baseball-sweep":
      return baseballCases(MotionBodies.SWEEP);
    case "racket":
      return racketCases();
    case "racket-sweep":
      return racketCases(MotionBodies.SWEEP);
    case "swim":
      return swimCases();
    case "swim-sweep":
      return swimCases(MotionBodies.SWEEP);
    default:
      return undefined;
  }
}

function* jumpE1Captures(): Iterable<IMotionCaptureCase> {
    // One body at a time, so each body's sheets and verdicts are written as it finishes.
    for (const who of ["f-small", "m-average", "m-tall"] as const)
      yield* jumpCases(who);
  }

function* jumpE1SweepCaptures(): Iterable<IMotionCaptureCase> {
    for (const who of MotionBodies.SWEEP) yield* jumpCases(who);
  }
