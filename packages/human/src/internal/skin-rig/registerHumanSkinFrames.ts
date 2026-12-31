import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieHumanJointName,
  AutoMovieVector3Tuple,
  IAutoMovieHumanSharedSkeleton,
} from "@automovie/interface";

import type { IAutoMovieHumanSegmentFrame } from "../../typings/IAutoMovieHumanSegmentFrame";
import { humanSegmentFrameFromYZ } from "../kinematics/segment-frame/humanSegmentFrameFromYZ";

/**
 * Segment frames of the native bind in the skin's space: millimetres, +X
 * forward, +Y up and +Z right.
 *
 * The conventions are those of Wu et al. (2002, 2005). The joint centres are
 * the bind's own. The knuckles supply the forearm's radial direction in place
 * of the styloids. The shin's lateral axis follows the malleoli.
 *
 * @param malleoli Each foot's line from the medial to the lateral malleolus,
 *   along and across its heading (`humanMalleolarLine`).
 */
export function registerHumanSkinFrames(
  bind: readonly IAutoMovieHumanSharedSkeleton.ILine[],
  malleoli: Readonly<Record<"left" | "right", readonly [ahead: number, outward: number]>>,
): {
  frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>;
  leftFrames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>;
} {
  const centres: Map<AutoMovieHumanJointName, AutoMovieVector3Tuple> = new Map();
  const ends: Map<AutoMovieHumanJointName, AutoMovieVector3Tuple> = new Map();
  for (const { stations } of bind)
    stations.forEach(({ position, joints }, i) => {
      const next: IAutoMovieHumanSharedSkeleton.IStation | undefined = stations[i + 1];
      for (const joint of joints) {
        centres.set(joint, turn(position));
        if (next) ends.set(joint, turn(next.position));
      }
    });
  const point = (joint: AutoMovieHumanJointName): AutoMovieVector3Tuple => read(
    centres,
    joint,
  );
  const end = (joint: AutoMovieHumanJointName): AutoMovieVector3Tuple => read(
    ends,
    joint,
  );

  const limb = (
    side: "left" | "right",
  ): Map<string, IAutoMovieHumanSegmentFrame> => {
    const result: Map<string, IAutoMovieHumanSegmentFrame> = new Map();
    const sign: number = side === "right" ? 1 : -1;
    const [shoulder, elbow, wrist] = [
      point(`${side}UpperArm`),
      point(`${side}LowerArm`),
      point(`${side}Hand`),
    ];
    // From the little finger's knuckle to the index finger's, turned to the right on both sides.
    const radial: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(
      AutoMovieGeometrySolidVector.sub(point(`${side}IndexProximal`), point(`${side}LittleProximal`)),
      sign,
    );
    result.set("eye", parallel(point(`${side}Eye`)));
    result.set("clavicle", parallel(point(`${side}Shoulder`)));
    result.set(
      "humerus",
      ahead(shoulder, AutoMovieGeometrySolidVector.sub(shoulder, elbow), AutoMovieGeometrySolidVector.sub(wrist, elbow)),
    );
    result.set(
      "forearm",
      humanSegmentFrameFromYZ(elbow, AutoMovieGeometrySolidVector.sub(elbow, wrist), radial),
    );
    const palm: IAutoMovieHumanSegmentFrame =
      humanSegmentFrameFromYZ(
        wrist,
        AutoMovieGeometrySolidVector.sub(wrist, point(`${side}MiddleProximal`)),
        radial,
      );
    result.set("hand", palm);
    for (
      const [digit, role] of
      [
        ["Index", "index"],
        ["Middle", "middle"],
        ["Ring", "ring"],
        ["Little", "pinky"],
      ] as const
    ) {
      let hint: AutoMovieVector3Tuple = palm.axes[2];
      for (
        const [segment, key] of
        [
          ["Proximal", "proximal"],
          ["Intermediate", "middle"],
          ["Distal", "distal"],
        ] as const
      ) {
        const joint = `${side}${digit}${segment}` as const;
        const frame: IAutoMovieHumanSegmentFrame = humanSegmentFrameFromYZ(
          point(joint),
          AutoMovieGeometrySolidVector.sub(point(joint), end(joint)),
          hint,
        );
        result.set(`${role}.${key}`, frame);
        hint = frame.axes[2];
      }
    }
    // The thumb's first palmar axis points toward the ulnar side.
    let hint: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(palm.axes[2], -sign);
    for (const segment of ["Metacarpal", "Proximal", "Distal"] as const) {
      const joint = `${side}Thumb${segment}` as const;
      const frame: IAutoMovieHumanSegmentFrame = ahead(
        point(joint),
        AutoMovieGeometrySolidVector.sub(point(joint), end(joint)),
        hint,
      );
      result.set(`thumb.${segment.toLowerCase()}`, frame);
      hint = frame.axes[0];
    }

    const [hip, knee, ankle] = [
      point(`${side}UpperLeg`),
      point(`${side}LowerLeg`),
      point(`${side}Foot`),
    ];
    const floor: IAutoMovieHumanSegmentFrame = ahead(
      ankle,
      [0, 1, 0],
      AutoMovieGeometrySolidVector.sub(point(`${side}Toe2Proximal`), ankle),
    );
    // The standing femur faces forward.
    result.set("femur", ahead(hip, AutoMovieGeometrySolidVector.sub(hip, knee), [1, 0, 0]));
    const [forward, outward] = malleoli[side];
    const shin: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(knee, ankle);
    result.set(
      "tibia",
      humanSegmentFrameFromYZ(
        knee,
        shin,
        AutoMovieGeometrySolidVector.combine([
          [sign * forward, floor.axes[0]],
          [outward, floor.axes[2]],
        ]),
      ),
    );
    result.set("foot", floor);
    return result;
  };
  const frames: Map<string, IAutoMovieHumanSegmentFrame> = limb("right");
  for (const [name, joint] of [
    ["pelvis", "hips"], ["spine", "spine"], ["chest", "chest"], ["thorax", "neck"], ["head", "head"],
  ] as const) frames.set(name, parallel(point(joint)));
  return { frames, leftFrames: limb("left") };
}

function read(
  table: ReadonlyMap<AutoMovieHumanJointName, AutoMovieVector3Tuple>, joint: AutoMovieHumanJointName,
): AutoMovieVector3Tuple {
  const value: AutoMovieVector3Tuple | undefined = table.get(joint);
  if (!value) throw new RangeError(`Missing bind station: ${joint}`);
  return value;
}

function turn(
  { x, y, z }: { x: number; y: number; z: number },
): AutoMovieVector3Tuple {
  return [1000 * z, 1000 * y, -1000 * x];
}

function parallel(origin: AutoMovieVector3Tuple): IAutoMovieHumanSegmentFrame {
  return {
    origin,
    axes: [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ],
  };
}

/** A frame from an exact Y and a hint for X. */
function ahead(
  origin: AutoMovieVector3Tuple, y: AutoMovieVector3Tuple, x: AutoMovieVector3Tuple,
): IAutoMovieHumanSegmentFrame {
  return humanSegmentFrameFromYZ(origin, y, AutoMovieGeometrySolidVector.cross(x, y));
}
