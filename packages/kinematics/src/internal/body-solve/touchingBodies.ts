import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryPhysics as Physics,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometrySeparationOperations as Separation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IBodyMember } from "./IBodyMember";

/** Metres between two bodies from which one may have to make way for the other. */
const BAND: number = Film.FILM_SELF;

/** Where the parts of one body are at one instant. */
interface IPresence {
  /** The place and the turn of each bone, seven numbers a bone. */
  readonly placement: Float64Array;
  readonly centre: Vector;
  /** No part of the body is farther than this from the centre. */
  readonly around: number;
}

/**
 * Tell which bodies come near each other at one of these instants.
 *
 * Only the bodies of one group can make way for each other. A pair that is
 * already in one group is not looked at. Two bodies whose surrounding spheres
 * are apart are not compared part by part.
 *
 * @param joined Whether two bodies are in one group already.
 * @param join Puts two bodies in one group.
 */
export function touchingBodies(
  members: readonly Pick<IBodyMember, "id" | "material" | "read">[],
  instants: readonly Reader.IInstant[],
  { joined, join }: { joined(first: string, second: string): boolean; join(first: string, second: string): void },
): void {
  const bodies = members.flatMap(({ id, material, read }) => {
    const parts = material()?.segments.segments.filter(({ shapes }) => shapes.length) ?? [];
    if (!parts.length) return [];
    const reaches: readonly number[] = parts.map(({ shapes }) => shapes.reduce((most, shape) => {
      const { points, radius } = Physics.modelSolidCore(shape);
      return points.reduce((reach, point) => Math.max(reach, V.length(point) + radius), most);
    }, 0));
    const solid: Separation.ISeparationBody = { bones: parts.map(({ bone }) => bone), segments: parts };
    return [{ id, solid, present(instant: Reader.IInstant): IPresence | null {
      const subject: Reader.ISubject | null = read(instant);
      if (!subject?.bones) return null;
      const world = Rigid.prepareCompose(subject.root);
      const placement: Float64Array = new Float64Array(7 * parts.length);
      const centre: Vector = subject.root.position;
      let around: number = 0;
      for (const [i, { bone }] of parts.entries()) {
        const resolved = subject.bones[Index[bone as Bone]];
        if (!resolved) return null;
        const { position: p, rotation: q }: Frame = world(Rigid.bone(resolved));
        placement.set([p.x, p.y, p.z, q.x, q.y, q.z, q.w], 7 * i);
        around = Math.max(around, V.distance(p, centre) + reaches[i]!);
      }
      return { placement, centre, around };
    } }];
  });
  const open = bodies.flatMap((first, i) => bodies.slice(i + 1).map((second, k) =>
    ({ first, second, i, j: i + 1 + k, set: null as Separation.ISeparationSet | null })));
  for (const instant of instants) {
    const waiting = open.filter(({ first, second }) => !joined(first.id, second.id));
    if (!waiting.length) return;
    const asked: ReadonlySet<number> = new Set(waiting.flatMap(({ i, j }) => [i, j]));
    const present: readonly (IPresence | null)[] = bodies.map((body, i) => asked.has(i) ? body.present(instant) : null);
    for (const pair of waiting) {
      const one: IPresence | null = present[pair.i]!, two: IPresence | null = present[pair.j]!;
      if (!one || !two || V.distance(one.centre, two.centre) >= one.around + two.around + BAND) continue;
      pair.set ??= Separation.prepareSeparationSet({ bodies: [pair.first.solid, pair.second.solid],
        gap: (first, second) => first.body === second.body ? null : 0 });
      if (pair.set.near([one.placement, two.placement], BAND).length) join(pair.first.id, pair.second.id);
    }
  }
}
