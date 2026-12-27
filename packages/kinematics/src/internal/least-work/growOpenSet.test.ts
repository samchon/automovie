import type { IAutoMovieResolvedFrame, IAutoMovieResolvedStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { AutoMovieKinematicsHolderReading } from "../../services/AutoMovieKinematicsHolderReading";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { numberUnknowns } from "../staging-reading/numberUnknowns";
import { correctionTime } from "./correctionTime";
import { growOpenSet } from "./growOpenSet";
import { prepareGraph } from "./prepareGraph";
import { placedUnknowns } from "./placedUnknowns";

const frame = (link: number): IAutoMovieResolvedFrame =>
  ({ type: "fixed", body: 0, link, site: -1, transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } });

/** An addition on one frame of a body with two coordinates. It may move both. */
const addition = (link: number): IAutoMovieResolvedStatement => ({
  statement: { type: "addition", on: [{ type: "frame" }] }, frames: [frame(link), frame(0)], from: 0, to: 1, cuts: new Int32Array(),
}) as unknown as IAutoMovieResolvedStatement;

/** What is open once the first coordinate is, by the statements for whose frame a place is asked. */
const grow = (statements: readonly IAutoMovieResolvedStatement[], asked: readonly number[]): readonly [unknowns: readonly number[], statements: readonly number[]] => {
  const props = {
    staging: { bodies: [{ rig: { couplings: [] } }], statements },
    schedule: { seconds: Float64Array.of(0, 2) },
    reads: { ties: [], statements: statements.map(() => ({ moves: Int32Array.of(1, 2), may: [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }] })) },
    wanted: asked.map((statement) => ({ statement, target: 0, place: null, attitude: null })),
  } as unknown as AutoMovieKinematicsBaseChecking.IProps;
  const open = growOpenSet(props, growOpenSet.prepare(props), new Map())(
    new Set(), { start: 0, end: 2 }, { unknowns: new Set([1]), statements: new Set() },
  );
  return [[...open.unknowns].sort(), [...open.statements].sort()];
};

describe("What joins an open set", (): void => {
  test("an addition joins once a place is asked for its frame, and not before", (): void => {
    assert.deepEqual(grow([addition(1)], []), [[1], []]);
    assert.deepEqual(grow([addition(1)], [0]), [[1, 2], [0]]);
  });

  test("the place that is asked for the first addition on a frame counts for every later one on it", (): void => {
    assert.deepEqual(grow([addition(1), addition(1), addition(2)], [0]), [[1, 2], [0, 1]]);
  });

  test("a violation on a carried root traverses through its holding relation to the bearer without opening the carried root", (): void => {
    const relation = { statement: { type: "relation" }, frames: [], from: 0, to: 1, cuts: new Int32Array() } as unknown as IAutoMovieResolvedStatement;
    const goal = { statement: { type: "goal" }, frames: [], from: 0, to: 1, cuts: new Int32Array() } as unknown as IAutoMovieResolvedStatement;
    const props = {
      staging: { bodies: [{ rig: { couplings: [] } }, { rig: { couplings: [] } }], statements: [relation, goal] },
      schedule: { seconds: Float64Array.of(0, 2) },
      reads: {
        ties: [],
        statements: [
          { moves: Int32Array.of(1, 2), may: [{ body: 0, root: false, coordinates: Int32Array.of(0) }, { body: 1, root: true, coordinates: new Int32Array() }] },
          { moves: Int32Array.of(2), may: [{ body: 1, root: true, coordinates: new Int32Array() }] },
        ],
      },
      wanted: [],
    } as unknown as AutoMovieKinematicsBaseChecking.IProps;
    const placed: ReadonlySet<number> = new Set([2]);
    const heldBy = new Map<number, readonly { readonly relation: number; readonly interval: { readonly start: number; readonly end: number } }[]>([
      [2, [{ relation: 0, interval: { start: 0, end: 2 } }]],
    ]);
    const open = growOpenSet(props, growOpenSet.prepare(props), heldBy)(
      placed, { start: 0.5, end: 0.5 }, { unknowns: new Set(), statements: new Set([1]) },
    );
    assert.deepEqual([...open.unknowns].sort(), [1]);
    assert.deepEqual([...open.statements].sort(), [0, 1]);
  });

  test("only the current holder joins a correction through a placed root, with both at the handover", () => {
    const rig = createBlockRig({ id: "box", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
    const load = onBody("load");
    const place = { x: 0, y: 0.5, z: 0 };
    withTimed({
      ...TRIAL_SETTING, id: "handover", end: atMoment("end"),
      bodies: ["first", "second", "load"].map((id) => placeBody(id, rig)),
      statements: [
        momentAt("start", 0), momentAt("before", 0.5), momentAt("swap", 1),
        momentAt("after", 1.5), momentAt("end", 2),
        { type: "relation", id: "left", meet: "frames", a: onBody("first"), b: load,
          during: spanOf(atMoment("start"), atMoment("swap")) },
        { type: "relation", id: "right", meet: "frames", a: onBody("second"), b: load,
          during: spanOf(atMoment("swap"), atMoment("end")) },
        goalOnPlace("early", atMoment("before"), load, place),
        goalOnPlace("handover", atMoment("swap"), load, place),
        goalOnPlace("late", atMoment("after"), load, place),
      ],
    }, (timed) => {
      const number = (id: string) => timed.staging.statements.findIndex((one) => one.statement.id === id);
      const [first, second, held] = timed.reads.roots;
      const placement = new Set([held!]);
      const expand = growOpenSet({ staging: timed.staging, wanted: [] }, growOpenSet.prepare(timed),
        new Map([[held!, [
          { relation: number("left"), interval: { start: 0, end: 1 } },
          { relation: number("right"), interval: { start: 1, end: 2 } },
        ]]]));
      const move = (...ids: string[]) => expand(placement, { start: 0, end: 2 }, {
        unknowns: new Set(), statements: new Set(ids.map(number)),
      });
      assert.deepEqual(move("early").unknowns, new Set([first!]));
      assert.deepEqual(move("late").unknowns, new Set([second!]));
      for (const ids of [["handover"], ["early", "late"], ["late", "early"]])
        assert.deepEqual(move(...ids).unknowns, new Set([first!, second!]));
      for (const time of [{ start: 0, end: 1 }, { start: 1, end: 2 }])
        for (const ids of [["handover"], ["left", "handover"], ["handover", "right"]]) {
          const edge = expand(placement, time, {
            unknowns: new Set(), statements: new Set(ids.map(number)),
          });
          assert.deepEqual(edge.unknowns, new Set([first!, second!]));
          assert.deepEqual(edge.statements, new Set(["left", "right", "handover"].map(number)));
        }
      const holders = [number("left"), number("right")];
      const point = { start: 1, end: 1 };
      assert.deepEqual(expand(placement, { start: 1, end: 2 }, {
        unknowns: new Set(), statements: new Set(holders),
      }, new Map(holders.map((row) => [row, point]))).unknowns, new Set([first!, second!]));
    });
  });

  test("placedUnknowns marks a carried root placed only when its holding relation fixes all six directions", (): void => {
    const check = (openTurns: boolean): boolean => {
      let isPlaced: boolean = false;
      withTimed(
        {
          ...TRIAL_SETTING,
          id: openTurns ? "open-hold" : "whole-hold",
          end: atMoment("end"),
          bodies: [
            placeBody("holder", createBlockRig({ id: "holder", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: null, sites: [] }), {}, true),
            placeBody("held", createBlockRig({ id: "held", half: { x: 0.05, y: 0.05, z: 0.05 }, mass: 0.5, sites: [] })),
          ],
          statements: [
            momentAt("begin", 0),
            momentAt("end", 2),
            {
              type: "relation",
              id: "grip",
              during: spanOf(atMoment("begin"), atMoment("end")),
              a: onBody("holder"),
              b: onBody("held"),
              meet: "frames",
              ...(openTurns ? { hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } } } : {}),
            },
          ],
        },
        (timed) => {
          const roots: Int32Array = numberUnknowns(timed.staging);
          const found = placedUnknowns(
            {
              staging: timed.staging,
              schedule: timed.schedule,
              reads: timed.reads,
              masses: [],
              pieces: [],
              wanted: [],
              outside: [],
              touches: [],
              rolled: [],
              rates: [],
            } as unknown as AutoMovieKinematicsBaseChecking.IProps,
            roots,
            AutoMovieKinematicsHolderReading.read(timed),
          );
          assert.ok(found.success);
          isPlaced = found.value.some((one) => one.unknown === roots[1]! && one.holder !== undefined);
        },
      );
      return isPlaced;
    };
    assert.equal(check(false), true);
    assert.equal(check(true), false);
  });

  test("correctionTime preserves growth room for unconstrained unknowns when a co-open unknown is placed up to violated.start", (): void => {
    withTimed(
      {
        ...TRIAL_SETTING,
        id: "growth-room",
        end: atMoment("end"),
        bodies: [
          placeBody(
            "arm",
            {
              type: "rig",
              id: "arm",
              links: [
                { id: "base", mass: null, solids: [] },
                { id: "link", mass: null, solids: [] },
              ],
              joints: [
                {
                  id: "hinge",
                  parent: "base",
                  child: "link",
                  frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
                  motion: {
                    type: "axes",
                    axes: [{ id: "bend", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -90, most: 90 }, rest: 0, speed: 360 }],
                  },
                },
              ],
            },
            {},
            true,
          ),
          placeBody("ball", createBlockRig({ id: "ball", half: { x: 0.03, y: 0.03, z: 0.03 }, mass: 0.2, sites: [] })),
        ],
        statements: [momentAt("begin", 0), momentAt("end", 1.3)],
      },
      (timed) => {
        const props = {
          staging: timed.staging,
          schedule: timed.schedule,
          reads: timed.reads,
        } as unknown as AutoMovieKinematicsBaseChecking.IProps;
        const roots: Int32Array = numberUnknowns(timed.staging);
        const violated = { start: 0.6, end: 1.3 };
        const ballRoot: number = roots[1]!;
        const armCoord: number = roots[0]! + 1;
        const placed = new Map([[ballRoot, [{ unknown: ballRoot, interval: { start: 0, end: 0.6 } }]]]);
        const plan = prepareGraph(props);

        const shared = correctionTime(props, plan, placed, violated, [], {
          unknowns: new Set([armCoord, ballRoot]),
          statements: new Set(),
        }, () => []);
        assert.ok(shared.start < 0.6, `expected growth room before 0.6, got ${shared.start}`);

        const onlyPlaced = correctionTime(props, plan, placed, violated, [], {
          unknowns: new Set([ballRoot]),
          statements: new Set(),
        }, () => []);
        assert.equal(onlyPlaced.start, 0.6);
      },
    );
  });
});

test("one closed interval is decided once per growth even when every open coordinate asks", (): void => {
  withTimed({
    ...TRIAL_SETTING, id: "edges", end: atMoment("end"), bodies: [],
    statements: [momentAt("begin", 0), momentAt("end", 2)],
  }, ({ staging }) => {
    for (const count of [1, 8, 32]) {
      let decisions = 0;
      const ids = Array.from({ length: count }, (_, i) => i);
      const expand = growOpenSet({ staging, wanted: [] }, {
        ties: [], tiesByUnknown: new Map(),
        statements: [{
          number: 3, frames: null, may: Int32Array.of(count),
          get interval() {
            ++decisions;
            return { start: 1, end: 2 };
          },
        }],
        statementSlot: new Map([[3, 0]]),
        statementsByUnknown: new Map(ids.map((i) => [i, [0]])),
      }, new Map());
      const begin = { unknowns: new Set(ids), statements: new Set<number>() };
      assert.deepEqual([...expand(new Set(), { start: 0, end: 1 }, begin).statements], []);
      assert.equal(decisions, 1);
      assert.deepEqual([...expand(new Set(), { start: 1, end: 1 }, begin).unknowns], [...ids, count]);
      assert.equal(decisions, 2);
      assert.deepEqual([...expand(new Set(), { start: 1, end: 2 }, begin).statements], [3]);
      assert.equal(decisions, 3);
    }
  });
});
