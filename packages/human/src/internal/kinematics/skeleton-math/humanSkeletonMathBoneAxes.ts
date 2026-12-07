import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanJointCentres,
  IAutoMovieHumanSkeletonMath,
} from "@automovie/interface";

import { humanSegmentFrameUnit } from "../segment-frame/humanSegmentFrameUnit";

/**
 * Clinical axes of one bone from its rest direction d.
 *
 * Flexion turns d toward `flex`, abduction toward `abd` orthogonalized
 * against flexion, twist runs along d with the given sign.
 */
export function humanSkeletonMathBoneAxes(
  bone: string,
  d: AutoMovieVector3Tuple,
  byBone: Map<string, IAutoMovieHumanJointCentres.IJoint>,
): IAutoMovieHumanSkeletonMath.IAxes {
  const s: number = bone.startsWith("right") ? -1 : 1;
  const side: string = bone.startsWith("right") ? "right" : "left";
  function toward(
    flex: AutoMovieVector3Tuple,
    abd: AutoMovieVector3Tuple,
    twistSign: number,
  ): IAutoMovieHumanSkeletonMath.IAxes {
    const f: AutoMovieVector3Tuple = humanSegmentFrameUnit(
      AutoMovieEngineSolidVector.cross(d, perp(flex, d)),
    );
    const a0: AutoMovieVector3Tuple = humanSegmentFrameUnit(
      AutoMovieEngineSolidVector.cross(d, perp(abd, d)),
    );
    return {
      flexion: f,
      abduction: humanSegmentFrameUnit(
        AutoMovieEngineSolidVector.sub(
          a0,
          AutoMovieEngineSolidVector.scale(
            f,
            AutoMovieEngineSolidVector.dot(a0, f),
          ),
        ),
      ),
      twist: AutoMovieEngineSolidVector.scale(d, twistSign),
    };
  }
  function foot(): IAutoMovieHumanSkeletonMath.IAxes {
    const f: AutoMovieVector3Tuple = humanSegmentFrameUnit(
      AutoMovieEngineSolidVector.cross(d, perp(UP, d)),
    );
    return {
      flexion: f,
      abduction: AutoMovieEngineSolidVector.scale(d, -s),
      twist: AutoMovieEngineSolidVector.scale(
        humanSegmentFrameUnit(AutoMovieEngineSolidVector.cross(f, d)),
        -s,
      ),
    };
  }

  // Midline column and pelvis: flex forward, bend right, turn the face left.
  if (["hips", "spine", "chest", "neck", "atlas", "head"].includes(bone))
    return toward(FORWARD, AutoMovieEngineSolidVector.scale(LEFT, -1), -1);
  if (bone === "jaw") return toward(AutoMovieEngineSolidVector.scale(UP, -1), LEFT, 1);
  // A side's axes are the left's reflected as axial vectors (-M a for the
  // mirror M across the median plane), so a twist's sign flips with the side
  // and a pose and its side-swapped mirror move the skin as mirror images.
  if (bone.endsWith("Eye"))
    return {
      flexion: LEFT,
      abduction: AutoMovieEngineSolidVector.scale(FORWARD, s),
      twist: AutoMovieEngineSolidVector.scale(UP, -s),
    };
  if (bone.endsWith("Scapula"))
    return {
      flexion: AutoMovieEngineSolidVector.scale(FORWARD, -s),
      abduction: AutoMovieEngineSolidVector.scale(UP, s),
      twist: LEFT,
    };
  if (bone.endsWith("Shoulder")) return toward(FORWARD, UP, s);
  if (bone.endsWith("UpperArm") || bone.endsWith("UpperLeg"))
    return toward(FORWARD, AutoMovieEngineSolidVector.scale(LEFT, s), s);
  if (bone.endsWith("LowerArm")) return toward(FORWARD, AutoMovieEngineSolidVector.scale(LEFT, s), -s);
  if (bone.endsWith("LowerLeg"))
    return toward(AutoMovieEngineSolidVector.scale(FORWARD, -1), AutoMovieEngineSolidVector.scale(LEFT, s), s);
  if (
    bone.endsWith("Foot") ||
    bone.endsWith("Subtalar") ||
    bone.endsWith("Midfoot")
  )
    return foot();
  if (bone.includes("Hallux") || bone.includes("Toe"))
    return toward(
      AutoMovieEngineSolidVector.scale(UP, -1),
      AutoMovieEngineSolidVector.scale(LEFT, bone.includes("Hallux") ? -s : s),
      s,
    );

  // Hand and digits: palmar and radial directions of this hand at rest.
  function at(name: string): AutoMovieVector3Tuple {
    return byBone.get(`${side}${name}`)!.position;
  }
  const radial: AutoMovieVector3Tuple = humanSegmentFrameUnit(
    AutoMovieEngineSolidVector.sub(at("IndexProximal"), at("LittleProximal")),
  );
  const palmar: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.scale(
    humanSegmentFrameUnit(
      AutoMovieEngineSolidVector.cross(
        radial,
        humanSegmentFrameUnit(
          AutoMovieEngineSolidVector.sub(at("MiddleProximal"), at("Hand")),
        ),
      ),
    ),
    s,
  );
  if (bone.includes("Thumb"))
    return toward(
      AutoMovieEngineSolidVector.scale(radial, -1),
      palmar,
      bone.endsWith("Metacarpal") ? -s : s,
    );
  const ulnar: boolean = bone.includes("Ring") || bone.includes("Little");
  return toward(
    palmar,
    AutoMovieEngineSolidVector.scale(radial, ulnar ? -1 : 1),
    s,
  );
}

/**
 * Body directions of the registered frame.
 */
const FORWARD: AutoMovieVector3Tuple = [1, 0, 0];

const UP: AutoMovieVector3Tuple = [0, 1, 0];

const LEFT: AutoMovieVector3Tuple = [0, 0, 1];

/**
 * Component of v orthogonal to unit n.
 */
function perp(
  v: AutoMovieVector3Tuple,
  n: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  return AutoMovieEngineSolidVector.sub(
    v,
    AutoMovieEngineSolidVector.scale(n, AutoMovieEngineSolidVector.dot(v, n)),
  );
}
