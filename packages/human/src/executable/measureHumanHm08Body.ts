import {
  AutoMovieCoreMath,
  AutoMovieCorePlanarHull,
  AutoMovieCoreVector3 as V,
} from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanSkinContour } from "../internal/garment-wearer/IHumanSkinContour";
import { prepareHumanSkinContours } from "../internal/garment-wearer/prepareHumanSkinContours";
import { HUMAN_TRUNK_LANDMARKS_ACROMION } from "../internal/trunk/trunk-landmarks/HUMAN_TRUNK_LANDMARKS_ACROMION";
import { HUMAN_TRUNK_LANDMARKS_AXILLA } from "../internal/trunk/trunk-landmarks/HUMAN_TRUNK_LANDMARKS_AXILLA";
import { HUMAN_TRUNK_LANDMARKS_BUTTOCK } from "../internal/trunk/trunk-landmarks/HUMAN_TRUNK_LANDMARKS_BUTTOCK";
import { HUMAN_TRUNK_LANDMARKS_CHEST } from "../internal/trunk/trunk-landmarks/HUMAN_TRUNK_LANDMARKS_CHEST";
import { HUMAN_TRUNK_LANDMARKS_FOLD_DROP } from "../internal/trunk/trunk-landmarks/HUMAN_TRUNK_LANDMARKS_FOLD_DROP";
import { HUMAN_TRUNK_LANDMARKS_WAIST } from "../internal/trunk/trunk-landmarks/HUMAN_TRUNK_LANDMARKS_WAIST";
import type { IHumanHm08Body } from "./IHumanHm08Body";

/** Named numbers of one body, or lists of them by station. */
export interface IHumanHm08Measure {
  readonly [name: string]: number | IHumanHm08Measure;
}

/** The step of clad-body's sweeps, metres. */
const SWEEP: number = 0.002;

/** clad-body's `ARM_HAND_BONES` by name, and its left half. */
const ARM: RegExp = /^(?:shoulder01|upperarm0\d|lowerarm0\d|wrist|metacarpal\d|finger\d-\d)\./u;

const hullOf = AutoMovieCorePlanarHull.prepareVertices("x", "y");
const lengthOf = AutoMovieCorePlanarHull.prepareBoundaryLength("x", "y");

/** The hull of a cut in a frame of its own, `x` to the front and `y` to the side. */
export interface ISection {
  readonly points: readonly IAutoMovieVector2[];
  readonly hull: readonly IAutoMovieVector2[];
  readonly front: number;
  readonly back: number;
  readonly lateral: number;
  readonly medial: number;

  /** How far to the front the widest lateral point lies. */
  readonly widest: number;
  readonly girth: number;
}

/**
 * Read the proportions that Human's body laws take as tables from one HM08 body.
 *
 * Every section is the hull of a plane cut as clad-body a2140a7455 (Apache-2.0)
 * `clad_body/measure/_slicer.py` takes it, the torso is the skin without the arms
 * of `anny.py` `build_arm_mask` and `build_torso_mesh`, and the crotch and the
 * armpit are the last levels where the limbs stand apart. The left side is read.
 */
export function measureHumanHm08Body(body: IHumanHm08Body): IHumanHm08Measure {
  const { positions, indices, joints, dominant, flatChest, flatSeat } = body;
  const armed = (vertex: number): boolean => ARM.test(dominant[vertex] ?? "");
  const faces = (keep: (corners: readonly number[]) => boolean): number[] => {
    const kept: number[] = [];
    for (let i: number = 0; i < indices.length; i += 3) {
      const corners: number[] = [indices[i]!, indices[i + 1]!, indices[i + 2]!];
      if (keep(corners)) kept.push(...corners);
    }
    return kept;
  };
  const cutter = (kept: readonly number[], skin: Float64Array = positions) =>
    prepareHumanSkinContours({ positions: skin, indices: kept, joints: {} });
  const unarmed: readonly number[] = faces((corners) => !corners.some(armed));
  const torso = cutter(unarmed);
  const whole = cutter(indices);
  const arm = cutter(faces((corners) =>
    corners.every((vertex) => armed(vertex) && positions[3 * vertex + 2]! < 0)));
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
  const level = (y: number, part: "whole" | "torso" | "leg"): ISection => {
    const contours: IHumanSkinContour[] =
      (part === "whole" ? whole : torso)({ x: 0, y, z: 0 }, up);
    const kept: IHumanSkinContour[] = part !== "leg" ? contours : contours.filter(
      ({ points }) => points.reduce((sum, { z }) => sum + z, 0) < 0);
    return section(kept.flatMap(({ points }) =>
      points.map(({ x, z }): IAutoMovieVector2 => ({ x, y: -z }))));
  };

  let crotch: number = knee[1];
  while (torso({ x: 0, y: crotch + SWEEP, z: 0 }, up).length > 1) crotch += SWEEP;
  const ring: number = crotch + SWEEP;
  const neck: AutoMovieVector3Tuple = joint("neck");
  /** The skin at the median plane of a level, or to the side of it. */
  const reach = (y: number, side: "front" | "back", lateral: number): number => {
    const xs: number[] = crossings(torso, y, lateral);
    if (!xs.length) throw new Error(`The torso of HM08 has no skin at ${y}.`);
    return side === "front" ? Math.max(...xs) : Math.min(...xs);
  };
  const cervicale: number = reach(neck[1], "back", 0);
  const at = (share: number): number => Math.max(ring, crotch + share * (neck[1] - crotch));

  const shapeOf = (share: number, part: "whole" | "torso" = "torso"): IHumanHm08Measure => {
    const cut: ISection = level(at(share), part);
    return {
      half: cut.lateral,
      depthRatio: (cut.front - cut.back) / (2 * cut.lateral),
      frontShare: (cut.front - cut.widest) / (cut.front - cut.back),
      front: (cut.front - ankle[0]) / stature,
      back: (cut.back - ankle[0]) / stature,
      middle: (cut.widest - ankle[0]) / stature,
      squareFront: exponentOf(shoulderOf(cut, cut.widest, 0, 1, 1)),
      squareBack: exponentOf(shoulderOf(cut, cut.widest, 0, -1, 1)),
    };
  };

  // The crease between a thigh and the belly and the cleft between the buttocks:
  // how far the skin stays behind its hull, in shares of the depth to the side.
  const bottom: ISection = level(ring, "torso");
  const creaseOf = (side: "front" | "back"): IHumanHm08Measure => {
    const pull = (y: number): number => {
      const cut: ISection = level(y, "torso");
      return (cut[side] - reach(y, side, 0)) / (cut[side] - cut.widest);
    };
    const full: number = pull(ring);
    let rise: number = 0;
    while (pull(ring + rise) > full / Math.E) rise += SWEEP;
    const depth = (lateral: number): number =>
      Math.abs(edgeOf(bottom, side, lateral) - reach(ring, side, lateral));
    const deepest: number = depth(0);
    let groove: number = 0;
    while (depth(groove) > deepest / Math.E) groove += SWEEP;
    return { pull: full, decay: 1000 * rise, groove: 1000 * groove };
  };

  const along = (
    from: AutoMovieVector3Tuple,
    to: AutoMovieVector3Tuple,
    share: number,
  ): AutoMovieVector3Tuple =>
    from.map((value, i) => value + share * (to[i]! - value)) as AutoMovieVector3Tuple;
  const stations = (from: number, to: number, step: number): number[] =>
    Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) =>
      Math.round(1000 * (from + i * step)) / 1000);
  const table = (
    shares: readonly number[],
    read: (share: number) => number | IHumanHm08Measure,
  ): IHumanHm08Measure =>
    Object.fromEntries(shares.map((share) => [String(share), read(share)]));

  // The leg's sections are level and stand about the straight lines of its bones.
  const thighs: readonly number[] = stations(0.05, 0.95, 0.05)
    .filter((share) => along(hip, knee, share)[1] <= crotch);
  const legAt = (y: number): ISection => level(y, "leg");
  const lineAt = (y: number): AutoMovieVector3Tuple => y >= knee[1]
    ? along(knee, hip, (y - knee[1]) / (hip[1] - knee[1]))
    : along(knee, ankle, (knee[1] - y) / (knee[1] - ankle[1]));
  const splitAt = (y: number): number => {
    const cut: ISection = legAt(y);
    return (cut.lateral + lineAt(y)[2]) / (cut.lateral - cut.medial);
  };
  const aheadAt = (y: number): number => {
    const cut: ISection = legAt(y);
    return (cut.front - lineAt(y)[0]) / (cut.front - cut.back);
  };
  const thickest: number = Math.max(
    ...thighs.map((share) => legAt(along(hip, knee, share)[1]).girth));
  let least: { readonly y: number; readonly girth: number } = { y: 0, girth: Infinity };
  for (let y: number = ankle[1]; y < (ankle[1] + knee[1]) / 2; y += SWEEP) {
    const { girth } = legAt(y);
    if (girth < least.girth) least = { y, girth };
  }

  // The arm is cut across its own bones.
  const shoulder: AutoMovieVector3Tuple = joint("l-shoulder");
  const elbow: AutoMovieVector3Tuple = joint("l-elbow");
  const wrist: AutoMovieVector3Tuple = joint("l-hand");
  const armAt = (
    from: AutoMovieVector3Tuple,
    to: AutoMovieVector3Tuple,
    share: number,
  ): ISection => {
    const point: IAutoMovieVector3 = vector(along(from, to, share));
    const normal: IAutoMovieVector3 = V.normalize(V.subtract(vector(to), vector(from)));
    const ahead: IAutoMovieVector3 =
      V.normalize(V.addScaled({ x: 1, y: 0, z: 0 }, normal, -normal.x));
    const side: IAutoMovieVector3 = V.cross(ahead, normal);
    const out: IAutoMovieVector3 = V.scale(side, side.z < 0 ? 1 : -1);
    const contours: IAutoMovieVector2[][] = arm(point, normal).map(({ points }) =>
      points.map((one) => {
        const delta: IAutoMovieVector3 = V.subtract(one, point);
        return { x: V.dot(delta, ahead), y: V.dot(delta, out) };
      }));
    return section(nearest(contours));
  };
  const boxOf = (cut: ISection): IHumanHm08Measure => ({
    anterior: cut.front / cut.girth,
    lateral: cut.lateral / cut.girth,
    posterior: -cut.back / cut.girth,
    medial: -cut.medial / cut.girth,
    shoulderFront: (shoulderOf(cut, 0, 0, 1, 1) + shoulderOf(cut, 0, 0, 1, -1)) / 2,
    shoulderBack: (shoulderOf(cut, 0, 0, -1, 1) + shoulderOf(cut, 0, 0, -1, -1)) / 2,
  });
  let armpit: number = elbow[1];
  while (whole({ x: 0, y: armpit + SWEEP, z: 0 }, up).length > 1) armpit += SWEEP;
  const axilla: AutoMovieVector3Tuple =
    along(elbow, shoulder, (armpit - elbow[1]) / (shoulder[1] - elbow[1]));
  // The forearm narrows below the elbow and swells again to its greatest girth.
  const forearms: readonly (readonly [number, number])[] = stations(0, 1, 0.005)
    .map((share) => [share, armAt(elbow, wrist, share).girth]);
  const narrow: number = forearms.findIndex(([, girth], i) => forearms[i + 1]![1] > girth);
  const belly: number = forearms.slice(narrow)
    .reduce((best, one) => one[1] > best[1] ? one : best)[0];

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
    const points: IAutoMovieVector3[] = torso(
      V.addScaled(origin, axis, share * length), axis,
    ).map((contour) => contour.points).filter((contour) =>
      contour.some(({ y, z }) => y <= least.y && z < 0)).flat();
    const low: IAutoMovieVector3[] = points.filter(({ y, z }) => y <= least.y && z < 0);
    const sides: number[] = low.map((point) => planOf(point).y);
    return {
      lateral: Math.max(...sides),
      medial: -Math.min(...sides),
      dorsum: ((low.length < points.length ? least.y : Math.max(...low.map(({ y }) => y))) -
        floor) / length,
      plantar: (Math.min(...low.map(({ y }) => y)) - floor) / length,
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

  // A breast or a buttock is what the body has over its flattest self. Its edges are
  // those of the dome that HUMAN_MASS_INTERIM_DOME draws, (1 - rho^2)^3, with the
  // same reach at half its height.
  const riseOf = (flat: Float64Array, sign: 1 | -1) => {
    const bare = cutter(unarmed, flat);
    return (y: number, lateral: number): number => {
      const skin: number[] = crossings(torso, y, lateral);
      const wall: number[] = crossings(bare, y, lateral);
      return skin.length && wall.length
        ? Math.max(...skin.map((x) => sign * x)) - Math.max(...wall.map((x) => sign * x)) : 0;
    };
  };
  const moundOf = (flat: Float64Array, sign: 1 | -1): IHumanHm08Measure => {
    const rise = riseOf(flat, sign);
    const apex: IAutoMovieVector3 = vertexOf(extreme(
      [...used].filter((vertex) => positions[3 * vertex + 2]! < 0 &&
        sign * (positions[3 * vertex]! - flat[3 * vertex]!) > 0),
      (vertex) => sign * positions[3 * vertex]!));
    const amplitude: number = rise(apex.y, -apex.z);
    const half: number = Math.sqrt(1 - AutoMovieCoreMath.pow(0.5, 1 / 3));
    const edge = (up: number, out: number): number => {
      let run: number = 0;
      while (rise(apex.y + up * run, -apex.z + out * run) > amplitude / 2) run += SWEEP;
      return run / half / stature;
    };
    // It ends at the latest at the median plane, where its twin begins, and at
    // the trunk's side.
    const side: number = level(apex.y, "torso").lateral;
    return {
      amplitude: amplitude / stature,
      up: edge(1, 0),
      down: edge(-1, 0),
      lateral: Math.min(edge(0, 1), (side + apex.z) / stature),
      medial: Math.min(edge(0, -1), -apex.z / stature),
      halfPointWidth: -apex.z / stature,
    };
  };
  // The seat as MakeHuman's own target moves the skin: how far behind its
  // flattest self the back and the front stand at each level and place to the
  // side, over every face the target moves. Levels are shares of crotch to the
  // neck, below the crotch too; places are shares of the half breadth at the
  // buttock point.
  const fieldOf = (flat: Float64Array): IHumanHm08Measure => {
    const back = riseOf(flat, -1);
    const front = riseOf(flat, 1);
    const moves = (vertex: number): boolean => [0, 1, 2].some((axis) =>
      positions[3 * vertex + axis] !== flat[3 * vertex + axis]);
    const touched: number[] = faces((corners) => corners.some(moves))
      .filter((vertex) => positions[3 * vertex + 2]! < 0);
    const ys: number[] = touched.flatMap((vertex) =>
      [positions[3 * vertex + 1]!, flat[3 * vertex + 1]!]);
    const sides: number[] = touched.flatMap((vertex) =>
      [-positions[3 * vertex + 2]!, -flat[3 * vertex + 2]!]);
    const span: number = neck[1] - crotch;
    const half: number = level(at(HUMAN_TRUNK_LANDMARKS_BUTTOCK), "torso").lateral;
    const levels: number[] = stations(
      Math.floor(100 * (Math.min(...ys) - crotch) / span) / 100,
      Math.ceil(100 * (Math.max(...ys) - crotch) / span) / 100, 0.01);
    const places: number[] = stations(
      0, Math.ceil(20 * Math.max(...sides) / half) / 20, 0.05);
    const read = (rise: (y: number, lateral: number) => number, sign: 1 | -1) =>
      table(levels, (share) => table(places, (place) =>
        sign * rise(crotch + share * span, place * half) / stature));
    return { back: read(back, 1), front: read(front, -1) };
  };

  return {
    stature,
    crotch: (crotch - floor) / stature,
    cervicale: (cervicale - ankle[0]) / stature,
    perineum: ((reach(ring, "front", 0) + reach(ring, "back", 0)) / 2 - ankle[0]) / stature,
    hip: (hip[0] - ankle[0]) / stature,
    trunk: table(stations(0, 1, 0.05), (share) => {
      const cut: ISection = level(at(share), "torso");
      return {
        front: (cut.front - cervicale) / stature,
        back: (cut.back - cervicale) / stature,
        shoulderFront: shoulderOf(cut, cut.widest, 0, 1, 1),
        shoulderBack: shoulderOf(cut, cut.widest, 0, -1, 1),
      };
    }),
    shapes: {
      crotch: shapeOf(0),
      buttock: shapeOf(HUMAN_TRUNK_LANDMARKS_BUTTOCK),
      highHip: shapeOf((HUMAN_TRUNK_LANDMARKS_BUTTOCK + HUMAN_TRUNK_LANDMARKS_WAIST) / 2),
      waist: shapeOf(HUMAN_TRUNK_LANDMARKS_WAIST),
      fold: shapeOf(HUMAN_TRUNK_LANDMARKS_CHEST - HUMAN_TRUNK_LANDMARKS_FOLD_DROP),
      bust: shapeOf(HUMAN_TRUNK_LANDMARKS_CHEST),
      axilla: shapeOf(HUMAN_TRUNK_LANDMARKS_AXILLA),
      // The arms widen the trunk there, as the acromion's breadth does.
      shoulder: shapeOf(HUMAN_TRUNK_LANDMARKS_ACROMION, "whole"),
    },
    inguinal: creaseOf("front"),
    cleft: creaseOf("back"),
    leg: {
      shankSplit: table(stations(0.1, 0.9, 0.1), (share) =>
        splitAt(ankle[1] + share * (knee[1] - ankle[1]))),
      thighSplit: table(stations(0.1, 0.9, 0.1), (share) =>
        splitAt(knee[1] + share * (crotch - knee[1]))),
      girth: table(thighs, (share) => legAt(along(hip, knee, share)[1]).girth / thickest),
      thigh: table(thighs, (share) => aheadAt(along(hip, knee, share)[1])),
      shank: table(stations(0.05, 0.95, 0.05), (share) => aheadAt(along(knee, ankle, share)[1])),
      section: table(stations(0.05, 0.95, 0.05), (share) => {
        const { front, back, lateral, medial, girth } =
          legAt(ankle[1] + share * (crotch - ankle[1]));
        const ratio: number = (lateral - medial) / (front - back);
        const diagonal: number = Math.hypot(ratio, 1);
        return {
          ratio,
          fullness: (girth / (2 * (front - back)) - diagonal) / (ratio + 1 - diagonal),
        };
      }),
      ankle: (least.y - floor) / (ankle[1] - floor),
    },
    arm: {
      forearm: table(stations(0, 1, 0.1), (share) => boxOf(armAt(wrist, elbow, share))),
      upper: table(stations(0, 1, 0.1), (share) => boxOf(armAt(elbow, axilla, share))),
      belly,
      root: armAt(shoulder, elbow, 0.3).girth / armAt(shoulder, elbow, 0.5).girth,
    },
    foot: {
      length,
      breadth,
      outline: table(stations(0.05, 0.95, 0.05), footAt),
      ankle: placeOf("l-ankle"),
      heel: heelSite,
      toes,
      lateral: malleolus(1),
      medial: malleolus(-1),
    },
    ...(flatChest ? { breast: moundOf(flatChest, 1) } : {}),
    seat: moundOf(flatSeat, -1),
    seatField: fieldOf(flatSeat),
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

/** The contour about the origin, as clad-body's `_perpendicular_limb_contour` picks it. */
export function nearest(contours: readonly (readonly IAutoMovieVector2[])[]): readonly IAutoMovieVector2[] {
  const distance = (points: readonly IAutoMovieVector2[]): number => Math.hypot(
    points.reduce((sum, { x }) => sum + x, 0) / points.length,
    points.reduce((sum, { y }) => sum + y, 0) / points.length);
  return contours.reduce((best, one) => distance(one) < distance(best) ? one : best);
}

export function section(points: readonly IAutoMovieVector2[]): ISection {
  const hull: IAutoMovieVector2[] = hullOf([...points]);
  const widest: IAutoMovieVector2 = hull.reduce((best, one) => one.y > best.y ? one : best);
  return {
    points,
    hull,
    front: Math.max(...hull.map(({ x }) => x)),
    back: Math.min(...hull.map(({ x }) => x)),
    lateral: widest.y,
    medial: Math.min(...hull.map(({ y }) => y)),
    widest: widest.x,
    girth: lengthOf(hull),
  };
}

/**
 * How full a quadrant of a hull is: where the line from its chord's middle (0) to
 * its box's corner (1) leaves the hull. A conic calls this its shoulder.
 */
export function shoulderOf(
  { hull, front, back, lateral, medial }: ISection,
  x: number,
  y: number,
  ahead: 1 | -1,
  side: 1 | -1,
): number {
  const dx: number = (ahead > 0 ? front : back) - x;
  const dy: number = (side > 0 ? lateral : medial) - y;
  let exit: number = 0;
  hull.forEach((a, i) => {
    const b: IAutoMovieVector2 = hull[(i + 1) % hull.length]!;
    const ex: number = b.x - a.x;
    const ey: number = b.y - a.y;
    const turn: number = dx * ey - dy * ex;
    if (turn === 0) return;
    const on: number = ((a.x - x) * dy - (a.y - y) * dx) / turn;
    if (on >= 0 && on <= 1)
      exit = Math.max(exit, ((a.x - x) * ey - (a.y - y) * ex) / turn);
  });
  return 2 * exit - 1;
}

/** The exponent of the superellipse quadrant of a shoulder: `2 ((1 + s) / 2)^n = 1`. */
function exponentOf(shoulder: number): number {
  return -Math.LN2 / Math.log((1 + shoulder) / 2);
}

/** The hull's reach to the front or the back at a place to the side. */
function edgeOf({ hull }: ISection, side: "front" | "back", lateral: number): number {
  const xs: number[] = hull.flatMap((a, i): number[] => {
    const b: IAutoMovieVector2 = hull[(i + 1) % hull.length]!;
    return a.y < lateral === b.y < lateral
      ? [] : [a.x + (lateral - a.y) / (b.y - a.y) * (b.x - a.x)];
  });
  return side === "front" ? Math.max(...xs) : Math.min(...xs);
}
