import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryMath as M,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieModelProducts,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IRodBend } from "./IRodBend";

/**
 * Prepare how a hinged rod bends between its tip and a grip.
 *
 * A thin rod pressed at two ends that are free to turn takes the first form of the
 * elastica (Timoshenko and Gere, Theory of Elastic Stability, 1961, section 2.7).
 * Each link lies along the tangent at its middle, so a hinge turns by the
 * difference of the tangents on either side of it (Bergou et al., Discrete Elastic
 * Rods, 2008, section 4.1). The links are chords of the curve, so its parameter is
 * found on their own distance from tip to grip, which falls as the parameter grows.
 *
 * @param rod.joints The joints of the model.
 * @param rod.rides The joint that carries the tip.
 * @param rod.tip The tip at rest, in the model's frame.
 * @param rod.grip The grip at rest, in the model's frame. It is carried by the part that no hinge turns.
 */
export function prepareRodBend(rod: {
  readonly joints: readonly IAutoMovieModelProducts.IJoint[];
  readonly rides: string | null | undefined;
  readonly tip: Vector;
  readonly grip: Vector;
}): IAutoMovieResult<IRodBend, IAutoMovieCompilerFinding, null> {
  const { joints, rides, tip, grip } = rod;
  const down: Vector = V.subtract(tip, grip);
  const length: number = V.length(down);
  if (length === 0) return motionFailure("motion.bend", "affordance", rides ?? null, "a grip apart from the tip",
    "The rod has no length between them.", ["prop"]);
  const line: Vector = V.scale(down, 1 / length);

  /** From the tip up to the part that nothing turns. */
  const chain: IAutoMovieModelProducts.IJoint[] = [];
  const byId = new Map(joints.map((joint) => [joint.id, joint]));
  for (let joint = byId.get(rides ?? ""); joint; joint = byId.get(joint.parent ?? "")) chain.push(joint);
  let carrier: Frame = { position: V.create(0, 0, 0), rotation: Q.identity() };
  /** The hinges below the grip, from the grip to the tip, with their distance from it. */
  const hinges: { id: string; along: number; range: readonly [number, number] }[] = [];
  let axis: Vector | null = null;
  for (const joint of chain.reverse()) {
    carrier = Rigid.prepareCompose(carrier)({ position: joint.rest.translation, rotation: joint.rest.rotation });
    const from: Vector = V.subtract(carrier.position, grip);
    const along: number = V.dot(from, line);
    // What lies above the hand stays with it.
    if (along <= 0) continue;
    const [turn] = joint.axes;
    const about: Vector | null = turn?.unit === "deg" && joint.axes.length === 1 && turn.range
      ? Q.rotateVector(carrier.rotation, turn.direction) : null;
    if (!about || !turn!.range || V.distance(from, V.scale(line, along)) > Film.FILM_RIGID ||
        Math.abs(V.dot(about, line)) > Film.FILM_RIGID / length ||
        (axis && V.distance(axis, about) > Film.FILM_RIGID / length))
      return motionFailure("motion.bend", "affordance", joint.id, "limited hinges about one axis square to a straight rod",
        "The joints between the tip and the grip do not bend in one plane.", ["prop"]);
    axis ??= about;
    hinges.push({ id: joint.id, along, range: turn!.range });
  }
  if (!axis) return motionFailure("motion.bend", "affordance", rides ?? null, "hinges between the tip and the grip",
    "The held prop cannot bend.", ["prop"]);

  const across: Vector = V.cross(axis, line);
  const limit = (side: 1 | -1): number => Math.min(...hinges.map(({ range }) => side === 1 ? range[1] : -range[0]));
  // The rod bends the way in which its hinges turn farther.
  const most: number = Math.max(limit(1), limit(-1));
  const sides = ([1, -1] as const).filter((side) => limit(side) === most);
  if (most <= 0) return motionFailure("motion.bend", "affordance", hinges[0]!.id, "hinges that all turn the same way",
    "No way round is open to every hinge.", ["prop"]);
  /** The ends of the links, from the grip to the tip. */
  const ends: readonly number[] = [0, ...hinges.map(({ along }) => along), length];
  /** The share of the length from the tip to the middle of each link, from the grip on. */
  const middles: readonly number[] = ends.slice(1).map((end, i) => 1 - (ends[i]! + end) / (2 * length));
  /** Degrees of each hinge, from the grip on, at a parameter of the elastica. */
  const turns = (m: number): number[] => {
    const slope = M.preparePinnedElasticaSlope(m);
    const tangents: readonly number[] = middles.map(slope);
    return hinges.map((_, i) => (tangents[i + 1]! - tangents[i]!) * 180 / Math.PI);
  };
  /** The tip from the grip along the straight rod and across it, for positive turns. */
  const reach = (travels: readonly number[]): readonly [number, number] => {
    let angle: number = 0, x: number = ends[1]!, y: number = 0;
    for (const [i, travel] of travels.entries()) {
      angle += travel * Math.PI / 180;
      const link: number = ends[i + 2]! - ends[i + 1]!;
      x += link * Math.cos(angle);
      y += link * Math.sin(angle);
    }
    return [x, y];
  };
  /** The distance from grip to tip, negative once the ends have passed through each other. */
  const chordAt = (m: number): number => {
    const [x, y] = reach(turns(m));
    const entry: number = M.preparePinnedElasticaSlope(m)(middles[0]!);
    return Math.hypot(x, y) * (x * Math.cos(entry) - y * Math.sin(entry) < 0 ? -1 : 1);
  };
  // The hinge that reaches its limit first ends the bend of the whole rod.
  const steepest = (m: number): number => Math.max(...turns(m)) - most;
  const steep: number = steepest(M.PINNED_ELASTICA_HIGHEST) <= 0 ? M.PINNED_ELASTICA_HIGHEST
    : M.bracketedRoot(steepest, 0, M.PINNED_ELASTICA_HIGHEST, M.PINNED_ELASTICA_TOLERANCE);
  const last: number = chordAt(steep) >= 0 ? steep : M.bracketedRoot(chordAt, 0, steep, M.PINNED_ELASTICA_TOLERANCE);
  const shortest: number = Math.max(0, chordAt(last));
  const longest: number = chordAt(0);
  return { success: true, value: {
    shortest, longest, sides, bow: V.scale(across, -1),
    at(chord, side) {
      const wanted: number = Math.min(longest, Math.max(shortest, chord));
      const m: number = wanted === longest ? 0 : wanted === shortest ? last
        : M.bracketedRoot((value) => chordAt(value) - wanted, 0, last, M.PINNED_ELASTICA_TOLERANCE);
      const bent: readonly number[] = turns(m);
      const [x, y] = reach(bent);
      return { travels: Object.fromEntries(hinges.map(({ id }, i) => [id, side * bent[i]!])),
        tip: V.add(V.scale(line, x), V.scale(across, side * y)) };
    },
  } };
}
