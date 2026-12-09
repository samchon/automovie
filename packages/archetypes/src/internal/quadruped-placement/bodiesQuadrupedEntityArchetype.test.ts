import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineEntity } from "@automovie/engine";
import type {
  AutoMovieQuadrupedLink,
  IAutoMovieLinkBody,
  IAutoMovieModelPart,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieArchetypeHorse } from "../../animals/AutoMovieArchetypeHorse";
import { prepareOfQuadrupedSkeletonArchetype } from "../quadruped-anatomy/prepareOfQuadrupedSkeletonArchetype";
import { QUADRUPED_SKELETON_BONES } from "../quadruped-anatomy/QUADRUPED_SKELETON_BONES";
import { QUADRUPED_ENTITY_IDENTITY } from "./QUADRUPED_ENTITY_IDENTITY";
import { QuadrupedRecord } from "./QuadrupedRecord";
import { bodiesQuadrupedEntityArchetype } from "./bodiesQuadrupedEntityArchetype";

const BONES: ReadonlySet<string> = new Set(QUADRUPED_SKELETON_BONES);

// The animal's link bodies, carried from its own rig at rest.
function bodiesOf(animal: ReturnType<typeof AutoMovieArchetypeHorse.create>): IAutoMovieLinkBody<AutoMovieQuadrupedLink>[] {
  const rig = prepareOfQuadrupedSkeletonArchetype(animal)(animal);
  const rest: Readonly<Record<AutoMovieQuadrupedLink, IAutoMovieRigidTransform>> = AutoMovieEngineEntity.prepare<
    AutoMovieQuadrupedLink,
    string
  >({ id: animal.id, profile: "quadruped", rig, bodies: [], sites: [], slots: [], effectors: [] }).pose({
    root: QUADRUPED_ENTITY_IDENTITY,
    links: {},
    travels: {},
  }).links;
  return bodiesQuadrupedEntityArchetype(animal, QuadrupedRecord(animal).species, rig, rest);
}

describe("bodiesQuadrupedEntityArchetype", (): void => {
  const horse = AutoMovieArchetypeHorse.create({}, 1);
  const bodies: IAutoMovieLinkBody<AutoMovieQuadrupedLink>[] = bodiesOf(horse);

  test("gives every part to exactly one link, each bar to its own", (): void => {
    const carried: string[] = bodies.flatMap((body: IAutoMovieLinkBody<AutoMovieQuadrupedLink>): string[] => body.parts);
    assert.deepEqual(
      [...carried].sort(),
      horse.parts.map((part: IAutoMovieModelPart): string => part.id).sort(),
    );
    for (const body of bodies)
      if (BONES.has(body.link)) assert.equal(body.parts[0], body.link);
  });

  test("rides the nodding tack on the head, the quartered on the hindquarters and every other accessory on the trunk", (): void => {
    const harnessed = AutoMovieArchetypeHorse.create({ tack: "harness" }, 1);
    const tacked = QuadrupedRecord(harnessed).species;
    const carried: IAutoMovieLinkBody<AutoMovieQuadrupedLink>[] = bodiesOf(harnessed);
    const head: IAutoMovieLinkBody<AutoMovieQuadrupedLink> | undefined = carried.find((body) => body.link === "head");
    const hindquarters: IAutoMovieLinkBody<AutoMovieQuadrupedLink> | undefined = carried.find((body) => body.link === "hindquarters");
    const trunk: IAutoMovieLinkBody<AutoMovieQuadrupedLink> | undefined = carried.find((body) => body.link === "trunk");
    assert.ok(head !== undefined && hindquarters !== undefined && trunk !== undefined);
    assert.ok(hindquarters.parts.includes("crupper") && hindquarters.parts.includes("breeching-1"));
    for (const part of harnessed.parts) {
      if (BONES.has(part.id)) continue;
      const owner = tacked.nodding.includes(part.id) ? head : (tacked.quartered ?? []).includes(part.id) ? hindquarters : trunk;
      assert.ok(owner.parts.includes(part.id), part.id);
    }
  });

  test("weighs the whole animal, each link the sum of its parts' masses", (): void => {
    const total: number = Object.values(horse.masses).reduce((sum: number, mass: number): number => sum + mass, 0);
    const weighed: number = bodies.reduce((sum: number, body): number => sum + body.body.mass, 0);
    assert.ok(Math.abs(weighed - total) < 1e-9 * total, `${weighed} vs ${total}`);
    for (const body of bodies) {
      const own: number = body.parts.reduce((sum: number, id: string): number => sum + (horse.masses[id] ?? 0), 0);
      assert.ok(Math.abs(body.body.mass - own) < 1e-12, body.link);
      assert.equal(body.body.centerOfMass === null, body.body.mass === 0, body.link);
    }
  });
});
