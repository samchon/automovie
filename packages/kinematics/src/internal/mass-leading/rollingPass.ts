import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieResolvedPieces } from "@automovie/interface";
import { AutoMoviePhysicsRollingResistance } from "@automovie/physics";

import type { AutoMovieKinematicsMassMovement as Movement } from "../../services/AutoMovieKinematicsMassMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { drawStraight } from "../mass-movement/drawStraight";
import { readVectorCurve } from "../mass-movement/readVectorCurve";
import { placeFixed } from "../surface-rolling/placeFixed";
import { readRoller } from "../surface-rolling/readRoller";
import type { IMassGroup } from "./IMassGroup";
import type { IMassReader } from "./IMassReader";

/**
 * A centred rigid rotor on a fixed plane has one unknown travel.
 * Its root turns with that travel. Supply the tangential reaction needed
 * for rolling to the same drive that integrates an axle's transmitted force.
 */
export function rollingPass(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  { contacts, bodies, interval }: IMassGroup.IPhase,
  read: IMassReader,
  applied: readonly Movement.IApplied[],
): Movement.IPass | null {
  if (bodies.length !== 1 || contacts.length !== 1) return null;
  const { at: { relation, normal, corners }, passes, slides } = contacts[0]!;
  if (!normal || corners.length !== 1 || passes || slides?.length) return null;
  const staging = timed.passes.prepareSurfaces(timed.staging);
  const roller = readRoller(staging, relation);
  if (!roller || typeof roller === "string" || !roller.tumbles) return null;
  const { round, flat, surface } = roller.pair;
  if (!surface.rolls || round.body !== bodies[0] ||
    (flat.body >= 0 && !staging.bodies[flat.body]!.fixed) ||
    staging.bodies[round.body]!.rig.links.some(({ count }) => count > 0))
    return null;
  const { start, end } = interval;
  const placed = placeFixed(staging, pieces, round, start, "right");
  const first = read(start, "right");
  if (typeof placed === "string" || !first.success) return null;
  const { gravity, tolerance } = staging.staging;
  const { mass, centre, turning } = first.value.masses[0]!;
  const axis = Q.rotateVector(placed.at.rotation, surface.rolls);
  if (V.length(V.cross(axis, V.subtract(placed.at.position, centre))) > tolerance.distance)
    return null;
  const forward = V.cross(axis, normal);
  const length = V.length(forward);
  if (length === 0) return null;
  const along = V.scale(forward, 1 / length);
  const arm = V.subtract(centre, corners[0]!);
  const radius = V.dot(V.cross(axis, arm), along);
  if (radius <= 0) return null;
  // The sweep already gives angular momentum per degree/second for each root axis.
  const width = turning.length / 3;
  const row = (i: number): number => turning[i + 3]! * axis.x +
    turning[i + 4]! * axis.y + turning[i + 5]! * axis.z;
  const inertia = (axis.x * row(0) + axis.y * row(width) + axis.z * row(2 * width)) /
    AutoMovieGeometryMath.radians(1);
  const cuts = new Set([start, end]);
  for (const { force, moment, at } of applied)
    for (const curve of [force, moment, at])
      if (curve)
        for (const time of curve.times)
          if (start < time && time < end) cuts.add(time);
  const weight = mass * V.dot(gravity, along);
  const reaction = drawStraight((stretch, second) => {
    const side = second < stretch.end ? "right" : "left";
    let force = weight;
    let moment = 0;
    for (const one of applied) {
      const load = readVectorCurve(one.force, second, side);
      force += V.dot(load, along);
      if (one.moment) moment += V.dot(readVectorCurve(one.moment, second, side), axis);
      if (one.at) {
        const now = read(second, side);
        if (!now.success) return null;
        const lever = V.subtract(readVectorCurve(one.at, second, side), now.value.mass.centre);
        moment += V.dot(V.cross(lever, load), axis);
      }
    }
    const result = AutoMoviePhysicsRollingResistance.traction({ mass, inertia, radius, force, moment });
    if (!result.success) {
      for (const finding of result.errors) timed.passes.tell(finding);
      return null;
    }
    return [result.value];
  }, [...cuts].sort((a, b) => a - b), "scalar", mass * tolerance.distance / ((end - start) * (end - start)), tolerance.time);
  if (!reaction) return null;
  return {
    along: {
      kind: "place", width: 3, times: Float64Array.of(start, end),
      coefficients: Float64Array.of(along.x, 0, 0, 0, along.y, 0, 0, 0, along.z, 0, 0, 0),
    },
    least: reaction, most: reaction,
  };
}
