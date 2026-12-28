import type {
  IAutoMovieResolvedContact,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import { playStated } from "../test/playStated";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import type { IBearing } from "./IBearing";
import { createContext } from "./createContext";
import { prepareBearingMeasure } from "./prepareBearingMeasure";
import { prepareLoads } from "./prepareLoads";
import { standingLoads } from "./standingLoads";

function createManyContacts(count: number): {
  readonly context: ReturnType<typeof createContext>;
  readonly relationNumbers: readonly number[];
  readonly secondRelation: number;
} {
  const ground = createBlockRig({
    id: "ground",
    mass: 10,
    half: { x: 5, y: 0.5, z: 5 },
    sites: [{ id: "top", frame: { ...TRIAL_ORIGIN, position: { x: 0, y: 0.5, z: 0 } } }],
  });
  const block = createBlockRig({
    id: "box",
    mass: 2,
    half: { x: 0.2, y: 0.2, z: 0.2 },
    sites: [
      {
        id: "base",
        frame: { position: { x: 0, y: -0.2, z: 0 }, rotation: { x: 1, y: 0, z: 0, w: 0 } },
      },
    ],
  });
  const statements: IAutoMovieStagingStatement[] = Array.from(
    { length: count },
    (_, i): IAutoMovieStagingStatement => ({
      type: "relation",
      id: `contact-${i}`,
      meet: "surfaces",
      during: spanOf(atMoment("start")),
      a: onBody("ground", "top"),
      b: onBody("boxA", "base"),
    }),
  );
  statements.push({
    type: "relation",
    id: "contact-other",
    meet: "surfaces",
    during: spanOf(atMoment("start")),
    a: onBody("ground", "top"),
    b: onBody("boxB", "base"),
  });
  const played = playStated({
    end: 1,
    bodies: [
      { id: "ground", fixed: true, rig: ground, place: [0, -0.5, 0] },
      { id: "boxA", rig: block, by: { body: "ground", relation: "contact-0" }, place: [0, 0.2, 0] },
      { id: "boxB", rig: block, by: { body: "ground", relation: "contact-other" }, place: [2, 0.2, 0] },
    ],
    statements,
  });
  const context = createContext(played, null);
  const relationNumbers = Array.from({ length: count }, (_, i) => played.numberOf(`contact-${i}`));
  return {
    context,
    relationNumbers,
    secondRelation: played.numberOf("contact-other"),
  };
}

describe("prepareLoads O(1) relation indexing and single-body cache", (): void => {
  test.each([16, 32])("indexes %i relations once per cached bearing and avoids quadratic scans", (count): void => {
    const { context, relationNumbers, secondRelation } = createManyContacts(count);
    const baseMeasure = prepareBearingMeasure(context);
    let bearingCalls: number = 0;
    let contactReads: number = 0;
    const syntheticLoads: readonly AutoMovieKinematicsMassSupport.ILoad[] = relationNumbers.map(
      (_, i) => ({
        force: { x: 0, y: 10 + i, z: 0 },
        moment: { x: 0, y: 0, z: 0 },
        point: { x: i * 0.01, y: 0, z: 0 },
      }),
    );
    const rawContacts: readonly IAutoMovieResolvedContact[] = relationNumbers.map((relation) => ({
      relation,
      corners: [{ x: 0, y: 0, z: 0 }],
      habit: null,
      normal: { x: 0, y: 1, z: 0 },
      friction: 0.5,
      most: null,
      pull: 0,
      share: null,
      force: null,
    }));
    const watchedContacts: readonly IAutoMovieResolvedContact[] = new Proxy(rawContacts, {
      get(target, key) {
        if (typeof key === "string" && /^[0-9]+$/.test(key)) ++contactReads;
        return Reflect.get(target, key, target);
      },
    });
    const measure: ReturnType<typeof prepareBearingMeasure> = {
      ...baseMeasure,
      bearing: (bodies, second, side, distance): IBearing | ReturnType<typeof baseMeasure.bearing> => {
        ++bearingCalls;
        const list: readonly number[] = [...bodies];
        if (list.length === 1 && list[0] === 1) {
          return {
            bodies: Int32Array.of(1),
            contacts: watchedContacts,
            loads: syntheticLoads,
          };
        }
        return baseMeasure.bearing(bodies, second, side, distance);
      },
    };
    const read = prepareLoads(context, 0.5, "right", measure);
    for (let i: number = count - 1; i >= 0; --i) {
      const load = read(relationNumbers[i]!);
      assert.ok(load !== null && !("type" in load));
      assert.equal(load.force.y, 10 + i);
      assert.equal(load.point.x, i * 0.01);
    }
    assert.equal(bearingCalls, 1);
    // Building the relation map scans contacts once (N reads), never O(N^2).
    assert.equal(contactReads, count);

    // Positive control: a second independent body computes its own bearing once.
    const other = read(secondRelation);
    assert.ok(other !== null && !("type" in other));
    assert.equal(bearingCalls, 2);
  });

  test("O3: standingLoads evaluates each resting phase lazily on first query", (): void => {
    const ground = createBlockRig({
      id: "ground",
      mass: 10,
      half: { x: 5, y: 0.5, z: 5 },
      sites: [{ id: "top", frame: { ...TRIAL_ORIGIN, position: { x: 0, y: 0.5, z: 0 } } }],
    });
    const block = createBlockRig({
      id: "box",
      mass: 2,
      half: { x: 0.2, y: 0.2, z: 0.2 },
      sites: [{ id: "base", frame: { position: { x: 0, y: -0.2, z: 0 }, rotation: { x: 1, y: 0, z: 0, w: 0 } } }],
    });
    const played = playStated({
      end: 3,
      instants: { p1: 1, p2: 2 },
      bodies: [
        { id: "ground", fixed: true, rig: ground, place: [0, -0.5, 0] },
        { id: "box", rig: block, by: { body: "ground", relation: "base-contact" }, place: [0, 0.2, 0] },
      ],
      statements: [
        {
          type: "relation",
          id: "base-contact",
          meet: "surfaces",
          during: spanOf(atMoment("start")),
          a: onBody("ground", "top"),
          b: onBody("box", "base"),
        },
        {
          type: "relation",
          id: "mid-contact",
          meet: "surfaces",
          during: spanOf(atMoment("p1"), atMoment("p2")),
          a: onBody("ground", "top"),
          b: onBody("box", "base"),
        },
      ],
    });
    const context = createContext(played, null);
    assert.equal(context.schedule.phases.length, 3);
    let readCalls: number = 0;
    const reader = standingLoads(context, (second) => {
      ++readCalls;
      return [{
        type: "loaded",
        force: { x: 0, y: 10 + second, z: 0 },
        point: { x: second, y: 0, z: 0 },
        moment: { x: 0, y: 0, z: 0 },
      }];
    });
    assert.ok(reader !== null);
    // Constructing the standing reader evaluates zero phases upfront (old eager code evaluated all 3).
    assert.equal(readCalls, 0);
    const first = reader.read(0.5, "right");
    assert.equal(readCalls, 1);
    const repeat = reader.read(0.75, "left");
    assert.equal(readCalls, 1);
    assert.deepEqual(repeat, first);
    assert.notEqual(repeat[0], first[0]);
    // Positive control: querying a second phase evaluates that phase once.
    const secondPhase = reader.read(1.5, "right");
    assert.equal(readCalls, 2);
    assert.ok(secondPhase[0] !== null && secondPhase[0]!.type === "loaded");
    assert.equal(secondPhase[0]!.force.y, 11);
  });
});
