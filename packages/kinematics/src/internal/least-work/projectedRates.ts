import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometrySurfaceGapOperations,
  AutoMovieGeometrySurfaceLineOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameDerived,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { LINE_SUNK } from "../frame-reading/LINE_SUNK";
import { listLines } from "../frame-reading/listLines";
import type { IFrameRates } from "./IFrameRates";
import type { IRateGround } from "./IRateGround";
import { laidStretch } from "./laidStretch";
import { placeMiddle } from "./placeMiddle";

const STILL: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

/** One solid that the line may meet, as it stands half way. */
interface IStanding {
  readonly line: ReturnType<typeof listLines>[number];
  readonly name: string;
  readonly at: IAutoMovieRigidTransform;
  readonly rates: IFrameRates;
}

/**
 * Bound a frame that is laid along a line onto the first surface that the line meets, or say what is
 * missing.
 *
 * With `n` the normal, `e` the line, `v_o` the speed of its start and `v_s` that of the surface at the
 * place, the place moves with `v_o − e (n·v_o)/(n·e) + e (n·v_s)/(n·e)`, so by no more than
 * `(|v_o| + |v_s|) / |n·e|`. `|n·e|` has a least value all around the place that is met half way as
 * long as the surface is that of one convex solid and nothing else comes near the line. The normal
 * turns with the surface, and on a ball of radius `r` by the slip over `r` besides. `+Z` is laid onto
 * the surface, so it turns by what the source and the normal turn, over the sine of the angle between
 * both.
 *
 * On a flat face that rests the place is one linear map of the start, so all of its rates have a
 * bound. Else only the first one has. Where the line can pass over an edge to something else, the
 * frame can jump and has none, and a shorter interval may have one.
 *
 * @param inner The rates of the frame from which the line starts.
 * @param bound Bounds any other frame.
 */
export function projectedRates(
  ground: IRateGround, frame: IAutoMovieResolvedFrameDerived, inner: IFrameRates, bound: (frame: IAutoMovieResolvedFrame) => IFrameRates | string,
): IFrameRates | string {
  const { addScaled, angleBetween, distance: between, length } = AutoMovieGeometryVector3;
  const { rule } = frame;
  if (rule.type !== "projected") return "The frame is not laid onto a surface.";
  const along: IAutoMovieVector3 = rule.direction ?? { x: 0, y: -1, z: 0 };
  const { bodies } = ground.staging;
  const lines = Array.from(frame.bodies).flatMap((body) => listLines(bodies[body]!.rig).map((line) => ({ line, body })));
  const links: readonly IAutoMovieResolvedFrameFixed[] = lines.map(({ line, body }) => (line.inWorld
    ? { type: "fixed", body: -1, link: -1, site: -1, transform: STILL }
    : { type: "fixed", body, link: line.link, site: -1, transform: STILL }));
  const middle = placeMiddle(ground, [frame.of[0]!, ...links]);
  if (typeof middle === "string") return middle;
  const source: IAutoMovieRigidTransform = middle[0]!;

  const solids: IStanding[] = [];
  let met: { readonly number: number; readonly distance: number; readonly normal: IAutoMovieVector3 } | null = null;
  for (const [number, { line, body }] of lines.entries()) {
    const rates: IFrameRates | string = bound(links[number]!);
    if (typeof rates === "string") return rates;
    const at: IAutoMovieRigidTransform = middle[number + 1]!;
    solids.push({ line, at, rates, name: bodies[body]!.id });
    const found = AutoMovieGeometrySurfaceLineOperations.meetSurfaceLine(line.body, ...seenFrom(at), LINE_SUNK);
    if (found !== null && (met === null || found.distance < met.distance))
      met = { number, distance: found.distance, normal: AutoMovieGeometryQuaternion.rotateVector(at.rotation, found.normal) };
  }
  if (met === null) return "A frame is laid onto a surface along a line that meets none, so nothing bounds where it can be.";

  const { number, distance, normal } = met;
  const { line: { body, solid }, at: under, rates: carrier, name }: IStanding = solids[number]!;
  if (solid.kind === "mesh" || solid.kind === "terrain")
    // @todo Bound the slope of a ground and of a mesh around the line. Neither is convex, so the depths
    // at some lines tell nothing of those between them. It needs the triangles near a line.
    return `A frame is laid onto ${name}, whose surface is no convex solid, and how steep that is around it is not known.`;

  const half: number = (ground.interval.end - ground.interval.start) / 2;
  const [speed, spin, rises, turns] = [inner.place[1]!, inner.turn[1]!, carrier.place[1]!, carrier.turn[1]!];
  const place: IAutoMovieVector3 = addScaled(source.position, along, distance);
  const arm: number = length(AutoMovieGeometryRigidTransform.preparePoint(AutoMovieGeometryRigidTransform.inverse(under))(place));
  const moved: number = half * (speed + rises + turns * arm);
  const jumps = (reason: string): IFrameRates | string => (moved < ground.staging.staging.tolerance.distance
    ? reason
    // Its place is finite at every second. Beside a rate without a bound no greatest length of it counts.
    : { place: Float64Array.of(inner.place[0]! + Math.abs(distance), Infinity, Infinity, Infinity, Infinity), turn: Float64Array.of(1, Infinity, Infinity, Infinity, Infinity) });
  const rests: boolean = moved === 0 && turns === 0;
  const stretch: ReturnType<typeof laidStretch> = rests
    ? { steep: 1, spread: 0, flat: true }
    : laidStretch(body, ...seenFrom(under), moved, half * turns, distance);
  if (stretch === null || distance - stretch.spread - moved <= -LINE_SUNK)
    return jumps(`A frame is laid onto ${name} at an edge of its surface, where it can jump.`);

  const { steep, spread, flat } = stretch;
  const slips: number = rises + turns * (arm + moved + spread);
  const first: number = steep * (speed + slips);
  if (!isClear(half * Math.max(speed, first))) return jumps(`A frame is laid onto ${name} where something else comes near its line, so what the line meets first can change.`);

  const round: number = flat ? 0 : solid.kind === "sphere" || solid.kind === "capsule" ? (first + slips) / solid.radius : Infinity;
  const tilt: number = turns + round;
  const ahead: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(source.rotation, { x: 0, y: 0, z: 1 });
  const upright: number = angleBetween(normal, ahead);
  const [low, high] = [upright - half * (spin + tilt), upright + half * (spin + tilt)];
  // Between two angles below half a turn the sine is least at one of them.
  const sine: number = low > 0 && high < Math.PI ? Math.min(AutoMovieGeometryMath.sin(low), AutoMovieGeometryMath.sin(high)) : 0;
  const turned: number = spin + tilt === 0 ? 0 : sine > 0 ? tilt + (spin + tilt) / sine : Infinity;
  const isLinear: boolean = flat && rises === 0 && turns === 0;
  const higher = (order: number): number => (isLinear ? steep * inner.place[order]! : first === 0 ? 0 : Infinity);
  const later: number = turned === 0 ? 0 : Infinity;
  return {
    place: Float64Array.of(inner.place[0]! + Math.abs(distance) + spread + moved, first, higher(2), higher(3), higher(4)),
    turn: Float64Array.of(1, turned, later, later, later),
  };

  /** The start of the line and its direction in the axes of a solid. */
  function seenFrom(at: IAutoMovieRigidTransform): readonly [start: IAutoMovieVector3, along: IAutoMovieVector3] {
    const back: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.inverse(at);
    return [AutoMovieGeometryRigidTransform.preparePoint(back)(source.position), AutoMovieGeometryQuaternion.rotateVector(back.rotation, along)];
  }

  /** Whether no other solid can come to the line between its start and the place that it meets. */
  function isClear(aside: number): boolean {
    const others: readonly IStanding[] = solids.filter((_, index) => index !== number);
    if (others.length === 0) return true;
    const ends: readonly IAutoMovieVector3[] = [addScaled(source.position, along, -LINE_SUNK), place];
    const { value: tube } = AutoMovieGeometrySurfaceGapOperations.prepareSurfaceGap({ kind: "points", parts: [ends], radius: 0, disc: null });
    return tube !== null && others.every(({ line: { gap }, at, rates }) => {
      const surface = gap();
      // Nothing of it is a surface, so no line meets it either.
      if (surface === null) return true;
      const [shift, turn] = [rates.place[1]!, half * rates.turn[1]!];
      if (turn >= 1) return false;
      const far: number = Math.max(...ends.map((end) => between(end, at.position)));
      // A point of it that comes to the line is as far from its link as the line there, and as what it moves besides.
      const comes: number = (half * shift + turn * (far + aside)) / (1 - turn);
      const work = AutoMovieGeometrySurfaceGapOperations.createSurfaceGapWorkspace([tube, surface]);
      return !AutoMovieGeometrySurfaceGapOperations.readSurfaceGap(tube, STILL, surface, at, aside + comes + Number.EPSILON, work, AutoMovieGeometrySurfaceGapOperations.createSurfaceGap());
    });
  }
}
