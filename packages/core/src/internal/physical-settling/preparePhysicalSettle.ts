import type {
  IAutoMoviePhysicalSegmentState,
  IAutoMoviePhysicalSimulationInput,
} from "@automovie/interface";

import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";
import { ZERO } from "../vectors/vector3/ZERO";
import type { IPhysicalSettleBody } from "./IPhysicalSettleBody";
import type { IPhysicalSettlingBox } from "./IPhysicalSettlingBox";
import type { IPhysicalSettlingContext } from "./IPhysicalSettlingContext";
import { preparePhysicalSettleQuiet } from "./preparePhysicalSettleQuiet";
import { preparePhysicalSettlingBoxes } from "./preparePhysicalSettlingBoxes";
import { preparePhysicalSettlingOverlaps } from "./preparePhysicalSettlingOverlaps";
import { preparePhysicalSettlingPassive } from "./preparePhysicalSettlingPassive";
import { rootPhysicalSettle } from "./rootPhysicalSettle";

/**
 * Prepare the settling after a cached step's substeps, which counts stillness
 * and settles islands.
 *
 * An island is a connected group of unsettled bodies whose collider bounds
 * overlap; a collider no body owns is a member that is never still. An
 * island is still when every member is passive and quiet. Each member of a
 * still island counts one more still frame and every other unsettled body
 * restarts, and an island whose every member has stayed still for more than
 * `settleSeconds` settles whole: its segments leave the solver at rest and
 * their poses hold from this frame.
 *
 * A settled body's colliders are not measured at all: the final-frame bounds
 * are read only at the settlement membership boundary, as Box2D moves a slept
 * island out of the awake solver set so its step no longer visits it
 * (`b2TrySleepIsland`, `src/solver_set.c:155-188`, box2d 8c66146, MIT).
 * Unowned and kinematic colliders stay in the scene, since either can bridge
 * two bodies and keep their island awake.
 */
export function preparePhysicalSettle(
  context: IPhysicalSettlingContext,
): (step: number, t: number) => void {
  const { input, bound, membership }: IPhysicalSettlingContext = context;
  const limit: number = input.settleDuration! * input.rate;
  const { entries } = preparePhysicalSettlingBoxes(context);
  const overlaps: (scene: readonly IPhysicalSettlingBox[]) => [number, number][] =
    preparePhysicalSettlingOverlaps();
  const colliderPlaces: Map<AutoMovieCoreXpbdBody, number[]> = new Map();
  for (const [place, { collider }] of entries.entries()) {
    const places: number[] | undefined = colliderPlaces.get(collider.body);
    if (places === undefined) colliderPlaces.set(collider.body, [place]);
    else places.push(place);
  }
  const bodies: IPhysicalSettleBody[] = input.bodies.map(
    (
      body: IAutoMoviePhysicalSimulationInput.IBody,
      at: number,
    ): IPhysicalSettleBody => ({
      passive: preparePhysicalSettlingPassive(context, body, at),
      quiet: preparePhysicalSettleQuiet(context, at, colliderPlaces),
    }),
  );
  return (step: number, t: number): void => {
    // Keep the original collider indices for quietness, even when the active
    // island pass can omit the settled colliders without reading their bounds.
    const current: (IPhysicalSettlingBox | undefined)[] = [];
    const scene: IPhysicalSettlingBox[] = [];
    for (const { owner, collider } of entries) {
      if (owner >= 0 && bound.settled[owner] !== undefined) {
        current.push(undefined);
        continue;
      }
      const entry: IPhysicalSettlingBox = { owner, box: collider.bounds() };
      current.push(entry);
      scene.push(entry);
    }

    // Union-find over the colliders: one body's colliders, and any two whose
    // bounds overlap, share an island, named by its first collider, the
    // least index whatever order the unions take.
    const firsts: number[] = bodies.map((): number => -1);
    const unions: [number, number][] = [];
    for (const [index, { owner }] of scene.entries()) {
      if (owner < 0) continue;
      if (firsts[owner]! < 0) firsts[owner] = index;
      else unions.push([firsts[owner]!, index]);
    }
    const parent: number[] = scene.map(
      (_: IPhysicalSettlingBox, index: number): number => index,
    );
    for (const [i, j] of [...unions, ...overlaps(scene)]) {
      const a: number = rootPhysicalSettle(parent, i);
      const b: number = rootPhysicalSettle(parent, j);
      if (a !== b) parent[Math.max(a, b)] = Math.min(a, b);
    }

    const quietness: boolean[] = bodies.map(
      ({ passive, quiet }: IPhysicalSettleBody, at: number): boolean =>
        bound.settled[at] === undefined && passive(step, t) && quiet(current),
    );
    // Each body's island, -1 without a collider, and by island whether every
    // member is still.
    const island: number[] = bodies.map((): number => -1);
    const still: boolean[] = scene.map((): boolean => true);
    for (const [index, { owner }] of scene.entries()) {
      const name: number = rootPhysicalSettle(parent, index);
      if (owner >= 0) island[owner] = name;
      still[name] = still[name]! && quietness[owner] === true;
    }

    // By island, its members' fewest still frames.
    const fewest: number[] = scene.map((): number => Infinity);
    for (const [at, name] of island.entries()) {
      if (bound.settled[at] !== undefined) continue;
      if (name < 0 || !still[name]!) {
        bound.still[at] = 0;
        continue;
      }
      const count: number = bound.still[at]! + 1;
      bound.still[at] = count;
      fewest[name] = Math.min(fewest[name]!, count);
    }
    for (const [at, name] of island.entries()) {
      if (
        name < 0 ||
        bound.settled[at] !== undefined ||
        fewest[name] === Infinity ||
        fewest[name]! <= limit
      )
        continue;
      const held: Record<string, IAutoMoviePhysicalSegmentState> =
        Object.create(null);
      for (const [segment, rigid] of bound.segments[at]!.entries()) {
        held[bound.bones[at]![segment]!] = {
          position: rigid.translation(),
          rotation: rigid.rotation(),
          velocity: { ...ZERO },
          angularVelocity: { ...ZERO },
        };
        rigid.setLinvel(ZERO);
        rigid.setAngvel(ZERO);
        rigid.setDynamic(false);
      }
      membership.write(at, held);
      bound.still[at] = 0;
    }
  };
}
