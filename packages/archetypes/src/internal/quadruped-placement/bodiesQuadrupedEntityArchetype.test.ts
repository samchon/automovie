import { AutoMovieEngineEntity } from "@automovie/engine";
import type {
  AutoMovieQuadrupedLink,
  IAutoMovieLinkBody,
  IAutoMovieModelPart,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeHorse } from "../../animals/AutoMovieArchetypeHorse";
import { prepareOfQuadrupedSkeletonArchetype } from "../quadruped-anatomy/prepareOfQuadrupedSkeletonArchetype";
import { QUADRUPED_SKELETON_BONES } from "../quadruped-anatomy/QUADRUPED_SKELETON_BONES";
import { QUADRUPED_ENTITY_IDENTITY } from "./QUADRUPED_ENTITY_IDENTITY";
import { QuadrupedRecord } from "./QuadrupedRecord";
import { bodiesQuadrupedEntityArchetype } from "./bodiesQuadrupedEntityArchetype";

const BONES: ReadonlySet<string> = new Set(QUADRUPED_SKELETON_BONES);

describe("bodiesQuadrupedEntityArchetype", (): void => {
  const horse = AutoMovieArchetypeHorse.create({}, 1);
  const species = QuadrupedRecord(horse).species;
  const rig = prepareOfQuadrupedSkeletonArchetype(horse)(horse);
  const rest: Readonly<Record<AutoMovieQuadrupedLink, IAutoMovieRigidTransform>> = AutoMovieEngineEntity.prepare<
    AutoMovieQuadrupedLink,
    string
  >({ id: horse.id, profile: "quadruped", rig, bodies: [], sites: [], slots: [], effectors: [] }).pose({
    root: QUADRUPED_ENTITY_IDENTITY,
    links: {},
    travels: {},
  }).links;
  const bodies: IAutoMovieLinkBody<AutoMovieQuadrupedLink>[] = bodiesQuadrupedEntityArchetype(horse, species, rig, rest);

  test("gives every part to exactly one link, each bar to its own", (): void => {
    const carried: string[] = bodies.flatMap((body: IAutoMovieLinkBody<AutoMovieQuadrupedLink>): string[] => body.parts);
    assert.deepEqual(
      [...carried].sort(),
      horse.parts.map((part: IAutoMovieModelPart): string => part.id).sort(),
    );
    for (const body of bodies)
      if (BONES.has(body.link)) assert.equal(body.parts[0], body.link);
  });

  test("rides the nodding tack on the head and every other accessory on the trunk", (): void => {
    const head: IAutoMovieLinkBody<AutoMovieQuadrupedLink> | undefined = bodies.find((body) => body.link === "head");
    const trunk: IAutoMovieLinkBody<AutoMovieQuadrupedLink> | undefined = bodies.find((body) => body.link === "trunk");
    assert.ok(head !== undefined && trunk !== undefined);
    for (const part of horse.parts) {
      if (BONES.has(part.id)) continue;
      const owner = species.nodding.includes(part.id) ? head : trunk;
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
