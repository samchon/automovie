import { AutoMovieGeometryGarment as Cloth } from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import {
  AutoMoviePhysicsSoftBody as Soft,
  type AutoMoviePhysicsGarmentMotion as Garment,
} from "@automovie/physics";

import { routeIndex } from "../movement/routeIndex";
import type { IMaterialKey } from "./IMaterialKey";
import type { IPlayedMaterial } from "./IPlayedMaterial";
import type { IReplayInput } from "./IReplayInput";

/**
 * Read a solved material at any second of its clock.
 *
 * A cloth that was cut is read with the particles and triangles that it has in the end.
 *
 * @param wearer The person it follows. A followed cloth is drawn between its steps too.
 * @param keys What is shown instead of the solved steps, in order of time.
 */
export function bindMaterial(
  { domain: staged, worn }: IReplayInput,
  history: Soft.IHistory | Garment.IHistory,
  wearer?: string,
  keys?: readonly IMaterialKey[],
): IPlayedMaterial {
  const cut = "cut" in history ? history.cut : undefined;
  const domain = cut?.domain ?? staged;
  const replay = Soft.bindReplay(domain, history);
  const draw = Soft.prepareSoftBodySurfaceGeometry(domain);
  const stepAt = Soft.prepareSoftBodyStepAt(domain);
  const dt = domain.solver.fixedStepDuration;

  /** The last shown pose at or before an instant, and the share of the next one that a followed cloth shows. */
  function shown(
    seconds: number,
  ): { step: number; from: ArrayLike<number>; next: ArrayLike<number> | null; fraction: number } {
    if (keys) {
      const i = routeIndex(keys, seconds, (row) => row.time);
      const { step, time, positions: from } = keys[i]!;
      const after = keys[i + 1];
      return wearer && after && seconds > time
        ? {
            step,
            from,
            next: after.positions,
            fraction: (seconds - time) / (after.time - time),
          }
        : { step, from, next: null, fraction: 0 };
    }
    const step = stepAt(seconds);
    const from = history.frames[step]!;
    const next = history.frames[step + 1];
    return wearer && next && seconds > step * dt
      ? { step, from, next, fraction: (seconds - step * dt) / dt }
      : { step, from, next: null, fraction: 0 };
  }
  function positions(seconds: number): number[] {
    return keys ? Array.from(shown(seconds).from) : replay.positions(seconds);
  }
  const sites = new Map(
    (cut?.topology ?? worn?.topology)?.sites?.map((site) => [site.id, site]),
  );
  return {
    wearer,
    positions,
    rim(name, seconds) {
      if (!keys) return replay.rim(name, seconds);
      const row = shown(seconds).from;
      return history.rims.get(name)?.map((i): Vector => ({ x: row[3 * i]!, y: row[3 * i + 1]!, z: row[3 * i + 2]! })) ?? null;
    },
    load: replay.load,
    surface(seconds) {
      const { step, next, fraction } = shown(seconds);
      const row = positions(seconds);
      if (next)
        for (let i = 0; i < row.length; ++i)
        row[i] = row[i]! * (1 - fraction) + next[i]! * fraction;
      return draw({ step, positions: row });
    },
    site(id, seconds): Frame | null | undefined {
      const place = sites.get(id);
      if (!place) return undefined;
      const { from, next, fraction } = shown(seconds);
      const read = (row: number) =>
        next ? from[row]! * (1 - fraction) + next[row]! * fraction : from[row]!;
      return Cloth.readSite(place, (particle) => ({
        x: read(3 * particle),
        y: read(3 * particle + 1),
        z: read(3 * particle + 2),
      }));
    },
  };
}
