import type {
  IAutoMovieRig,
  IAutoMovieStagingBody,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { standCurve } from "../curve-writing/standCurve";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { drawnReach } from "./drawnReach";
import { groupLoose } from "./groupLoose";

const LIFE = { start: 0, end: 2 };
const BLOCK: IAutoMovieRig = createBlockRig({ id: "block", half: { x: 0.05, y: 0.05, z: 0.05 }, mass: 1, sites: [] });
/** A block from which a metre of cord hangs. A body is asked to simulate it unless a test says otherwise. */
const HANGER: IAutoMovieRig = {
  ...BLOCK,
  loose: [{
    type: "cord", id: "line", material: "surface", closed: false, radius: 0.01, density: 0.2, stretch: null, bend: 0, twist: 0,
    rest: Float64Array.of(0, 0, 0, 0, -0.5, 0, 0, -1, 0), fixed: [{ link: "blockBody", points: Uint32Array.of(0) }],
  }],
};
/** A leaf on a hinge that gives way where it is simulated. */
const DOOR: IAutoMovieRig = {
  ...BLOCK,
  links: ["frame", "leaf"].map((id) => ({ ...BLOCK.links[0]!, id, solids: [] })),
  joints: [{
    id: "hinge", parent: "frame", child: "leaf", frame: TRIAL_ORIGIN,
    motion: { type: "axes", axes: [{ id: "swing", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: null, rest: 0, stiffness: 0, damping: 0, friction: 0 }] },
  }],
  loose: [{ type: "joints", id: "swings", joints: ["hinge"] }],
};
const follows = (id: string, x: number, fixed: boolean = true): IAutoMovieStagingBody => placeBody(id, HANGER, { place: { position: { x, y: 0, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }, fixed);
const hangs = (id: string, x: number): IAutoMovieStagingBody => ({ ...follows(id, x), simulates: ["line"] });

function group(bodies: readonly IAutoMovieStagingBody[], statements: readonly IAutoMovieStagingStatement[] = []) {
  const timed = timeStaging({ ...TRIAL_SETTING, id: "hangs", end: atMoment("end"), bodies, statements: [momentAt("begin", 0), momentAt("end", 2), ...statements] });
  const pieces = timed.staging.bodies.map(({ start }, body) => {
    const { x, y, z } = start!.place.position;
    return { body, interval: LIFE, holder: -1, place: standCurve("place", [x, y, z], LIFE), attitude: standCurve("attitude", [0, 0, 0, 1], LIFE), coordinates: [], still: new Float64Array(0) };
  });
  const answer = groupLoose(timed, { pieces });
  return { timed, answer, bodies: answer.value.map(({ members }) => members.map(({ part }) => part.body)) };
}

describe("Loose things that are run together", (): void => {
  test.each([0, 1] as const)("a free leader with share %d does not wait for a following hinge", (lead) => {
    const OPEN = { type: "open" } as const;
    const marker = placeBody("marker", { ...BLOCK, links: BLOCK.links.map((link) => ({ ...link, solids: [] })) });
    const door = placeBody("door", DOOR, {}, true);
    const frames = [onBody("marker"), onBody("door", "leaf")];
    const touch = momentAt("touch", 1);
    const follows = {
      type: "relation", id: "follows", meet: "frames", during: spanOf(atMoment("touch")),
      a: frames[1 - lead]!, b: frames[lead]!, lead,
      hold: { x: OPEN, y: OPEN, z: OPEN, turnX: OPEN, turnZ: OPEN },
    } as const;
    const { answer } = group([marker, door], [touch, follows]);
    assert.ok(answer.success);
    assert.deepEqual(answer.value, []);
    const loaded = group([marker, door], [touch, { ...follows, load: { type: "share", share: 1 } }]);
    assert.deepEqual(loaded.bodies, [[0]]);
    const swinging = group([marker, { ...door, simulates: ["swings"] }], [touch, follows]);
    assert.deepEqual(swinging.bodies.map((one) => [...one].sort()), [[0, 1]]);
  });

  test("they are what can meet, and each waits for what it hangs on", (): void => {
    assert.deepEqual(group([hangs("one", 0), hangs("other", 0.3)]).bodies, [[0, 1]]);
    const { timed, answer, bodies } = group([hangs("one", 0), hangs("other", 10)]);
    assert.ok(answer.success);
    assert.deepEqual(bodies, [[0], [1]]);
    for (const [body, { leaders, readers, from, to }] of answer.value.entries())
      assert.deepEqual([Array.from(leaders), readers.length, timed.schedule.seconds[from], timed.schedule.seconds[to]], [[body], 0, 0, 2]);
  });

  test("a part that only follows runs alone, whatever hangs beside it and whatever moves its body", (): void => {
    const { answer, bodies } = group([follows("one", 0), follows("other", 0.3)]);
    assert.deepEqual(bodies, [[0], [1]]);
    for (const [body, { leaders }] of answer.value.entries())
      assert.ok(leaders.includes(body), "its body leads it");
    const pushes: IAutoMovieStagingStatement = {
      type: "influence", id: "pushes", when: spanOf(atMoment("begin")),
      law: { type: "force", at: onBody("one"), in: TRIAL_WORLD, force: { x: 0, y: 1, z: 0 } },
    };
    const { answer: thrown } = group([follows("one", 0, false)], [pushes]);
    assert.deepEqual(thrown.value.map(({ members }) => members.map(({ part }) => part.loose)), [[null], [0]]);
  });

  test("loose joints are run only where their body simulates them", (): void => {
    const stands: IAutoMovieStagingBody = placeBody("door", DOOR, {}, true);
    assert.deepEqual([group([stands]).bodies, group([{ ...stands, simulates: ["swings"] }]).bodies], [[], [[0]]]);
  });

  test("loose joints that nobody simulates are told where something pushes or pulls behind them", (): void => {
    const stands: IAutoMovieStagingBody = placeBody("door", DOOR, {}, true);
    const when = spanOf(atMoment("begin"));
    const pushes = (link: string): IAutoMovieStagingStatement => ({
      type: "influence", id: "pushes", when, law: { type: "force", at: onBody("door", link), in: TRIAL_WORLD, force: { x: 1, y: 0, z: 0 } },
    });
    const pulls: IAutoMovieStagingStatement = {
      type: "influence", id: "pulls", when, law: { type: "tie", a: onBody("post"), b: onBody("door", "leaf"), length: 1, stretch: 100 },
    };
    const releases: IAutoMovieStagingStatement = { type: "release", id: "releases", during: when, body: "door", joints: ["hinge"] };
    const told = (more: Partial<IAutoMovieStagingBody>, statements: readonly IAutoMovieStagingStatement[]): readonly unknown[] => {
      const { answer } = group([{ ...stands, ...more }, placeBody("post", BLOCK, {}, true)], statements);
      return [...(answer.success ? [] : answer.errors), ...(answer.warnings ?? [])].map(({ segments, value }) => [segments, value]);
    };
    for (const load of [pushes("leaf"), pulls])
      assert.deepEqual(told({}, [load]), [[["bodies", 0, "simulates"], "swings"]]);
    assert.deepEqual(told({}, []), []);
    assert.deepEqual(told({}, [pushes("frame")]), [], "a push before the joints");
    assert.deepEqual(told({ simulates: ["swings"] }, [pushes("leaf")]), [], "joints that are simulated");
    assert.deepEqual(told({}, [pushes("leaf"), releases]), [], "joints that a change releases");
  });

  test("matter that nothing holds is told where its body comes free of what carried it, unless it is simulated", (): void => {
    const cloth: IAutoMovieRig = { ...HANGER, loose: HANGER.loose!.map((part) => (part.type === "joints" ? part : { ...part, fixed: [] })) };
    const carries = (to: string | null): IAutoMovieStagingStatement => ({
      type: "relation", id: "carries", meet: "frames", a: onBody("hand"), b: onBody("cloth"),
      during: to === null ? spanOf(atMoment("begin")) : spanOf(atMoment("begin"), atMoment(to)),
    });
    const told = (more: Partial<IAutoMovieStagingBody>, statements: readonly IAutoMovieStagingStatement[]): readonly unknown[] => {
      const { answer } = group([placeBody("hand", BLOCK, {}, true), { ...placeBody("cloth", cloth), ...more }], [momentAt("lets go", 1), ...statements]);
      return [...(answer.success ? [] : answer.errors), ...(answer.warnings ?? [])].map(({ segments }) => segments);
    };
    assert.deepEqual(told({}, [carries("lets go")]), [["bodies", 1, "simulates"]]);
    for (const [more, statements] of [[{ simulates: ["line"] }, [carries("lets go")]], [{}, [carries(null)]], [{}, []]] as const)
      assert.deepEqual(told(more, statements), []);
  });

  test("a passage that is stated for all of the time parts what lies close", (): void => {
    const passes: IAutoMovieStagingStatement = {
      type: "meeting", id: "through", during: spanOf(atMoment("begin")), a: { bodies: ["one"] }, b: { bodies: ["other"] }, law: { type: "pass" },
    };
    assert.deepEqual(group([hangs("one", 0), hangs("other", 0.3)], [passes]).bodies, [[0], [1]]);
  });

  test("a free body alone is a formula, and a run where a force reaches it", (): void => {
    const falls: IAutoMovieStagingBody = placeBody("stone", BLOCK);
    assert.deepEqual(group([falls]).bodies, []);
    const wind: IAutoMovieStagingStatement = {
      type: "influence", id: "blows", when: spanOf(atMoment("begin")), law: { type: "field", on: { bodies: ["stone"] }, in: TRIAL_WORLD, even: { x: 1, y: 0, z: 0 } },
    };
    const { answer, bodies } = group([falls], [wind]);
    assert.deepEqual([bodies, answer.value.map(({ leaders }) => leaders.length)], [[[0]], [0]]);
  });

  test("a marker without solids can hold a free block but cannot collide with it", () => {
    const free = placeBody("stone", BLOCK);
    const marker = placeBody("marker", { ...BLOCK, links: BLOCK.links.map((link) => ({ ...link, solids: [] })) }, {}, true);
    const solid = placeBody("marker", BLOCK, {}, true);
    const tie: IAutoMovieStagingStatement = {
      type: "influence", id: "ties", when: spanOf(atMoment("begin")),
      law: { type: "tie", a: onBody("stone"), b: onBody("marker"), length: 1, stretch: null },
    };
    for (const [other, statements, expected] of [
      [marker, [], []],
      [solid, [], [[1]]],
      [marker, [tie], [[1]]],
    ] as const) {
      const { answer } = group([free, other], statements);
      assert.ok(answer.success);
      assert.deepEqual(answer.value.map(({ leaders }) => Array.from(leaders)), expected);
    }
  });

  test("what a tie or a place between bodies joins is run together, however far apart it lies", (): void => {
    const stones: readonly IAutoMovieStagingBody[] = ["one", "other", "third"].map((id, index) =>
      placeBody(id, BLOCK, { place: { position: { x: 10 * index, y: 0, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }));
    const during = spanOf(atMoment("begin"));
    const tie: IAutoMovieStagingStatement = {
      type: "influence", id: "ties", when: during, law: { type: "tie", a: onBody("one"), b: onBody("other"), length: 12, stretch: null },
    };
    assert.deepEqual(group(stones.slice(0, 2), [tie]).bodies, [[0, 1]]);
    const holds: IAutoMovieStagingStatement = {
      type: "relation", id: "holds", during, meet: "frames",
      a: { type: "between", members: [{ frame: onBody("one"), weight: 1 }, { frame: onBody("other"), weight: 1 }] }, b: onBody("third"),
    };
    assert.deepEqual(group(stones, [holds]).bodies, [[0, 1, 2]]);
    const pushes: IAutoMovieStagingStatement = {
      type: "influence", id: "pushes", when: during,
      law: { type: "force", at: { type: "between", members: [{ frame: onBody("one"), weight: 1 }, { frame: onBody("other"), weight: 1 }] }, in: TRIAL_WORLD, force: { x: 0, y: 1, z: 0 } },
    };
    // Free bodies can meet anywhere. Exclude all contact to isolate the joint effect of the push.
    assert.deepEqual(group(stones, [pushes]).bodies, [[0, 1, 2]]);
    const apart: readonly IAutoMovieStagingStatement[] = [
      { type: "meeting", id: "pair", during, a: { bodies: ["one"] }, b: { bodies: ["other"] }, law: { type: "pass" } },
      { type: "meeting", id: "rest", during, a: { bodies: ["one", "other"] }, b: { bodies: ["third"] }, law: { type: "pass" } },
    ];
    assert.deepEqual(group(stones, apart).bodies, []);
    assert.deepEqual(group(stones, [...apart, pushes]).bodies, [[0, 1]]);
  });

  test("a part that is cut waits for what carries the edge, however far away that lies", (): void => {
    const blade: IAutoMovieRig = createBlockRig({
      id: "blade", half: { x: 0.01, y: 0.1, z: 0.1 }, mass: 1,
      sites: [-0.1, 0.1].map((z) => ({ id: z < 0 ? "heel" : "tip", frame: { position: { x: 0, y: 0, z }, rotation: TRIAL_ORIGIN.rotation } })),
    });
    const knife: IAutoMovieStagingBody = placeBody("knife", blade, { place: { position: { x: 10, y: 0, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }, true);
    const cuts: IAutoMovieStagingStatement = {
      type: "cut", id: "cuts", during: spanOf(atMoment("begin")), body: "one", loose: "line",
      along: { type: "edge", from: onBody("knife", "heel"), to: onBody("knife", "tip") },
    };
    const leadersOf = (statements: readonly IAutoMovieStagingStatement[]): readonly (readonly number[])[] =>
      group([hangs("one", 0), knife], statements).answer.value.map(({ leaders }) => Array.from(leaders));
    assert.deepEqual([leadersOf([]), leadersOf([cuts])], [[[0]], [[0, 1]]]);
  });

  test("a part reaches as far as it is long, and farther where its weight stretches it", (): void => {
    const { passes, staging } = group([hangs("one", 0)]).timed;
    const { rig } = staging.bodies[0]!;
    const { distance } = TRIAL_SETTING.tolerance;
    // From one end to the other and back, beside its thickness.
    near(drawnReach(passes, rig, 0, 9.80665), 2.02, distance, "a cord that keeps its length");
    const [line] = HANGER.loose!;
    assert.ok(line?.type === "cord");
    const soft = { ...rig, rig: { ...rig.rig, loose: [{ ...line, stretch: 0.2 * 9.80665 * 10 }] } };
    near(drawnReach(passes, soft, 0, 9.80665), 2.22, distance, "one that gives way by a tenth");
    const carries = [{ part: "pendant", points: [{ index: 2, weight: 1 }], mass: 0.4, reach: 0.03 }];
    const loaded = { ...rig, rig: { ...rig.rig, loose: [{ ...soft.rig.loose[0]!, carries }] } };
    near(drawnReach(passes, loaded, 0, 9.80665), 2.66, distance, "one with a pendant of twice its weight, 0.03 m thick to each side");
  });

  test.each([1, 1.5])("a goal before release reads the run only for a place after release at %s", (at) => {
    const reach = goalOnPlace("reach", atMoment("early"), onBody("arm", "tip"), TRIAL_ORIGIN.position);
    assert.ok(reach.aim.type === "frame");
    const { timed, answer } = group([
      placeBody("arm", createReachRig("arm", ["y"], 1, 0), {}, true),
      placeBody("carrier", BLOCK, {}, true),
      placeBody("stone", BLOCK),
    ], [
      momentAt("early", 0.5), momentAt("drop", 1), momentAt("there", at),
      {
        type: "relation", id: "holds", meet: "frames", a: onBody("carrier"), b: onBody("stone"),
        during: spanOf(atMoment("begin"), atMoment("drop")),
      },
      { ...reach, aim: { ...reach.aim, in: { type: "held", frame: onBody("stone"), at: atMoment("there") } } },
    ]);
    assert.ok(answer.success);
    assert.equal(answer.value.length, 1);
    const request = answer.value[0]!;
    assert.equal(timed.schedule.seconds[request.from], 1);
    assert.deepEqual(Array.from(request.readers), []);
    assert.deepEqual((request.held ?? []).map(({ statement, moment }) =>
      [timed.staging.statements[statement]!.statement.id, timed.schedule.seconds[moment]]),
    at === 1 ? [] : [["reach", 1.5]]);
    if (at === 1) return;
    const steps = timed.passes.orderStretches({
      staging: timed.staging, reads: timed.reads, schedule: timed.schedule, requests: answer.value, open: [],
    });
    assert.ok(steps.success);
    const run = steps.value.findIndex(({ runs }) => runs.some(({ request }) => request === 0));
    const arm = steps.value.findIndex(({ stretches }) => stretches.some(({ body }) => body === 0));
    assert.ok(run >= 0 && run < arm);
    assert.ok(steps.value[arm]!.after.includes(run));
  });

  test("a free body released after its own begin or carrying non-loose joints stays in its own leaders", (): void => {
    const floor: IAutoMovieStagingBody = placeBody("floor", BLOCK, { place: { position: { x: 0, y: -0.1, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }, true);
    const heldThenFree: IAutoMovieStagingBody = placeBody("stone", BLOCK, { place: { position: { x: 0, y: 0, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }, false);
    const holdUntilOne: IAutoMovieStagingStatement = {
      type: "relation",
      id: "holds",
      meet: "frames",
      a: onBody("floor"),
      b: onBody("stone"),
      during: spanOf(atMoment("begin"), atMoment("drop")),
    };
    const { answer: released } = group([floor, heldThenFree], [momentAt("drop", 1), holdUntilOne]);
    assert.equal(released.value.length, 1);
    assert.ok(
      released.value[0]!.leaders.includes(1),
      `body released at t=1 must remain a leader of its [1, 2] run, got [${Array.from(released.value[0]!.leaders)}]`,
    );

    const jointed: IAutoMovieRig = {
      ...DOOR,
      loose: [],
    };
    const walker: IAutoMovieStagingBody = placeBody("walker", jointed, {}, false);
    const wind: IAutoMovieStagingStatement = {
      type: "influence",
      id: "blows",
      when: spanOf(atMoment("begin")),
      law: { type: "field", on: { bodies: ["walker"] }, in: TRIAL_WORLD, even: { x: 1, y: 0, z: 0 } },
    };
    const { answer: articulated } = group([walker], [wind]);
    assert.equal(articulated.value.length, 1);
    assert.ok(
      articulated.value[0]!.leaders.includes(0),
      `free body with non-loose joints must remain a leader of its run, got [${Array.from(articulated.value[0]!.leaders)}]`,
    );
  });

  test("C74: drawnReach computes exact cord and sheet reaches with single rest-array read", (): void => {
    const cordPoints = 10;
    const cordRest = Float64Array.from(
      Array.from({ length: cordPoints }, (_, i) => [i, 0, 0]).flat(),
    );
    let restReads = 0;
    const cordRig = {
      rig: {
        loose: [{
          type: "cord" as const,
          id: "rope",
          rest: cordRest,
          closed: false,
          radius: 0.05,
          density: 1,
          stretch: null,
          bend: 0,
          fixed: [],
        }],
      },
      links: [],
    };
    const countedCord = {
      ...cordRig,
      rig: {
        loose: [{
          ...cordRig.rig.loose[0]!,
          get rest(): Float64Array {
            ++restReads;
            return cordRest;
          },
        }],
      },
    };
    const openReach = drawnReach({} as never, countedCord as never, 0, 9.81);
    // Open cord of 9 unit segments -> longest = 9, 2 * 9 + 2 * 0.05 = 18.1; rest read once.
    assert.ok(Math.abs(openReach - 18.1) < 1e-12, `open cord reach ${openReach}`);
    assert.equal(restReads, 1);

    // Closed 4-point unit square -> longest shortest path from 0 is 2 (to opposite corner), 2 * 2 + 0.1 = 4.1.
    const squareRest = Float64Array.of(0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0);
    const closedRig = {
      rig: {
        loose: [{
          type: "cord" as const,
          id: "loop",
          rest: squareRest,
          closed: true,
          radius: 0.05,
          density: 1,
          stretch: null,
          bend: 0,
          fixed: [],
        }],
      },
      links: [],
    };
    const closedReach = drawnReach({} as never, closedRig as never, 0, 9.81);
    assert.ok(Math.abs(closedReach - 4.1) < 1e-12, `closed cord reach ${closedReach}`);

    // Sheet of 2 triangles forming a 1x1 square with diagonal (0,2) of length sqrt(2) -> longest from 0 is sqrt(2).
    const sheetRig = {
      rig: {
        loose: [{
          type: "sheet" as const,
          id: "cloth",
          rest: squareRest,
          triangles: Uint32Array.of(0, 1, 2, 0, 2, 3),
          thickness: 0.02,
          density: 1,
          stretch: null,
          bend: 0,
          fixed: [],
        }],
      },
      links: [],
    };
    const sheetReach = drawnReach({} as never, sheetRig as never, 0, 9.81);
    assert.ok(Math.abs(sheetReach - (2 * Math.sqrt(2) + 0.02)) < 1e-12, `sheet reach ${sheetReach}`);
  });
});
