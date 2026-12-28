import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieGarmentWearer,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_FINGERS } from "../model/HUMAN_FINGERS";
import { HUMAN_SURFACE_PARTS } from "../skin-rig/HUMAN_SURFACE_PARTS";
import type { IHumanSkinPlane } from "./IHumanSkinPlane";
import { findHumanSkinTape } from "./findHumanSkinTape";
import { prepareHumanSkinContours } from "./prepareHumanSkinContours";

/**
 * State the parts of a person that cloth goes round.
 *
 * Each part has the line of its joints and a taut tape around the skin, square to
 * that line at the middle of its first bone. A part whose joints or skin are absent
 * is left out. The trunk's line begins between the hip joints and a leg's at the
 * foot, so levels rise along both. An arm's begins at the shoulder, a hand's at the wrist and
 * a finger's at its first joint. A hand and its fingers look where the palm does.
 *
 * @param front Way that a joint's segment looks now. In the neutral stance all look
 *   forward.
 * @param owner Material chart of a vertex in this wearer's row order.
 * @param cut A prepared reader for the same positions and physical seams.
 */
export function stateGarmentRings(
  wearer: IAutoMovieGarmentWearer,
  front: (joint: string) => IAutoMovieVector3,
  owner: (vertex: number) => string,
  cut: ReturnType<typeof prepareHumanSkinContours> = prepareHumanSkinContours(wearer),
): NonNullable<IAutoMovieGarmentWearer["rings"]> {
  const { joints, positions } = wearer;
  const scalp = (vertex: number): boolean => HUMAN_SURFACE_PARTS.head!.owners.includes(
    owner(vertex),
  );
  const found: Record<string, NonNullable<IAutoMovieGarmentWearer["rings"]>[string]> = {};
  function state(
    name: string,
    ahead: IAutoMovieVector3,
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
    const across: IAutoMovieVector3 = V.cross(up, ahead);
    if (!(V.length(across) > 0)) return;
    const left: IAutoMovieVector3 = V.normalize(across);
    const plane: IHumanSkinPlane = { up, left, front: V.cross(left, up) };
    const contours = cut(middle, up);
    const tape = findHumanSkinTape(name === "head" ? contours.filter((
      { faces },
    ) =>
      faces.some((face) => scalp(wearer.indices[3 * face]!) ||
        scalp(wearer.indices[3 * face + 1]!) || scalp(wearer.indices[3 * face + 2]!))) : contours, middle, plane);
    if (!tape || tape.hull.length < 3) return;
    found[name] = {
      points: tape.hull.map(({ x, y }) =>
        V.addScaled(V.addScaled(middle, plane.left, x), plane.front, y)),
      line,
      front: ahead,
    };
  }

  const { neck, head, leftUpperLeg, rightUpperLeg } = joints;
  state("trunk", front("spine"), [
    leftUpperLeg && rightUpperLeg && V.scale(V.add(leftUpperLeg, rightUpperLeg), 0.5),
    joints.spine,
    joints.chest,
    ...(joints.upperChest ? [joints.upperChest] : []),
    neck,
  ]);
  state("neck", front("neck"), [neck, head]);
  if (neck && head) {
    const up: IAutoMovieVector3 = V.normalize(V.subtract(head, neck));
    let crown: number = 0;
    // A raised hand can stand higher than the crown along the head axis.
    for (let i: number = 0; i < positions.length; i += 3) {
      if (!scalp(i / 3)) continue;
      crown = Math.max(
        crown,
        V.dot(up, V.subtract(
          { x: positions[i]!, y: positions[i + 1]!, z: positions[i + 2]! },
          head,
        )),
      );
    }
    if (crown > 0)
      state("head", front("head"), [head, V.addScaled(head, up, crown)]);
  }
  for (const side of ["left", "right"] as const) {
    const [wrist, index, middle, little] =
      [`${side}Hand`, `${side}IndexProximal`, `${side}MiddleProximal`, `${side}LittleProximal`].map(
        (name) => joints[name],
      );
    state(`${side}Arm`, front(`${side}UpperArm`), [
      joints[`${side}UpperArm`],
      joints[`${side}LowerArm`],
      wrist,
    ]);
    state(`${side}Leg`, front(`${side}LowerLeg`), [
      joints[`${side}Foot`],
      joints[`${side}LowerLeg`],
      joints[`${side}UpperLeg`],
    ]);
    if (!wrist || !index || !middle || !little) continue;
    const palm: IAutoMovieVector3 = V.scale(
      V.cross(V.subtract(little, index), V.subtract(middle, wrist)),
      side === "left" ? 1 : -1,
    );
    if (!(V.length(palm) > 0)) continue;
    const ahead: IAutoMovieVector3 = V.normalize(palm);
    state(`${side}Hand`, ahead, [wrist, middle]);
    for (const { name, phalanges } of HUMAN_FINGERS) {
      const way = phalanges.map(
        (phalanx) => joints[`${side}${name}${phalanx}`],
      );
      const [before, last] = way.slice(-2);
      // No joint ends a finger. Its last bone and pad reach about as far as the bone before.
      state(`${side}${name}`, ahead, [
        ...way,
        before && last && V.addScaled(last, V.subtract(last, before), 1),
      ]);
    }
  }
  return found;
}
