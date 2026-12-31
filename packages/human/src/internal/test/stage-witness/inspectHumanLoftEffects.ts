import { AutoMovieGeometryLoftAssembly, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_SKIN_ASSEMBLY } from "../../profile-loft/HUMAN_SKIN_ASSEMBLY";
import type { IHumanSkinSketch } from "../../profile-loft/IHumanSkinSketch";
import { composeHumanSkin } from "../../profile-loft/composeHumanSkin";
import { rayHitsTriangle } from "./inspectHumanStageOpening";

type Point = AutoMovieVector3Tuple;

/**
 * Check fitted sketch sections against the final triangles. The contact
 * rays use no owner or chart information. At the digit webs also check
 * the original solid independently of the contourer's fitted fibres.
 *
 * @param accuracy The requested physical accuracy, in metres.
 * @returns Every lost relief, blocked passage or incorrectly oriented floor.
 */
export function inspectHumanLoftEffects(
  sketches: Readonly<Record<string, IHumanSkinSketch>>,
  { positions, indices, normals, boundaries }: {
    positions: ArrayLike<number>;
    indices: ArrayLike<number>;
    normals: ArrayLike<number>;
    boundaries?: Readonly<Record<string, Int32Array>>;
  },
  accuracy: number,
): string[] {
  const failures: string[] = [];
  const { tree, mirror } = composeHumanSkin(HUMAN_SKIN_ASSEMBLY, sketches);
  const distanceToSkin = AutoMovieGeometryLoftAssembly.prepareDistance(tree, mirror);
  const back = AutoMovieGeometryLoftAssembly.prepareDistance(sketches.trunk!);
  const leg = AutoMovieGeometryLoftAssembly.prepareDistance(sketches.leg!);
  const rightLeg = sketches["leg.right"] ? AutoMovieGeometryLoftAssembly.prepareDistance(sketches["leg.right"]) : leg;
  const first = (origin: Point, target: Point) => {
    const delta = AutoMovieGeometrySolidVector.sub(target, origin);
    const distance = Math.hypot(...delta);
    if (!(distance > 0)) throw new RangeError("A section has no direction.");
    const direction = AutoMovieGeometrySolidVector.scale(delta, 1 / distance);
    let at = Infinity;
    let dot = 0;
    for (let k = 0; k < indices.length; k += 3) {
      const hit = rayHitsTriangle(...origin, ...direction, positions, indices[k]!, indices[k + 1]!, indices[k + 2]!);
      if (hit && hit.t < at) {
        at = hit.t;
        dot = hit.normalDotAxis;
      }
    }
    return { distance, at, dot };
  };
  for (const right of [false, true]) {
    const suffix = right ? ".right" : "";
    const read = (name: string): IHumanSkinSketch => sketches[name + suffix] ?? sketches[name]!;
    // Even an explicit right drawing is authored in the left frame.
    const metres = ([x, y, z]: Point): Point => [z / 1000, y / 1000, (right ? x : -x) / 1000];
    // The interior of each shared bridge must reach the exterior. A
    // straight segment through the ball can have perfect edge incidence
    // and still miss the exposed surface by the entire pad thickness.
    const tolerance = 1000 * accuracy;
    for (const digit of ["index", "middle", "ring", "bigtoe", "indextoe", "middletoe", "ringtoe"]) {
      const name = digit + ".web" + suffix;
      const path = boundaries?.[name];
      if (!path || path.length < 3) {
        failures.push(`Missing interior of ${name}`);
        continue;
      }
      for (let i = 1; i + 1 < path.length; ++i) {
        const v = path[i]!;
        const offset = 3 * v;
        const readAt = (mm: number) => distanceToSkin([
          -1000 * positions[offset + 2]! - mm * normals[offset + 2]!,
          1000 * positions[offset + 1]! + mm * normals[offset + 1]!,
          1000 * positions[offset]! + mm * normals[offset]!,
        ]);
        const residual = readAt(0);
        const inside = readAt(-tolerance);
        const outside = readAt(tolerance);
        if (!(Math.abs(residual) <= tolerance && inside < 0 && outside > 0))
          failures.push(`${name} vertex ${v} signed distances ${inside}, ${residual}, ${outside} mm`);
      }
    }
    if (!right) {
      // Approach pronasale from air at its authored height. The ridge
      // dives into the tip, so stopping at the ridge loses projection.
      const tip = read("noseTip");
      const forward = tip.rows.flat().reduce((a, b) => b[2] > a[2] ? b : a);
      const target = metres(forward);
      const origin: Point = [target[0] + read("nose").half! / 1000, target[1], target[2]];
      const { at, dot, distance } = first(origin, target);
      if (!(dot < 0 && at <= distance + accuracy))
        failures.push(`noseTip expected front at ${distance} m, hit ${at} m with dot ${dot}`);
    }
    for (const name of ["scapula", "spinalGroove", "patella", "infrapatellarHollow"]) {
      if (right && name === "spinalGroove") continue;
      const cut = name === "spinalGroove" || name === "infrapatellarHollow";
      const { rows } = read(name);
      // At the widest oval the first and opposite samples are radial
      // extrema. Its centre is buried for a ridge and in air for a cut.
      const row = rows[(rows.length - 1) / 2]!;
      const outer = metres(row[0]!);
      const inner = metres(row[row.length / 2]!);
      const origin = AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.add(outer, inner), 0.5);
      const target = cut ? inner : outer;
      const { at, dot, distance } = first(origin, target);
      // The host is two thirds of the way from the centre to the
      // crest. Halfway from there to the crest, material must change
      // sign between the unjoined loft and the complete signed body.
      const [forward, up, lateral] = AutoMovieGeometrySolidVector.add(origin, AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sub(target, origin), 5 / 6));
      const point: Point = [-1000 * lateral, 1000 * up, 1000 * forward];
      const original = name === "scapula" || name === "spinalGroove" ? back(point)
        : right ? rightLeg([-point[0], point[1], point[2]]) : leg(point);
      const assembled = distanceToSkin(point);
      if (!(cut ? original < 0 && assembled > 0 : original > 0 && assembled < 0))
        failures.push(`${name}${suffix} host ${original} mm, assembled ${assembled} mm`);
      // A rounded Boolean can extend beyond the extremum. A missing
      // operand meets the unmodified tube sooner, at 2/3 of this depth.
      if (!(Number.isFinite(at) && at >= distance - accuracy && (cut ? dot < 0 : dot > 0)))
        failures.push(`${name}${suffix} expected ${distance} m of relief, hit ${at} m with dot ${dot}`);
    }
    for (const name of ["noseRim", "helix"]) {
      const { rows } = read(name);
      // The transverse roll of the ala starts lateral and turns down.
      // The helix starts inward and turns over its crest half a turn later.
      const row = rows[Math.floor(rows.length / 2)]!;
      const crest = name === "noseRim" ? row.length / 4 : row.length / 2;
      const target = metres(row[crest]!);
      const opposite = metres(row[(crest + row.length / 2) % row.length]!);
      const { distance, at, dot } = first(AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.add(opposite, target), 0.5), target);
      if (!(dot > 0 && at >= distance - accuracy))
        failures.push(`${name}${suffix} expected radius ${distance} m, hit ${at} m with dot ${dot}`);
    }
    for (const name of ["thumb", "index", "middle", "ring", "pinky",
      "bigtoe", "indextoe", "middletoe", "ringtoe", "littletoe"]) {
      const plate = read(name + "Nail");
      // The last sample in a section is directly under the plate's
      // centre. Use a bed section, before the free edge turns inward.
      const row = plate.rows[Math.floor(plate.nail!.places.length / 2)]!;
      const target = metres(row[(row.length - 2) / 2]!);
      const { distance, at, dot } = first(metres(row.at(-1)!), target);
      if (!(dot > 0 && at >= distance - accuracy))
        failures.push(`${name}Nail${suffix} expected plate at ${distance} m, hit ${at} m with dot ${dot}`);
    }
    // Follow the plate normal to the exposed bowl, away from the meatus.
    // The shielded clearance behind the pinna cannot cut through its roof.
    const bowl = read("concha");
    const outward = AutoMovieGeometrySolidVector.sub(metres(bowl.end!), metres(bowl.start!));
    const canal = read("earCanal").rows[3]!;
    const opening = metres(AutoMovieGeometrySolidVector.scale(canal.reduce<Point>((sum, p) => AutoMovieGeometrySolidVector.add(sum, p), [0, 0, 0]), 1 / canal.length));
    const aside = (point: Point) => {
      const delta = AutoMovieGeometrySolidVector.sub(point, opening);
      return AutoMovieGeometrySolidVector.dot(delta, delta) - AutoMovieGeometrySolidVector.dot(delta, outward) ** 2 / AutoMovieGeometrySolidVector.dot(outward, outward);
    };
    const floor = bowl.rows[3]!.map(metres).reduce((a, b) => aside(b) > aside(a) ? b : a);
    const hit = first(AutoMovieGeometrySolidVector.add(floor, outward), floor);
    if (!(hit.dot < 0 && Math.abs(hit.at - hit.distance) <= accuracy))
      failures.push(`concha${suffix} expected floor at ${hit.distance} m, hit ${hit.at} m with dot ${hit.dot}`);
    for (const name of ["nostril", "earCanal"]) {
      const { start, rows, end } = read(name);
      const path = [
        metres(start!),
        ...rows.map((row) => metres(AutoMovieGeometrySolidVector.scale(
          row.reduce<Point>((sum, p) => AutoMovieGeometrySolidVector.add(sum, p), [0, 0, 0]), 1 / row.length,
        ))),
        metres(end!),
      ];
      // Each segment follows the axis of the bent cutter. A single
      // straight ray could strike a healthy sidewall behind the entrance.
      if (name === "earCanal") path.reverse();
      for (let i = 1; i < path.length; ++i) {
        const { at, dot, distance } = first(path[i - 1]!, path[i]!);
        const terminal = i === path.length - 1;
        if (terminal ? !(Math.abs(at - distance) <= accuracy && dot < 0) : at <= distance) {
          failures.push(`${name}${suffix} segment ${i} of ${distance} m hit ${at} m with dot ${dot}`);
          break;
        }
      }
    }
  }
  return failures;
}
