import {
  AutoMovieGeometryPlanarGeometry,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieGarmentWearer,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_FINGERS } from "../model/HUMAN_FINGERS";
import { HUMAN_SURFACE_PARTS } from "../skin-rig/HUMAN_SURFACE_PARTS";
import { humanNailOwner } from "../skin-rig/humanNailOwner";
import type { IHumanSkinContour } from "./IHumanSkinContour";
import type { IHumanSkinPlane } from "./IHumanSkinPlane";
import { findHumanSkinTape } from "./findHumanSkinTape";
import { prepareHumanSkinContours } from "./prepareHumanSkinContours";

// A digit's crease and extensor use the same joint line as its pad.
const DIGITS: Map<string, string> = new Map([
  [HUMAN_SURFACE_PARTS.thenarPad!.owners[0], "leftThumb"],
  [HUMAN_SURFACE_PARTS.thenarPad!.owners[1]!, "rightThumb"],
]);
for (const { name } of HUMAN_FINGERS) {
  const key = name === "Little" ? "pinky" : name.toLowerCase();
  for (const suffix of ["", "Crease", "Extensor"]) {
    const [left, right] = HUMAN_SURFACE_PARTS[key + suffix]!.owners;
    DIGITS.set(left, "left" + name);
    DIGITS.set(right!, "right" + name);
    if (!suffix) {
      DIGITS.set(humanNailOwner(left), "left" + name);
      DIGITS.set(humanNailOwner(right!), "right" + name);
    }
  }
}

/**
 * State the parts of a person that cloth goes round.
 *
 * Each part has the line of its joints and a taut tape around the skin, square to
 * that line at the middle of its first bone. A part whose joints or skin are absent
 * is left out. The trunk's line begins between the hip joints and a leg's at the
 * foot, so levels rise along both. An arm's begins at the shoulder, a hand's at the wrist and
 * a finger's at its first joint. Fingers start facing the palm's way. Each
 * carries that direction with its first bone as the hand closes.
 *
 * @param front Rotate a rest direction with a segment, defaulting to body front.
 * @param owner Material chart of a vertex in this wearer's row order.
 * @param cut A prepared reader for the same positions and physical seams.
 * @param rest Neutral joints when reading a posed surface.
 */
export function stateGarmentRings(
  wearer: IAutoMovieGarmentWearer,
  front: (joint: string, direction?: IAutoMovieVector3) => IAutoMovieVector3,
  owner: (vertex: number) => string,
  cut: ReturnType<typeof prepareHumanSkinContours> = prepareHumanSkinContours(wearer),
  rest?: IAutoMovieGarmentWearer["joints"],
): NonNullable<IAutoMovieGarmentWearer["rings"]> {
  const { joints, positions } = wearer;
  const scalp = (vertex: number): boolean => HUMAN_SURFACE_PARTS.head!.owners.includes(
    owner(vertex),
  );
  const found: Record<string, NonNullable<IAutoMovieGarmentWearer["rings"]>[string]> = {};
  // A placement needs only the tape. On the first request for carrying
  // support, index all digit charts in the original triangle order once.
  let supports: Map<string, number[]> | undefined;
  function facesOf(name: string): readonly number[] {
    if (!supports) {
      supports = new Map();
      for (let i = 0; i < wearer.indices.length; ++i) {
        const digit = DIGITS.get(owner(wearer.indices[i]!));
        if (!digit) continue;
        let faces = supports.get(digit);
        if (!faces) supports.set(digit, faces = []);
        const face = Math.floor(i / 3);
        if (faces.at(-1) !== face) faces.push(face);
      }
    }
    return supports.get(name) ?? [];
  }
  function state(
    name: string,
    ahead: IAutoMovieVector3,
    way: readonly (IAutoMovieVector3 | undefined)[],
    finger = false,
  ): void {
    const line: IAutoMovieVector3[] = [];
    for (const point of way) {
      if (!point) return;
      if (!line.length || AutoMovieGeometryVector3.distance(line[line.length - 1]!, point) > 0)
        line.push(point);
    }
    if (line.length < 2) return;
    const [from, to] = line as [IAutoMovieVector3, IAutoMovieVector3];
    const middle: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.add(from, to), 0.5);
    const up: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.subtract(to, from));
    const across: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(up, ahead);
    if (!(AutoMovieGeometryVector3.length(across) > 0)) return;
    const left: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(across);
    const plane: IHumanSkinPlane = { up, left, front: AutoMovieGeometryVector3.cross(left, up) };
    const contours = cut(middle, up);
    // The closest hull may be an adjacent finger when this one is absent.
    // A common arm chart can support an unnamed digit, but it must actually
    // enclose the joint line. Prefer the digit's own chart when present.
    let candidates: readonly IHumanSkinContour[] = contours;
    if (finger) {
      const named: IHumanSkinContour[] = [];
      const common: IHumanSkinContour[] = [];
      for (const contour of contours) {
        let pooled = false, other = false;
        const matches = contour.faces.some((face) => {
          for (let k = 0; k < 3; ++k) {
            const chart = owner(wearer.indices[3 * face + k]!);
            const digit = DIGITS.get(chart);
            if (digit === name) return true;
            if (digit) other = true;
            if (HUMAN_SURFACE_PARTS.arm!.owners.includes(chart)) pooled = true;
          }
          return false;
        });
        if (matches) named.push(contour);
        else if (pooled && !other) common.push(contour);
      }
      candidates = named.length ? named : common;
    }
    const tape = findHumanSkinTape(name === "head" ? contours.filter((
      { faces },
    ) =>
      faces.some((face) => scalp(wearer.indices[3 * face]!) ||
        scalp(wearer.indices[3 * face + 1]!) || scalp(wearer.indices[3 * face + 2]!))) : candidates, middle, plane);
    if (!tape || tape.hull.length < 3) return;
    if (finger && AutoMovieGeometryPlanarGeometry.placeInRing({ x: 0, y: 0 }, tape.hull) <= 0) return;
    found[name] = {
      points: tape.hull.map(({ x, y }) =>
        AutoMovieGeometryVector3.addScaled(AutoMovieGeometryVector3.addScaled(middle, plane.left, x), plane.front, y)),
      line,
      front: ahead,
    };
    if (finger)
      Object.defineProperty(found[name]!, "faces", {
        enumerable: true,
        get: () => facesOf(name),
      });
  }

  const { neck, head, leftUpperLeg, rightUpperLeg } = joints;
  state("trunk", front("spine"), [
    leftUpperLeg && rightUpperLeg && AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.add(leftUpperLeg, rightUpperLeg), 0.5),
    joints.spine,
    joints.chest,
    ...(joints.upperChest ? [joints.upperChest] : []),
    neck,
  ]);
  state("neck", front("neck"), [neck, head]);
  if (neck && head) {
    const up: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.subtract(head, neck));
    let crown: number = 0;
    // A raised hand can stand higher than the crown along the head axis.
    for (let i: number = 0; i < positions.length; i += 3) {
      if (!scalp(i / 3)) continue;
      crown = Math.max(
        crown,
        AutoMovieGeometryVector3.dot(up, AutoMovieGeometryVector3.subtract(
          { x: positions[i]!, y: positions[i + 1]!, z: positions[i + 2]! },
          head,
        )),
      );
    }
    if (crown > 0)
      state("head", front("head"), [head, AutoMovieGeometryVector3.addScaled(head, up, crown)]);
  }
  for (const side of ["left", "right"] as const) {
    const wrist = joints[`${side}Hand`], middle = joints[`${side}MiddleProximal`];
    const neutral = rest ?? joints;
    const [base, index, centre, little] =
      [`${side}Hand`, `${side}IndexProximal`, `${side}MiddleProximal`, `${side}LittleProximal`].map(
        (name) => neutral[name],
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
    const palm = base && index && centre && little && AutoMovieGeometryVector3.scale(
      AutoMovieGeometryVector3.cross(AutoMovieGeometryVector3.subtract(little, index), AutoMovieGeometryVector3.subtract(centre, base)),
      side === "left" ? 1 : -1,
    );
    const ahead = palm && AutoMovieGeometryVector3.length(palm) > 0 ? AutoMovieGeometryVector3.normalize(palm) : undefined;
    if (ahead)
      state(`${side}Hand`, rest ? front(`${side}Hand`, ahead) : ahead, [wrist, middle]);
    for (const { name, phalanges } of HUMAN_FINGERS) {
      const bones = phalanges.map((phalanx) => `${side}${name}${phalanx}`);
      const way = bones.map((bone) => joints[bone]);
      const distal = bones.at(-1)!;
      const before = neutral[bones.at(-2)!], last = neutral[distal], tip = joints[distal];
      if (!before || !last || !tip) continue;
      // Keep the existing neutral reach estimate. When the last joint
      // bends the pad follows its own bone, even if the previous one is still.
      const reach = AutoMovieGeometryVector3.subtract(last, before);
      // An isolated chain still has its own segment frame and section.
      const facing = ahead && !rest ? ahead : front(bones[0]!, ahead);
      state(`${side}${name}`, facing, [
        ...way,
        AutoMovieGeometryVector3.add(tip, rest ? front(distal, reach) : reach),
      ], true);
    }
  }
  return found;
}
