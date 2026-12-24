import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type { IAutoMovieFrameReference, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";

import type { ITrialReader } from "./ITrialReader";
import { listWeights } from "./listWeights";
import { readRig } from "./readRig";
import { TRIAL_ORIGIN } from "./TRIAL_ORIGIN";

/** Seconds between two places from which an acceleration is read. */
const STEP: number = 0.005;

function bodyUnder(frame: IAutoMovieFrameReference): { readonly body: string; readonly part: string | null } | null {
  switch (frame.type) {
    case "offset":
      return bodyUnder(frame.from);
    case "body":
      return { body: frame.body, part: frame.frame ?? null };
    default:
      return null;
  }
}

/**
 * How far some bodies press beyond what they stand on, on level ground.
 *
 * Weight and acceleration of every link give one point at which the ground must
 * press. It has to lie inside the hull of the contacts that hold at that second.
 * The turning of each link about its own centre is left out, so a caller allows
 * for a centimetre or two.
 *
 * @param bodies All that the ground bears, with what is carried.
 * @returns Metres. Negative inside the hull.
 */
export function measureOverhang(reader: ITrialReader, bodies: readonly string[], second: number): number {
  const at = Math.min(Math.max(second, STEP), reader.end - STEP);
  const [before, now, after] = [at - STEP, at, at + STEP].map((moment) =>
    listWeights(reader.staging, bodies, (body, link) => reader.frame(body, link, moment)));
  assert.ok(before !== undefined && now !== undefined && after !== undefined);
  const gravity: number = -reader.staging.gravity.y;
  let force: number = 0;
  let [x, z]: [number, number] = [0, 0];
  now.forEach(({ mass, centre }, index) => {
    const speeding = (axis: "x" | "y" | "z"): number =>
      ((before[index]?.centre[axis] ?? 0) - 2 * centre[axis] + (after[index]?.centre[axis] ?? 0)) / STEP ** 2;
    const up: number = mass * (gravity + speeding("y"));
    force += up;
    x += up * centre.x - mass * speeding("x") * centre.y;
    z += up * centre.z - mass * speeding("z") * centre.y;
  });

  const corners: readonly IAutoMovieVector3[] = reader.relations(at).flatMap((id) => {
    const relation = reader.statements.get(id);
    if (relation?.type !== "relation" || bodyUnder(relation.a)?.body !== "ground") return [];
    const foot = bodyUnder(relation.b);
    assert.ok(foot !== null, `${id} joins no body`);
    const surface = readRig(reader.staging, foot.body).sites?.find((site) => site.id === foot.part)?.surface;
    assert.ok(surface !== undefined, `${id} has no surface`);
    const place = AutoMovieGeometryRigidTransform.prepareCompose(reader.frame(foot.body, foot.part, at));
    const points: readonly IAutoMovieVector3[] = surface.type === "patch"
      ? surface.outline.map((point) => ({ x: point.x, y: 0, z: point.z }))
      : surface.type === "line" ? surface.points : [TRIAL_ORIGIN.position];
    return points.map((position) => place({ position, rotation: TRIAL_ORIGIN.rotation }).position);
  });
  assert.ok(corners.length > 0, `nothing bears them at ${at}`);
  // A point lies outside a hull when some direction has it beyond every corner.
  return Math.max(...Array.from({ length: 180 }, (_, index) => {
    const [dx, dz]: readonly [number, number] = [Math.cos((index * Math.PI) / 90), Math.sin((index * Math.PI) / 90)];
    return (x * dx + z * dz) / force - Math.max(...corners.map((corner) => corner.x * dx + corner.z * dz));
  }));
}
