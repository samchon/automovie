import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieGarmentWearer,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanSkinPlane } from "./IHumanSkinPlane";
import { findHumanSkinTape } from "./findHumanSkinTape";
import { prepareHumanSkinContours } from "./prepareHumanSkinContours";

/**
 * State the parts of a person that cloth goes round.
 *
 * Each part has the line of its joints and a taut tape around the skin, square to
 * that line at the middle of its first bone. A part whose joints or skin are absent
 * is left out. The trunk's line begins between the hip joints and a leg's at the
 * foot, so levels rise along both. An arm's begins at the shoulder.
 *
 * @param front Way that a joint's segment looks now. In the neutral stance all look
 *   forward.
 */
export function stateGarmentRings(
  wearer: IAutoMovieGarmentWearer,
  front: (joint: AutoMovieHumanoidBone) => IAutoMovieVector3,
): NonNullable<IAutoMovieGarmentWearer["rings"]> {
  const { joints, positions } = wearer;
  const cut = prepareHumanSkinContours(wearer);
  const found: Record<string, NonNullable<IAutoMovieGarmentWearer["rings"]>[string]> = {};
  function state(
    name: string,
    joint: AutoMovieHumanoidBone,
    way: readonly (IAutoMovieVector3 | undefined)[],
  ): void {
    const line: IAutoMovieVector3[] = [];
    for (const point of way) {
      if (!point) return;
      if (!line.length || V.distance(line[line.length - 1]!, point) > 0)
        line.push(point);
    }
    if (line.length < 2) return;
    const [from, to] = line as [IAutoMovieVector3, IAutoMovieVector3];
    const middle: IAutoMovieVector3 = V.scale(V.add(from, to), 0.5);
    const up: IAutoMovieVector3 = V.normalize(V.subtract(to, from));
    const ahead: IAutoMovieVector3 = front(joint);
    const across: IAutoMovieVector3 = V.cross(up, ahead);
    if (!(V.length(across) > 0)) return;
    const left: IAutoMovieVector3 = V.normalize(across);
    const plane: IHumanSkinPlane = { up, left, front: V.cross(left, up) };
    const tape = findHumanSkinTape(cut(middle, up), middle, plane);
    if (!tape || tape.hull.length < 3) return;
    found[name] = {
      points: tape.hull.map(({ x, y }) =>
        V.addScaled(V.addScaled(middle, plane.left, x), plane.front, y)),
      line,
      front: ahead,
    };
  }

  const { neck, head, leftUpperLeg, rightUpperLeg } = joints;
  state("trunk", "spine", [
    leftUpperLeg && rightUpperLeg && V.scale(V.add(leftUpperLeg, rightUpperLeg), 0.5),
    joints.spine,
    joints.chest,
    ...(joints.upperChest ? [joints.upperChest] : []),
    neck,
  ]);
  state("neck", "neck", [neck, head]);
  if (neck && head) {
    const up: IAutoMovieVector3 = V.normalize(V.subtract(head, neck));
    let crown: number = 0;
    for (let i: number = 0; i < positions.length; i += 3)
      crown = Math.max(
        crown,
        V.dot(up, V.subtract(
          { x: positions[i]!, y: positions[i + 1]!, z: positions[i + 2]! },
          head,
        )),
      );
    state("head", "head", [head, V.addScaled(head, up, crown)]);
  }
  for (const side of ["left", "right"] as const) {
    state(`${side}Arm`, `${side}UpperArm`, [
      joints[`${side}UpperArm`],
      joints[`${side}LowerArm`],
      joints[`${side}Hand`],
    ]);
    state(`${side}Leg`, `${side}LowerLeg`, [
      joints[`${side}Foot`],
      joints[`${side}LowerLeg`],
      joints[`${side}UpperLeg`],
    ]);
  }
  return found;
}
