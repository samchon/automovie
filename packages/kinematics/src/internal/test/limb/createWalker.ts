import type { IAutoMovieRig, IAutoMovieRigAxis, IAutoMovieRigJoint, IAutoMovieVector3 } from "@automovie/interface";

import { TRIAL_ORIGIN } from "../trial/TRIAL_ORIGIN";

/**
 * The chains of prepareLimbFit at 0f50041a8a, with the orthogonal axes of
 * its right side stated on the rig. Shoulder abduction is relative to 90
 * degrees, the angle of the outstretched arm. All other axes rest at zero.
 */
export function createWalker(options: {
  readonly locked?: boolean;
  readonly hand?: IAutoMovieVector3;
  readonly pole?: IAutoMovieVector3;
  readonly side?: IAutoMovieVector3;
} = {}): IAutoMovieRig {
  const joint = (parent: string, child: string, position: IAutoMovieVector3, axes: readonly IAutoMovieRigAxis[]): IAutoMovieRigJoint =>
    ({ id: child, parent, child, frame: { ...TRIAL_ORIGIN, position }, motion: { type: "axes", axes } });
  const turn = (id: string, x: number, y: number, z: number, least = -180, most = 180): IAutoMovieRigAxis =>
    ({ id, direction: { x, y, z }, motion: "turn", range: { least, most }, rest: 0 });
  const hand = options.hand ?? { x: -0.3, y: 0, z: 0 };
  const legs = ["left", "right"] as const;
  const joints: IAutoMovieRigJoint[] = [
    joint("root", "hips", { x: 0, y: 0.9, z: 0 }, []),
    joint("hips", "rightUpperArm", TRIAL_ORIGIN.position, [
      turn("abduction", 0, 0, -1, -90, 90), turn("flexion", 0, 1, 0), turn("twist", -1, 0, 0),
    ]),
    joint("rightUpperArm", "rightLowerArm", { x: -0.3, y: 0, z: 0 }, [turn("flexion", 0, 1, 0, 0, 150), turn("twist", 1, 0, 0)]),
    joint("rightLowerArm", "rightHand", hand, [turn("flexion", 0, 0, 1, -80, 80), turn("abduction", 0, 1, 0, -30, 30), turn("twist", 1, 0, 0, 0, 0)]),
  ];
  for (const side of legs) {
    const sign = side === "right" ? -1 : 1;
    const axes = [turn("flexion", -1, 0, 0), turn("abduction", 0, 0, sign), turn("twist", 0, sign, 0)];
    const locked = options.locked && side === "right";
    joints.push(
      joint("hips", side + "UpperLeg", { x: 0.1 * sign, y: 0, z: 0 }, locked ? axes.map((axis) => ({ ...axis, range: { least: 0, most: 0 } })) : axes),
      joint(side + "UpperLeg", side + "LowerLeg", { x: 0, y: -0.4, z: 0 }, [turn("flexion", 1, 0, 0, 0, 150)]),
      joint(side + "LowerLeg", side + "Foot", { x: 0, y: -0.4, z: 0 }, axes),
    );
  }
  const site = (id: string, link: string, position: IAutoMovieVector3) => ({
    id, on: { type: "link" as const, id: link, frame: { ...TRIAL_ORIGIN, position } }, surface: { type: "point" as const },
  });
  return {
    id: "walker", type: "rig", joints, materials: [{ id: "skin", friction: 0.8 }],
    links: ["root", ...joints.map(({ child }) => child)].map((id) => ({
      id, mass: null, solids: id === "rightHand" ? [
        { kind: "sphere", id: "palm", material: "skin", radius: 0.05, transform: TRIAL_ORIGIN },
      ] : [],
    })),
    sites: [
      site("grip", "rightHand", { x: -0.07, y: 0, z: 0 }),
      site("wrist", "rightHand", TRIAL_ORIGIN.position),
      site("ankle", "rightFoot", TRIAL_ORIGIN.position),
      site("front", "rightFoot", { x: 0, y: 0, z: 0.1 }),
      site("sole", "rightFoot", { x: 0, y: -0.1, z: 0 }),
    ],
    ends: [
      { id: "arm", site: "wrist", from: "hips", rest: { ...TRIAL_ORIGIN, position: { ...hand, x: hand.x - 0.3 } },
        ...(options.pole && { bend: { type: "toward", joint: "rightLowerArm", direction: options.pole } }) },
      { id: "leg", site: "ankle", from: "hips", rest: { ...TRIAL_ORIGIN, position: { x: -0.1, y: -0.8, z: 0 } },
        ...(options.side && { bend: { type: "toward", joint: "rightLowerLeg", direction: options.side } }) },
    ],
  };
}
