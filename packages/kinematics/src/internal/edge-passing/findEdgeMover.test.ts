import type { IAutoMovieFrameReference, IAutoMovieStagingBody, IAutoMovieStagingRelation } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { rootSections } from "../root-carrying/rootSections";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createReachRig } from "../test/trial/createReachRig";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { findEdgeMover } from "./findEdgeMover";

const block = (id: string): IAutoMovieStagingBody =>
  placeBody(id, createBlockRig({ id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] }));

/** An arm and a hand on stands of their own, a table and a thing without joints. */
const BODIES: readonly IAutoMovieStagingBody[] = [
  placeGround(),
  placeBody("arm", createReachRig("arm", ["x", "y"], 1, 0), {}, true),
  placeBody("hand", createReachRig("hand", ["y"], 1, 0), { place: { ...TRIAL_ORIGIN, position: { x: 0, y: 0, z: 2 } } }, true),
  block("table"),
  block("thing"),
];

const FRAMES = {
  ground: onBody("ground", "floor"), arm: onBody("arm", "tip"), hand: onBody("hand", "tip"), table: onBody("table"), thing: onBody("thing"),
} satisfies Readonly<Record<string, IAutoMovieFrameReference>>;

type Side = keyof typeof FRAMES;

interface ICase {
  readonly title: string;
  /** The first frame of the contact from 1 s to 2 s. The thing is the second one. */
  readonly a: Side;
  /** What holds a body from one second to another. */
  readonly holds: readonly (readonly [holder: Side, held: Side, from: 0 | 1 | 2, to: 1 | 2 | 3])[];
  readonly edge: "begin" | "end";
  readonly goes: Side;
  /** The body that holds the one that goes, where neither is free. */
  readonly by?: Side;
}

const CASES: readonly ICase[] = [
  { title: "of two free things the second one", a: "table", holds: [], edge: "begin", goes: "thing" },
  { title: "a free thing before the arm that is the first frame", a: "arm", holds: [], edge: "begin", goes: "thing" },
  { title: "the arm that comes for a thing on the ground", a: "arm", holds: [["ground", "thing", 0, 1]], edge: "begin", goes: "arm" },
  { title: "the thing that the arm lets go in the air", a: "arm", holds: [["ground", "thing", 0, 1]], edge: "end", goes: "thing" },
  { title: "the arm that has laid a thing on the ground", a: "arm", holds: [["ground", "thing", 2, 3]], edge: "end", goes: "arm" },
  { title: "the thing that is free before the ground gets it", a: "arm", holds: [["ground", "thing", 2, 3]], edge: "begin", goes: "thing" },
  { title: "the arm that takes a thing out of a hand", a: "arm", holds: [["hand", "thing", 0, 2]], edge: "begin", goes: "arm" },
  { title: "a free table that comes to a thing on the ground", a: "table", holds: [["ground", "thing", 0, 3]], edge: "begin", goes: "table" },
  { title: "the thing in a hand that lays it on a free table", a: "table", holds: [["hand", "thing", 0, 1]], edge: "begin", goes: "thing", by: "hand" },
  { title: "the thing of two that both stand on the ground", a: "table", holds: [["ground", "thing", 0, 3], ["ground", "table", 0, 3]], edge: "begin", goes: "thing", by: "ground" },
];

describe("The frame that goes away from the other one just outside a contact", (): void => {
  test.each(CASES)("it is $title, at the $edge", ({ a, holds, edge, goes, by }): void => {
    const during = (from: number, to: number) => spanOf(atMoment(`s${from}`), atMoment(`s${to}`));
    const meets: IAutoMovieStagingRelation = { type: "relation", id: "meets", meet: "frames", during: during(1, 2), a: FRAMES[a], b: FRAMES.thing };
    const others: readonly IAutoMovieStagingRelation[] = holds.map(([holder, held, from, to]) => ({
      type: "relation", id: `${holder} has ${held}`, meet: "frames", during: during(from, to), a: FRAMES[holder], b: FRAMES[held],
    }));
    for (const bodies of [BODIES, [...BODIES].reverse()])
      for (const relations of [[meets, ...others], [...others, meets]])
        withTimed({
          ...TRIAL_SETTING, id: "edges", end: atMoment("s3"), bodies,
          statements: [...[0, 1, 2, 3].map((second) => momentAt(`s${second}`, second)), ...relations],
        }, (timed): void => {
          const { staging } = timed;
          const named = (id: string): number => staging.statements.findIndex(({ statement }) => statement.type === "relation" && statement.id === id);
          const mover = findEdgeMover(timed, named("meets"), {
            edge, contact: edge === "begin" ? 1 : 2, sections: () => rootSections(timed, true),
          });
          assert.ok(mover !== null);
          assert.equal(staging.bodies[mover.body]!.id, goes);
          assert.equal(mover.moving, goes === "thing" ? 1 : 0);
          assert.equal(mover.held?.holder ?? null, by === undefined ? null : named(`${by} has thing`));
        });
  });
});
