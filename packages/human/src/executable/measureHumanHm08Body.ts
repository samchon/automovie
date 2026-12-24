import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanSkinContour } from "../internal/garment-wearer/IHumanSkinContour";
import { prepareHumanSkinContours } from "../internal/garment-wearer/prepareHumanSkinContours";
import { HUMAN_TRUNK_LANDMARKS_ACROMION } from "../internal/trunk/trunk-landmarks/HUMAN_TRUNK_LANDMARKS_ACROMION";
import type { IHumanHm08Body } from "./IHumanHm08Body";
import type { IHumanHm08Measure } from "./IHumanHm08Measure";
import type { ISection } from "./ISection";
import { nearest } from "./nearest";
import { section } from "./section";

/** The step of clad-body's sweeps, metres. */
const SWEEP: number = 0.002;

/** clad-body's `ARM_HAND_BONES` by name, and its left half. */
const ARM: RegExp = /^(?:shoulder01|upperarm0\d|lowerarm0\d|wrist|metacarpal\d|finger\d-\d)\./u;

/**
 * Read the proportions that Human's body laws take as tables from one HM08 body.
 *
 * Every section is the hull of a plane cut as clad-body a2140a7455 (Apache-2.0)
 * `clad_body/measure/_slicer.py` takes it, the torso is the skin without the arms
 * of `anny.py` `build_arm_mask` and `build_torso_mesh`, and the crotch is
 * the last level where the legs stand apart. The left side is read.
 */
export function measureHumanHm08Body(body: IHumanHm08Body): IHumanHm08Measure {
  const { positions, indices, joints, dominant } = body;
  const armed = (vertex: number): boolean => ARM.test(dominant[vertex] ?? "");
  const faces = (keep: (corners: readonly number[]) => boolean): number[] => {
    const kept: number[] = [];
    for (let i: number = 0; i < indices.length; i += 3) {
      const corners: number[] = [indices[i]!, indices[i + 1]!, indices[i + 2]!];
      if (keep(corners)) kept.push(...corners);
    }
    return kept;
  };
  const cutter = (kept: readonly number[]) =>
    prepareHumanSkinContours({ positions, indices: kept });
  const torso = cutter(faces((corners) => !corners.some(armed)));
  const whole = cutter(indices);
  const joint = (name: string): AutoMovieVector3Tuple => {
    const found: AutoMovieVector3Tuple | undefined = joints.get(name);
    if (!found) throw new Error(`HM08 has no joint ${name}.`);
    return found;
  };

  const used: Set<number> = new Set(indices);
  const heights: number[] = [...used].map((vertex) => positions[3 * vertex + 1]!);
  const floor: number = heights.reduce((least, y) => Math.min(least, y), Infinity);
  const stature: number = heights.reduce((most, y) => Math.max(most, y), -Infinity) - floor;
  const ankle: AutoMovieVector3Tuple = joint("l-ankle");
  const knee: AutoMovieVector3Tuple = joint("l-knee");
  const hip: AutoMovieVector3Tuple = joint("l-upper-leg");

  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const level = (y: number, part: "whole" | "leg"): ISection => {
    const contours: IHumanSkinContour[] =
      (part === "whole" ? whole : torso)({ x: 0, y, z: 0 }, up);
    const kept: IHumanSkinContour[] = part !== "leg" ? contours : contours.filter(
      ({ points }) => points.reduce((sum, { z }) => sum + z, 0) < 0);
    return section(kept.flatMap(({ points }) =>
      points.map(({ x, z }): IAutoMovieVector2 => ({ x, y: -z }))));
  };

  let crotch: number = knee[1];
  while (torso({ x: 0, y: crotch + SWEEP, z: 0 }, up).length > 1) crotch += SWEEP;
  const neck: AutoMovieVector3Tuple = joint("neck");
  const cervicale: number = Math.min(...crossings(torso, neck[1], 0));
  // The arms widen the trunk there, as the acromion's breadth does.
  const shoulder: number =
    level(crotch + HUMAN_TRUNK_LANDMARKS_ACROMION * (neck[1] - crotch), "whole").widest;

  const stations = (from: number, to: number, step: number): number[] =>
    Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) =>
      Math.round(1000 * (from + i * step)) / 1000);
  const table = (
    shares: readonly number[],
    read: (share: number) => number | IHumanHm08Measure,
  ): IHumanHm08Measure =>
    Object.fromEntries(shares.map((share) => [String(share), read(share)]));

  let least: { readonly y: number; readonly girth: number } = { y: 0, girth: Infinity };
  for (let y: number = ankle[1]; y < (ankle[1] + knee[1]) / 2; y += SWEEP) {
    const { girth } = level(y, "leg");
    if (girth < least.girth) least = { y, girth };
  }

  // The foot lies under the leg's least girth, along its line from heel to tip.
  const soles: number[] = [...used].filter((vertex) =>
    positions[3 * vertex + 2]! < 0 && positions[3 * vertex + 1]! <= least.y);
  const extreme = (vertices: readonly number[], score: (vertex: number) => number): number =>
    vertices.reduce((best, vertex) => score(vertex) > score(best) ? vertex : best);
  const heel: number = extreme(soles, (vertex) => -positions[3 * vertex]!);
  // The foot's length is the greatest distance from pternion to a toe's tip.
  const tip: number = extreme(soles, (vertex) => Math.hypot(
    positions[3 * vertex]! - positions[3 * heel]!, positions[3 * vertex + 2]! - positions[3 * heel + 2]!));
  const length: number = Math.hypot(
    positions[3 * tip]! - positions[3 * heel]!, positions[3 * tip + 2]! - positions[3 * heel + 2]!);
  const axis: IAutoMovieVector3 = {
    x: (positions[3 * tip]! - positions[3 * heel]!) / length,
    y: 0,
    z: (positions[3 * tip + 2]! - positions[3 * heel + 2]!) / length,
  };
  /** A place of the foot: from the heel to the tip, and from that line to the little toe. */
  const planOf = ({ x, z }: IAutoMovieVector3): IAutoMovieVector2 => {
    const dx: number = x - positions[3 * heel]!;
    const dz: number = z - positions[3 * heel + 2]!;
    return {
      x: (dx * axis.x + dz * axis.z) / length,
      y: (dx * axis.z - dz * axis.x) / length,
    };
  };
  const vertexOf = (vertex: number): IAutoMovieVector3 => ({
    x: positions[3 * vertex]!, y: positions[3 * vertex + 1]!, z: positions[3 * vertex + 2]!,
  });
  const origin: IAutoMovieVector3 = vertexOf(heel);
  const footAt = (share: number): IHumanHm08Measure => {
    const low: IAutoMovieVector3[] = torso(
      V.addScaled(origin, axis, share * length), axis,
    ).flatMap(({ points }) => points).filter(({ y, z }) => y <= least.y && z < 0);
    const sides: number[] = low.map((point) => planOf(point).y);
    return {
      lateral: Math.max(...sides),
      medial: -Math.min(...sides),
    };
  };
  const plans: IAutoMovieVector2[] = soles.map((vertex) => planOf(vertexOf(vertex)));
  const inner: number = Math.min(...plans.map(({ y }) => y));
  const breadth: number = Math.max(...plans.map(({ y }) => y)) - inner;
  const placeOf = (name: string): IHumanHm08Measure => {
    const place: AutoMovieVector3Tuple = joint(name);
    const plan: IAutoMovieVector2 = planOf(vector(place));
    return {
      along: plan.x,
      across: plan.y,
      site: (plan.y - inner) / breadth,
      height: (place[1] - floor) / length,
    };
  };
  // HM08's toe joints lie close under the dorsal skin, so a toe's line runs
  // through the middles of the skin above and below them.
  const middleAt = (share: number, across: number): number => {
    const heights: number[] = torso(
      V.addScaled(origin, axis, share * length), axis,
    ).flatMap(({ points, chords }) => chords.flatMap(([i, j]): number[] => {
      const a: number = planOf(points[i]!).y;
      const b: number = planOf(points[j]!).y;
      const y: number =
        points[i]!.y + (across - a) / (b - a) * (points[j]!.y - points[i]!.y);
      return a < across === b < across || y > least.y ? [] : [y];
    }));
    return ((Math.min(...heights) + Math.max(...heights)) / 2 - floor) / length;
  };
  const toes = table([1, 2, 3, 4, 5], (toe) => {
    const bones: RegExp = new RegExp(`^toe${toe}-\\d\\.L$`, "u");
    const skin: number[] = soles.filter((vertex) => bones.test(dominant[vertex] ?? ""));
    const last: number = toe === 1 ? 3 : 4;
    const names: string[] = Array.from({ length: last }, (_, i) => `l-toe-${toe}-${i + 1}`);
    const spans: number[] = names.map((name) =>
      V.distance(vector(joint(names[0]!)), vector(joint(name))));
    const across = (share: number, from: string, to: string): IHumanHm08Measure => {
      const a: IAutoMovieVector3 = vector(joint(from));
      const b: IAutoMovieVector3 = vector(joint(to));
      const point: IAutoMovieVector3 = V.addScaled(a, V.subtract(b, a), share);
      const normal: IAutoMovieVector3 = V.normalize(V.subtract(b, a));
      const side: IAutoMovieVector3 = V.normalize(V.cross(normal, up));
      const top: IAutoMovieVector3 = V.cross(side, normal);
      const contours: IAutoMovieVector2[][] = torso(point, normal).map(({ points }) =>
        points.map((one) => {
          const delta: IAutoMovieVector3 = V.subtract(one, point);
          return { x: V.dot(delta, top), y: V.dot(delta, side) };
        }));
      const cut: ISection = section(nearest(contours));
      return {
        breadth: (cut.lateral - cut.medial) / (breadth * length),
        depth: (cut.front - cut.back) / (cut.lateral - cut.medial),
      };
    };
    const head: IHumanHm08Measure = placeOf(names[0]!);
    // The pad's middle, halfway along the distal phalanx, where the toe's
    // line meets the skin above and below it.
    const padPlan: IAutoMovieVector2 = planOf(V.addScaled(
      vector(joint(names[last - 2]!)),
      V.subtract(vector(joint(names[last - 1]!)), vector(joint(names[last - 2]!))),
      0.5,
    ));
    return {
      middle: {
        along: padPlan.x,
        site: (padPlan.y - inner) / breadth,
        height: middleAt(padPlan.x, padPlan.y),
      },
      tip: Math.max(...skin.map((vertex) => planOf(vertexOf(vertex)).x)),
      head: { ...head, height: middleAt(head.along as number, head.across as number) },
      end: placeOf(names[last - 1]!),
      joint: table(
        Array.from({ length: last - 2 }, (_, i) => i + 1), (i) => spans[i]! / spans[last - 1]!),
      shaft: across(0, names[last - 2]!, names[last - 1]!),
      pad: across(0.5, names[last - 2]!, names[last - 1]!),
    };
  });
  // The malleoli bound the cut across the shank through the ankle's centre.
  const malleolus = (side: 1 | -1): IHumanHm08Measure => {
    const normal: IAutoMovieVector3 = V.normalize(V.subtract(vector(knee), vector(ankle)));
    const plan: IAutoMovieVector2 = torso(vector(ankle), normal)
      .flatMap((contour) => contour.points).filter(({ z }) => z < 0).map(planOf)
      .reduce((best, one) => side * one.y > side * best.y ? one : best);
    return { along: plan.x, site: (plan.y - inner) / breadth };
  };
  // ANSUR's heel breadth is the heel's greatest breadth behind the malleoli;
  // its middle is the heel's place across the foot.
  const malleoli: number = Math.min(malleolus(1).along as number, malleolus(-1).along as number);
  const heelAt: IHumanHm08Measure = stations(0.01, Math.floor(100 * malleoli) / 100, 0.01).map(footAt)
    .reduce((best, one) =>
      (one.lateral as number) + (one.medial as number) >
        (best.lateral as number) + (best.medial as number) ? one : best);
  const heelSite: number =
    (((heelAt.lateral as number) - (heelAt.medial as number)) / 2 - inner) / breadth;

  return {
    cervicale: (cervicale - ankle[0]) / stature,
    hip: (hip[0] - ankle[0]) / stature,
    shoulder: (shoulder - ankle[0]) / stature,
    foot: {
      ankle: placeOf("l-ankle"),
      heel: heelSite,
      toes,
      lateral: malleolus(1),
      medial: malleolus(-1),
    },
  };
}

function vector([x, y, z]: AutoMovieVector3Tuple): IAutoMovieVector3 {
  return { x, y, z };
}

/** Where a level cut passes a place to the side. */
function crossings(
  cut: ReturnType<typeof prepareHumanSkinContours>,
  y: number,
  lateral: number,
): number[] {
  return cut({ x: 0, y, z: 0 }, { x: 0, y: 1, z: 0 }).flatMap(({ points, chords }) =>
    chords.flatMap(([i, j]): number[] => {
      const a: IAutoMovieVector3 = points[i]!;
      const b: IAutoMovieVector3 = points[j]!;
      return -a.z < lateral === -b.z < lateral
        ? [] : [a.x + (lateral + a.z) / (a.z - b.z) * (b.x - a.x)];
    }));
}
