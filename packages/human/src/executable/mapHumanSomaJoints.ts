import type { AutoMovieSkinJoint } from "@automovie/interface";

/** SOMA-X's joint names and the joints of ours that carry them. */
export function mapHumanSomaJoints(): Map<string, AutoMovieSkinJoint> {
  const joints: Map<string, AutoMovieSkinJoint> = new Map([
    ["Root", "hips"],
    ["Hips", "hips"],
    ["Spine1", "spine"],
    ["Spine2", "chest"],
    ["Chest", "upperChest"],
    ["Neck1", "neck"],
    ["Neck2", "neck"],
    // Facial controls belong to the independently registered face.
    ...["Head", "HeadEnd", "Jaw", "LeftEye", "RightEye"].map(
      (name: string): [string, AutoMovieSkinJoint] => [name, "head"],
    ),
  ] satisfies [string, AutoMovieSkinJoint][]);
  for (const [prefix, side] of [["Left", "left"], ["Right", "right"]] as const) {
    const set = (name: string, bone: string): void => {
      joints.set(prefix + name, `${side}${bone}` as AutoMovieSkinJoint);
    };
    set("Shoulder", "Shoulder");
    for (const [name, bone] of [
      ["Arm", "UpperArm"],
      ["ForeArm", "LowerArm"],
      ["Leg", "UpperLeg"],
      ["Shin", "LowerLeg"],
    ] as const) {
      set(name, bone);
      for (const i of [1, 2, 3, 4]) set(`${name}Twist${i}`, `${bone}Twist${i}`);
    }
    set("Hand", "Hand");
    set("Foot", "Foot");
    set("ToeBase", "Toes");
    set("ToeEnd", "Toes");
    for (const [i, part] of ["Metacarpal", "Proximal", "Distal"].entries())
      set(`HandThumb${i + 1}`, `Thumb${part}`);
    set("HandThumbEnd", "ThumbDistal");
    for (const [name, finger] of [
      ["Index", "Index"],
      ["Middle", "Middle"],
      ["Ring", "Ring"],
      ["Pinky", "Little"],
    ] as const) {
      // Joint 1 is the metacarpal's, which a Human's hand carries whole.
      set(`Hand${name}1`, "Hand");
      for (const [i, part] of ["Proximal", "Intermediate", "Distal"].entries())
        set(`Hand${name}${i + 2}`, finger + part);
      set(`Hand${name}End`, `${finger}Distal`);
    }
  }
  return joints;
}
