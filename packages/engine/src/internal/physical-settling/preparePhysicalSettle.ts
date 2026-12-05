import type {
  IAutoMoviePhysicalSegmentState,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import type { IPhysicalSettlingBox } from "./IPhysicalSettlingBox";
import type { IPhysicalSettlingContext } from "./IPhysicalSettlingContext";
import { preparePhysicalSettlingBoxes } from "./preparePhysicalSettlingBoxes";
import { preparePhysicalSettlingPassive } from "./preparePhysicalSettlingPassive";
import { readPhysicalSettlingOverlaps } from "./readPhysicalSettlingOverlaps";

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
 */
export function preparePhysicalSettle(
  context: IPhysicalSettlingContext,
): (step: number, t: number) => void {
  const { input, bound, membership }: IPhysicalSettlingContext = context;
  const limit: number = input.settleDuration! * input.rate;
  const { entries } = preparePhysicalSettlingBoxes(context);
  const colliderPlaces: Map<AutoMovieEngineXpbdBody, number[]> = new Map();
  for (const [place, { collider }] of entries.entries()) {
    const places: number[] | undefined = colliderPlaces.get(collider.body);
    if (places === undefined) colliderPlaces.set(collider.body, [place]);
    else places.push(place);
  }
  const bodies: ISettleBody[] = input.bodies.map(
    (
      body: IAutoMoviePhysicalSimulationInput.IBody,
      at: number,
    ): ISettleBody => ({
      passive: preparePhysicalSettlingPassive(context, body, at),
      quiet: prepareQuiet(context, at, colliderPlaces),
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
    for (const [i, j] of [...unions, ...readPhysicalSettlingOverlaps(scene)]) {
      const a: number = root(parent, i);
      const b: number = root(parent, j);
      if (a !== b) parent[Math.max(a, b)] = Math.min(a, b);
    }

    const quietness: boolean[] = bodies.map(
      ({ passive, quiet }: ISettleBody, at: number): boolean =>
        bound.settled[at] === undefined && passive(step, t) && quiet(current),
    );
    // Each body's island, -1 without a collider, and by island whether every
    // member is still.
    const island: number[] = bodies.map((): number => -1);
    const still: boolean[] = scene.map((): boolean => true);
    for (const [index, { owner }] of scene.entries()) {
      const name: number = root(parent, index);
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

/**
 * What decides one body's settling.
 */
interface ISettleBody {
  /** Whether the tracker leaves it to the solver. */
  passive: (step: number, t: number) => boolean;

  /** Whether none of its points moves, given the scene's boxes. */
  quiet: (scene: readonly (IPhysicalSettlingBox | undefined)[]) => boolean;
}

/**
 * A collider's island, named by its first collider.
 */
function root(parent: readonly number[], index: number): number {
  let at: number = index;
  while (parent[at] !== at) at = parent[at]!;
  return at;
}

/**
 * Prepare whether no point of any of the body's segments moves the contact
 * tolerance in one cached interval. `(|v| + |w| r) / rate`, with `r` the
 * farthest corner of the segment's collider bounds from its centre of mass,
 * bounds every point's travel: `|v + w x p| <= |v| + |w| |p|`.
 */
function prepareQuiet(
  context: IPhysicalSettlingContext,
  at: number,
  colliderPlaces: ReadonlyMap<AutoMovieEngineXpbdBody, readonly number[]>,
): (scene: readonly (IPhysicalSettlingBox | undefined)[]) => boolean {
  const { input, bound }: IPhysicalSettlingContext = context;
  const limit: number = input.contactTolerance! * input.rate;
  const segments = bound.segments[at]!.map((rigid) => ({
    rigid,
    places: colliderPlaces.get(rigid) ?? [],
  }));
  return (scene: readonly (IPhysicalSettlingBox | undefined)[]): boolean => {
    for (const { rigid, places } of segments) {
      const centre: IAutoMovieVector3 = rigid.worldCom();
      let reach: number = 0;
      for (const place of places) {
        const entry: IPhysicalSettlingBox | undefined = scene[place];
        if (entry === undefined) continue;
        for (const x of [entry.box.min.x, entry.box.max.x])
          for (const y of [entry.box.min.y, entry.box.max.y])
            for (const z of [entry.box.min.z, entry.box.max.z])
              reach = Math.max(
                reach,
                AutoMovieEngineVector3.length(
                  AutoMovieEngineVector3.subtract({ x, y, z }, centre),
                ),
              );
      }
      if (
        AutoMovieEngineVector3.length(rigid.linvel()) +
          AutoMovieEngineVector3.length(rigid.angvel()) * reach >
        limit
      )
        return false;
    }
    return true;
  };
}


/** The zero velocity a settled body holds. */
const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
