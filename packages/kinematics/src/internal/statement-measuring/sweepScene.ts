import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPose,
} from "@automovie/interface";

import type { IMeasuringGround } from "./IMeasuringGround";
import type { IMeasuringScene } from "./IMeasuringScene";
import { sweepBodies } from "./sweepBodies";

/** Sweep the bodies of one pose for everything that the prepared statements read of it. */
export function sweepScene(
  { asks, placing, kept, heldValues, paths, solids, selection, clearance, masses, sweepPlan, upperOnlySolids }: IMeasuringGround,
  pose: IAutoMovieResolvedPose,
  unknowns: readonly IAutoMovieResolvedPart.IUnknown[],
): IMeasuringScene {
  let derivativeBodies: Set<number> | null = null;
  if (unknowns.length > 0) {
    derivativeBodies = new Set();
    for (let i: number = 0; i < unknowns.length; ++i)
      derivativeBodies.add(unknowns[i]!.body);
  }
  const matchingPlan: readonly (IMeasuringGround.ISweepBody | undefined)[] | undefined =
    sweepPlan !== undefined && sweepPlan.asks === asks
      ? sweepPlan.bodies
      : undefined;
  const { links, moves } = sweepBodies(
    placing,
    pose,
    [],
    solids,
    true,
    derivativeBodies,
    masses,
    matchingPlan,
    matchingPlan === undefined ? asks : undefined,
  );
  const bodyCount: number = placing.bodies.length;
  const columnsByBody: (IMeasuringScene.IColumns | undefined)[] = new Array(
    bodyCount,
  );
  let width: number = 0;
  const columns: IMeasuringScene.IColumns[] = new Array(unknowns.length);
  for (let i: number = 0; i < unknowns.length; ++i) {
    const { body, root, coordinates } = unknowns[i]!;
    const offset: number = root ? 6 : 0;
    const freedoms: Int32Array = new Int32Array(offset + coordinates.length);
    const totalFreedoms: number = 6 +
      placing.bodies[body]!.rig.coordinates.length;
    const freeMask: Uint8Array = new Uint8Array(totalFreedoms);
    if (root) {
      for (let k: number = 0; k < 6; ++k) {
        freedoms[k] = k;
        freeMask[k] = 1;
      }
    }
    for (let k: number = 0; k < coordinates.length; ++k) {
      const f: number = 6 + coordinates[k]!;
      freedoms[offset + k] = f;
      freeMask[f] = 1;
    }
    const first: number = width;
    width += freedoms.length;
    const known = paths?.unknowns === unknowns ? paths.bodies : undefined;
    const chains = known?.get(body) ??
      new Map<number, IMeasuringScene.IChain>();
    known?.set(body, chains);
    const entry: IMeasuringScene.IColumns = {
      body,
      first,
      freedoms,
      freeMask,
      chains,
    };
    columns[i] = entry;
    columnsByBody[body] = entry;
  }
  const poseByBody: (IAutoMovieResolvedPose.IBody | undefined)[] = new Array(
    bodyCount,
  );
  for (let i: number = 0; i < pose.bodies.length; ++i) {
    const one = pose.bodies[i]!;
    poseByBody[one.body] = one;
  }
  return {
    pose,
    placing: { ...placing, links },
    moves,
    columns,
    width,
    kept,
    twists: new Map(),
    ...(heldValues === undefined ? {} : { heldValues }),
    solids,
    ...(selection && { selection }),
    ...(clearance ? { clearance } : {}),
    columnsByBody,
    poseByBody,
    ...(upperOnlySolids === undefined ? {} : { upperOnlySolids }),
  };
}
