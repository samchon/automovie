import type { IAutoMovieRig, IAutoMovieRigAxis, IAutoMovieRigJoint } from "@automovie/interface";

import { TRIAL_ORIGIN } from "./TRIAL_ORIGIN";

/**
 * The two skeletons of the 0.6 m walk at 0f50041a8a and before b20d59cc4a.
 * Their root is on the floor. The ankles stand 0.1 m above it at rest.
 */
export function createLimbWalker(layout: "flat" | "marked"): IAutoMovieRig {
  const joint = (parent: string, child: string, x: number, y: number, axes: readonly IAutoMovieRigAxis[]): IAutoMovieRigJoint =>
    ({ id: child, parent, child, frame: { ...TRIAL_ORIGIN, position: { x, y, z: 0 } }, motion: { type: "axes", axes } });
  const turn = (id: string, x: number, y: number, z: number): IAutoMovieRigAxis =>
    ({ id, direction: { x, y, z }, motion: "turn", rest: 0, range: null });
  const sides = ["left", "right"] as const;
  const joints: IAutoMovieRigJoint[] = [joint("root", "hips", 0, 0.9, [])];
  for (const side of sides) {
    const sign: number = side === "left" ? 1 : -1;
    const axes = [turn("flexion", -1, 0, 0), turn("abduction", 0, 0, sign), turn("twist", 0, sign, 0)];
    joints.push(
      joint("hips", side + "UpperLeg", 0.1 * sign, 0, axes),
      joint(side + "UpperLeg", side + "LowerLeg", 0, -0.4, [{ ...turn("flexion", 1, 0, 0), range: { least: 0, most: 150 } }]),
      joint(side + "LowerLeg", side + "Foot", 0, -0.4, axes),
    );
    if (layout === "marked") {
      joints.push(joint("hips", side + "UpperArm", 0.2 * sign, 0.5, []));
      joints.push(joint(side + "UpperArm", side + "LowerArm", 0, -0.3, []));
    }
  }
  if (layout === "flat") joints.push(
    joint("hips", "rightUpperArm", 0, 0, []),
    joint("rightUpperArm", "rightLowerArm", -0.3, 0, []),
    joint("rightLowerArm", "rightHand", -0.3, 0, []),
  );
  const sockets = { Sole: 0, Heel: -0.1, Ball: layout === "flat" ? 0 : 0.08, Toe: layout === "flat" ? 0.1 : 0.14 };
  return {
    type: "rig", id: "walker",
    links: ["root", ...joints.map(({ child }) => child)].map((id) => ({ id, mass: null, solids: [] })),
    joints,
    materials: [{ id: "sole", friction: 0.8 }],
    sites: sides.flatMap((side) => Object.entries(sockets).map(([part, z]) => ({
      id: side + part, material: "sole", surface: { type: "point" as const },
      on: {
        type: "link" as const, id: side + "Foot",
        frame: { position: { x: 0, y: -0.1, z }, rotation: { x: 0, y: 0, z: 1, w: 0 } },
      },
    }))),
  };
}
