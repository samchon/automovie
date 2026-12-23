import {
  AutoMovieGeometryNaturalSpline as Spline,
  AutoMovieGeometrySolidVector as V,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanEar,
  IAutoMovieNaturalCubicSpline,
} from "@automovie/interface";

import type { IHumanThinPlateSpline } from "../../thin-plate-spline/IHumanThinPlateSpline";
import { prepareHumanThinPlateSpline } from "../../thin-plate-spline/prepareHumanThinPlateSpline";
import { smoothHumanShare } from "../limb/smoothHumanShare";
import { HUMAN_EAR_FORM } from "./HUMAN_EAR_FORM";
import type { IHumanEar } from "./IHumanEar";

/** Thickness of the auricle against its breadth. ESTIMATE: read on one woman. */
const THICK: number = 0.15;
/** Way over which the lean of the plate is read, in millimetres, and the most that it deepens the plate. */
const STEP: number = 0.5;
const STEEP: number = 2;
/** Skin and cartilage behind the floor of the concha, and the way over which the back of the ear bulges round it, in millimetres. */
const SHELL: number = 2.4;
const BULGE: number = 6;

/**
 * Shape the auricle of one person's left ear by its length, its breadth and its
 * protrusion. A thin-plate spline runs through its named crests and grooves. The
 * concha is a part of its own, because a surface over the auricle cannot have
 * its walls.
 *
 * @param tragion Notch over the tragus on the person, in millimetres: left, up and forward.
 */
export function shapeHumanEar(tragion: AutoMovieVector3Tuple, { length, breadth, protrusion }: IAutoMovieHumanEar): IHumanEar {
  const { outline, relief, concha: bowl } = HUMAN_EAR_FORM;
  const [from, to] = [HUMAN_EAR_FORM.from * length, HUMAN_EAR_FORM.to * length];
  const lean: number = HUMAN_EAR_FORM.lean * Math.PI / 180;
  const deck: (back: number, up: number) => number = lay(Object.values(relief).flat(), length / breadth);
  const edges: (up: number) => readonly [number, number] = pair(outline.front, outline.back, from, to, breadth);
  const span: IHumanEar["span"] = (up) => {
    const [front, back] = edges(up);
    return [Math.min(front, back), Math.max(front, back)];
  };
  const [low, high] = [bowl.from * length, bowl.to * length];
  const walls: IHumanEar.IConcha["walls"] = pair(bowl.front, bowl.back, low, high, breadth);
  const floors: typeof walls = pair(bowl.floor.front, bowl.floor.back, low, high, protrusion);
  const floor: IHumanEar.IConcha["floor"] = (back, up) => {
    const [front, end] = walls(up);
    const [before, behind] = floors(up);
    const across: number = Math.min(1, Math.max(0, (back - front) / Math.max(1e-6, end - front)));
    return before + across * (behind - before);
  };
  const raw = (back: number, up: number): number => protrusion * deck(back / breadth, up / breadth);
  const thickness: number = THICK * breadth;
  /** The plate has its thickness square to its skin, so it is deeper where it leans. */
  const deep = (back: number, up: number): number => {
    const lean: number = Math.hypot(raw(back + STEP, up) - raw(back - STEP, up), raw(back, up + STEP) - raw(back, up - STEP)) / (2 * STEP);
    return thickness * Math.min(STEEP, Math.hypot(1, lean));
  };
  return {
    from, to, span, face: raw, thickness,
    rear: (back, up) => {
      const flat: number = raw(back, up) - deep(back, up);
      const near: number = smoothHumanShare((walls(up)[1] + BULGE - back) / BULGE)
        * smoothHumanShare((up - low + BULGE) / BULGE) * smoothHumanShare((high + BULGE - up) / BULGE);
      return flat + near * Math.min(0, floor(back, up) - SHELL - flat);
    },
    concha: { from: low, to: high, walls, floor },
    place: (back, up, out) => V.add(tragion, [
      out, up * Math.cos(lean) - back * Math.sin(lean), -up * Math.sin(lean) - back * Math.cos(lean),
    ]),
  };
}

/** Two courses between two poles, each given at equal shares of the half turn from one to the other. */
function pair(
  front: readonly number[], back: readonly number[], from: number, to: number, scale: number,
): (up: number) => readonly [number, number] {
  const at: number[] = front.map((_, i) => i / (front.length - 1));
  const [one, other]: IAutoMovieNaturalCubicSpline[] = [front, back].map((course) => Spline.create(at, [...course]));
  return (up) => {
    const share: number = Math.min(1, Math.max(0, (up - from) / (to - from)));
    const turn: number = Math.acos(1 - 2 * share) / Math.PI;
    return [scale * Spline.evaluate(one!, turn), scale * Spline.evaluate(other!, turn)];
  };
}

/** The smooth surface through places back, up and out. Both ways across it are measured in breadths. */
function lay(points: readonly (readonly [number, number, number])[], tall: number): (back: number, up: number) => number {
  // The spline maps space. A landmark beside the plane fixes the axis that the plane leaves open.
  const source: AutoMovieVector3Tuple[] = [...points.map(([back, up]): AutoMovieVector3Tuple => [back, up * tall, 0]), [0, 0, 1]];
  const target: AutoMovieVector3Tuple[] = [...points.map(([, , out]): AutoMovieVector3Tuple => [out, 0, 0]), [0, 0, 0]];
  const { map }: IHumanThinPlateSpline = prepareHumanThinPlateSpline(source, target, 3);
  const out: [number, number, number] = [0, 0, 0];
  return (back, up) => map([back, up, 0], out)[0]!;
}
