import * as THREE from "three";

import type { IHumanCaptureAction } from "../IHumanCaptureAction";
import type { IHumanCaptureFraming } from "../IHumanCaptureFraming";
import type { IHumanCaptureGroup } from "../IHumanCaptureGroup";
import type { IHumanCaptureRegion } from "../IHumanCaptureRegion";
import type { IHumanCaptureShot } from "../IHumanCaptureShot";
import type { IHumanCaptureSurveyed } from "../IHumanCaptureSurveyed";
import { faceHumanCaptureAction } from "../faceHumanCaptureAction";
import { humanCaptureSphereDistance } from "../humanCaptureSphereDistance";
import { listHumanCaptureShots } from "../listHumanCaptureShots";
import type { IHumanCapturePhrase } from "../viseme/IHumanCapturePhrase";
import { listHumanPhraseActions } from "../viseme/listHumanPhraseActions";
import { prepareHumanCapturePhrase } from "../viseme/prepareHumanCapturePhrase";
import { weighHumanFace } from "../weighHumanFace";
import type { IHumanCaptureStudio } from "./IHumanCaptureStudio";

/**
 * Compare dressed adults at one distance under the same lamps.
 *
 * Only the heights of the close-ups follow the stated stature. A different
 * shoulder span, hairstyle or expression must never change the magnification.
 * Keep the camera outside the whole figure even for a detail of the face.
 *
 * @param stature Standing height in millimetres.
 * @reference Bryan et al. (2012), doi:10.1371/journal.pone.0045301, viewing distance and facial perspective.
 */
export function prepareHumanPortraitStudio(stature: number): IHumanCaptureStudio {
  // The studio covers two metres above the floor with a decimetre at both ends.
  const centre: THREE.Vector3 = new THREE.Vector3(0, 1, 0);
  const radius: number = 1.1;
  const overview: number = humanCaptureSphereDistance(radius);
  const body: IHumanCaptureFraming = { centre, distance: overview };
  const top: number = stature / 1000;
  // Frame the upper metre and the upper 30 cm, including room above the crown.
  const upper: IHumanCaptureFraming = {
    centre: new THREE.Vector3(0, top - 0.45, 0),
    distance: humanCaptureSphereDistance(0.55), overview,
  };
  const face: IHumanCaptureFraming = {
    centre: new THREE.Vector3(0, top - 0.12, 0),
    distance: humanCaptureSphereDistance(0.24), overview,
  };
  const phrase: IHumanCapturePhrase = prepareHumanCapturePhrase();
  return {
    centre, radius, fps: phrase.fps,
    read(region: IHumanCaptureShot["region"]): IHumanCaptureFraming {
      if (region === "body") return body;
      if (typeof region !== "string") {
        if (region.name === "upper") return upper;
        if (region.name === "face") return face;
      }
      throw new Error("A portrait frames the body, upper body or face.");
    },
    shots(pose: IHumanCaptureSurveyed["pose"]): readonly IHumanCaptureShot[] {
      const neutral: IHumanCaptureAction = pose("neutral");
      const around: readonly string[] = ["front", "front-right", "right", "left", "back", "front-left"];
      const bust: IHumanCaptureRegion = { name: "upper", from: around };
      const expressions: IHumanCaptureAction[] = [
        "happy", "angry", "sad", "surprised", "aa", "ou", "ee", "oh", "blink", "blinkLeft", "blinkRight",
      ].map((name: string): IHumanCaptureAction => faceHumanCaptureAction(name, weighHumanFace(name), neutral.pose));
      const groups: readonly IHumanCaptureGroup[] = [
        { actions: [neutral], of: ["face", bust, "body"], from: around },
        { actions: [neutral], of: ["face"], from: ["above", "front-below"] },
        { actions: [pose("head-turned-jaw-open"), { ...neutral, name: "return" }],
          of: ["face", bust], from: ["front", "front-right", "right"] },
        { actions: [...expressions, faceHumanCaptureAction("eyeBlinkLeft 0.5", { eyeBlinkLeft: 0.5 }, neutral.pose)],
          of: ["face"], from: ["front", "front-right"] },
        { actions: listHumanPhraseActions(phrase, "speech", neutral.pose), of: ["face"], from: ["front"], clip: true },
      ];
      return listHumanCaptureShots(groups);
    },
  };
}
