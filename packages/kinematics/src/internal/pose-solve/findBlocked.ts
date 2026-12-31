import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import { frameOfLink } from "../frame-moving/frameOfLink";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IMeasuringScene } from "../statement-measuring/IMeasuringScene";
import type { ISolidGap } from "../statement-measuring/ISolidGap";
import { prepareSolidOwners } from "../statement-measuring/prepareSolidOwners";
import { readSolids } from "../statement-measuring/readSolids";

/**
 * Tell how far the solids of one limb stand inside their gaps at one swept pose, and where the
 * solid lies that the worst of them stands in.
 *
 * The limb is a link with everything behind it. Only the pairs that keep it apart from something
 * outside it count, and only against a solid that has an end, since no other one has a middle.
 *
 * @returns Metres by which the worst pair is short of its gap, 0 where the limb is clear, with the
 *   middle of the ball around the solid outside, or `null` where a distance could not be read.
 */
export function findBlocked(
  solids: AutoMovieKinematicsStatementMeasuring.ISolids,
  scene: IMeasuringScene,
  body: number,
  limb: number,
): { readonly depth: number; readonly from: IAutoMovieVector3 | null } | null {
  const { pairs, first, bodies } = solids;
  const owner = (scene.clearance?.solids === solids ? scene.clearance.owner : undefined) ??
    prepareSolidOwners(solids);
  const { links } = scene.placing.bodies[body]!.rig;
  const inLimb = (solid: number): boolean => {
    if (owner(solid) !== body) return false;
    for (let at: number = solid - first[body]!; at > 0; at = links[at]!.parent)
      if (at === limb) return true;
    return false;
  };

  const numbers: number[] = [];
  const outside: number[] = [];
  for (let number: number = 0; number < pairs.length; ++number) {
    const { type, a, b } = pairs[number]!.pair;
    if (type !== "apart") continue;
    const ofA: boolean = inLimb(a);
    if (ofA === inLimb(b)) continue;
    const other: number = ofA ? b : a;
    if (bodies.balls[4 * other + 3] === Infinity) continue;
    numbers.push(number);
    outside.push(other);
  }
  const findings: StagedFinding[] = [];
  const gaps: readonly ISolidGap[] = readSolids(scene, solids, numbers, null, findings);
  if (findings.length > 0) return null;

  let depth: number = 0;
  let worst: number | null = null;
  for (const { pair, distance } of gaps) {
    const short: number = pairs[pair]!.pair.gap - distance;
    if (short <= depth) continue;
    depth = short;
    worst = outside[numbers.indexOf(pair)]!;
  }
  if (worst === null) return { depth: 0, from: null };

  const holder: number = owner(worst);
  const swept = scene.placing.links[holder];
  if (!swept) return null;
  const { position, rotation } = frameOfLink(swept.frames, worst - first[holder]!);
  return {
    depth,
    from: AutoMovieGeometryVector3.add(
      position,
      AutoMovieGeometryQuaternion.rotateVector(rotation, {
        x: bodies.balls[4 * worst]!,
        y: bodies.balls[4 * worst + 1]!,
        z: bodies.balls[4 * worst + 2]!,
      }),
    ),
  };
}
