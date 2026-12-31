import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieFrameReference,
  IAutoMovieResolvedPieces,
  IAutoMovieRig,
  IAutoMovieStagedCurve,
  IAutoMovieStagingInfluenceLaw,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import type { AutoMoviePhysicsInfluencePreparing } from "@automovie/physics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { lineCurve } from "../curve-writing/lineCurve";
import { standCurve } from "../curve-writing/standCurve";
import { lifeOfFrames } from "../frame-moving/lifeOfFrames";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { measureStruts } from "../piece-joining/measureStruts";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { turnBy } from "../test/trial/turnBy";
import { joinLaws } from "./joinLaws";
import { measureInfluence } from "./measureInfluence";
import { readLaws } from "./readLaws";

const LIFE = { start: 0, end: 4 };
const TABLE: IAutoMovieRig = createBlockRig({
  id: "table", half: { x: 0.5, y: 0.1, z: 0.5 }, mass: 20, sites: [{ id: "top", frame: { position: { x: 0, y: 0.1, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }],
});
const BOX: IAutoMovieRig = createBlockRig({
  id: "box", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: [{ id: "side", frame: { position: { x: 0.1, y: 0, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }],
});

/** A table that stands, and a box that goes along X by a metre in each second. A box that holds something fills evenly. */
function stage(statements: readonly IAutoMovieStagingStatement[], box: IAutoMovieRig = BOX): { readonly timed: ITimed; readonly pieces: readonly IAutoMovieResolvedPieces[] } {
  const timed: ITimed = timeStaging({
    ...TRIAL_SETTING, id: "blown", end: atMoment("4"),
    bodies: [placeBody("table", TABLE, {}, true), placeBody("box", box)],
    statements: [...[0, 1, 2, 3, 4].map((second) => momentAt(`${second}`, second)), ...statements],
  });
  const pieces: readonly IAutoMovieResolvedPieces[] = timed.staging.bodies.map((_, body) => ({
    body, interval: LIFE, holder: -1,
    coordinates: body === 1 && box.channels ? [lineCurve("scalar", 0, 4, [0], [1])] : [],
    still: new Float64Array(body === 1 && box.channels ? 1 : 0),
    place: body === 0 ? standCurve("place", [0, 0, 0], LIFE) : lineCurve("place", 0, 4, [0, 1, 0], [4, 1, 0]),
    attitude: standCurve("attitude", [0, 0, 0, 1], LIFE),
  }));
  return { timed, pieces };
}
const act = (id: string, law: IAutoMovieStagingInfluenceLaw, from: string = "0", to: string = "4"): IAutoMovieStagingStatement => ({
  type: "influence", id, when: spanOf(atMoment(from), atMoment(to)), law,
});
/** The table bears the box from the first to the third second. */
const BEARS: IAutoMovieStagingStatement = {
  type: "relation", id: "bears", during: spanOf(atMoment("1"), atMoment("3")), a: onBody("table", "top"), b: onBody("box", "side"), meet: "frames",
};
function laws(statements: readonly IAutoMovieStagingStatement[], owns: (body: number) => boolean = () => true): {
  readonly laws: readonly AutoMoviePhysicsInfluencePreparing.ILaw[];
  readonly findings: readonly IPasses.IFinding[];
} {
  const findings: IPasses.IFinding[] = [];
  const read = readLaws({ ...stage(statements), bodies: [0, 1], owns, interval: LIFE, tell: (finding) => findings.push(finding) });
  return { laws: read, findings };
}
function readAt(curve: IAutoMovieStagedCurve, second: number): readonly number[] {
  const values: Float64Array = new Float64Array(curve.width);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, "left", values);
  return Array.from(values);
}

describe("Influences on bodies whose movement is known", (): void => {
  const { distance } = TRIAL_SETTING.tolerance;

  test("a frame stays on a link that physics moves and is followed on any other", (): void => {
    const push = act("push", { type: "force", at: onBody("box", "side"), in: onBody("table"), force: { x: 1, y: 0, z: 0 } }, "1", "3");
    const { laws: [law], findings } = laws([push], (body) => body === 1);
    assert.deepEqual(findings, []);
    assert.ok(law?.type === "force" && law.at.type === "link" && law.in.type === "moves");
    assert.deepEqual([law.at.body, law.at.at.position, law.during, law.size], [1, { x: 0.1, y: 0, z: 0 }, { start: 1, end: 3 }, null]);
    // What stands is one piece.
    assert.deepEqual([law.in.move.place.times.length, law.in.move.attitude.times.length], [2, 2]);
    assert.deepEqual(laws([push], (body) => body === 0).laws, []);
  });

  test("what a body carries is reached as long as it is carried", (): void => {
    const field = (carried: boolean) => act("pull", { type: "field", on: { bodies: ["table"], carried }, in: TRIAL_WORLD, even: { x: 0, y: -1, z: 0 } });
    const reached = (carried: boolean) =>
      laws([BEARS, field(carried)]).laws.map((law) => (law.type === "field" ? [law.on, law.during] : null));
    assert.deepEqual(reached(false), [[[0], LIFE]]);
    assert.deepEqual(reached(true), [[[0], { start: 0, end: 1 }], [[0, 1], { start: 1, end: 3 }], [[0], { start: 3, end: 4 }]]);
  });

  test("what cannot be followed is told where it is written", (): void => {
    const nowhere = act("nowhere", { type: "force", at: TRIAL_WORLD, in: TRIAL_WORLD, force: { x: 1, y: 0, z: 0 } });
    const { laws: read, findings } = laws([nowhere]);
    assert.deepEqual(read, []);
    assert.deepEqual(findings.map(({ kind, segments }) => [kind, segments]), [
      ["unsupported", ["statements", 5, "law", "at"]],
    ]);
  });

  test("a tie that cannot be stretched is played as its ends are led, and its greatest excess is told", (): void => {
    const strut = (length: number) => act("strut", { type: "tie", a: onBody("table"), b: onBody("box"), length, stretch: null });
    const told = (length: number) => {
      const { timed, pieces } = stage([strut(length)]);
      assert.deepEqual(laws([strut(length)]), { laws: [], findings: [] });
      return measureStruts(timed, { pieces, masses: [], runs: [] });
    };
    // The box stands a metre above the table and ends four metres beside it.
    const farthest: number = Math.sqrt(1 + 4 ** 2);
    assert.deepEqual(told(farthest), []);
    const [finding, ...others] = told(3);
    assert.deepEqual([finding?.kind, finding?.segments, others], ["missed", ["statements", 5, "law", "length"], []]);
    near(Number(finding!.value), farthest - 3, distance, "excess");
  });

  test("a place between links that physics moves is handed over as made of them", (): void => {
    const between = { type: "between", members: [{ frame: onBody("table", "top"), weight: 1 }, { frame: onBody("box", "side"), weight: 3 }] } as const;
    const push = act("push", { type: "force", at: between, in: TRIAL_WORLD, force: { x: 0, y: 5, z: 0 } });
    const tie = act("rope", { type: "tie", a: between, b: TRIAL_WORLD, length: 1, stretch: 100 });
    const read = (moved: readonly number[], isFound: boolean) =>
      readLaws({
        ...stage([push, tie]), bodies: moved, owns: () => true, interval: LIFE, tell: ({ reason }) => assert.fail(reason), ...(isFound ? { finds: ({ body }) => moved.includes(body) } : {}),
      });
    const kindsOf = (frame: AutoMoviePhysicsInfluencePreparing.IFrame): unknown =>
      frame.type === "made" ? frame.members.map((one) => [kindsOf(one.frame), one.weight]) : frame.type === "link" ? frame.body : frame.type;
    const found = read([0, 1], true);
    assert.deepEqual(found.map((law) => (law.type === "force" ? kindsOf(law.at) : law.type === "tie" ? [kindsOf(law.a), kindsOf(law.b)] : law.type)), [
      [[0, 1], [1, 3]], [[[0, 1], [1, 3]], "moves"],
    ]);
    // What is led by itself comes with its movement.
    const alone = read([1], true);
    assert.deepEqual(alone.map((law) => (law.type === "force" ? kindsOf(law.at) : null)), [[["moves", 1], [1, 3]], null]);
    // A finished movement hands over the same members, since each bears its share there too.
    assert.deepEqual(read([0, 1], false).map((law) => kindsOf(law.type === "force" ? law.at : law.type === "tie" ? law.a : law.type === "impulse" ? law.at : law.type === "fluid" ? law.surface : law.in)), [
      [[0, 1], [1, 3]], [[0, 1], [1, 3]],
    ]);
  });

  test("every rule hands over what bears a push on it, and what only places it", (): void => {
    const membersOf = (at: IAutoMovieFrameReference): readonly (readonly [string, number])[] => {
      const { laws: [law], findings } = laws([act("push", { type: "force", at, in: TRIAL_WORLD, force: { x: 1, y: 0, z: 0 } })]);
      assert.deepEqual(findings, []);
      assert.ok(law?.type === "force" && law.at.type === "made");
      return law.at.members.map(({ frame, weight }) => [frame.type === "link" ? `link ${frame.body}` : frame.type, weight]);
    };
    // A cable whose frame aims at its load pulls at the body from which it is aimed.
    assert.deepEqual(membersOf({ type: "aimed", from: onBody("table", "top"), axis: { x: 0, y: 1, z: 0 }, toward: onBody("box") }), [["link 0", 1], ["moves", 0]]);
    // An aligned frame hangs on its place; the attitude frame only orients it.
    assert.deepEqual(membersOf({ type: "aligned", place: onBody("table", "top"), attitude: onBody("box") }), [["link 0", 1], ["moves", 0]]);
    // A carried frame hangs on its destination carrier (`to`); `frame` and `from` only place it.
    assert.deepEqual(
      membersOf({
        type: "carried",
        frame: { type: "held", frame: onBody("box", "side"), at: atMoment("0") },
        from: { type: "held", frame: onBody("table", "top"), at: atMoment("0") },
        to: onBody("table", "top"),
      }),
      [["moves", 0], ["moves", 0], ["link 0", 1]],
    );
    // A push where a line meets a surface goes to that surface, or to the start where it meets none.
    assert.deepEqual(membersOf({ type: "projected", from: onBody("box"), onto: ["table"] }), [["link 1", 1], ["link 0", 1]]);
    // A common mass bears it by the masses.
    assert.deepEqual(membersOf({ type: "mass", bodies: ["table", "box"] }), [["link 0", 20], ["link 1", 2]]);
  });

  test("carried and aligned frames stay live on physics-moved bodies and bear only on their carrier", (): void => {
    const carried = {
      type: "carried",
      frame: onBody("box", "side"),
      from: { type: "held", frame: onBody("table", "top"), at: atMoment("0") },
      to: onBody("table", "top"),
    } as const;
    const aligned = {
      type: "aligned",
      place: onBody("table", "top"),
      attitude: onBody("box"),
    } as const;
    const [carriedLaw, alignedLaw] = readLaws({
      ...stage([
        act("pushCarried", { type: "force", at: carried, in: TRIAL_WORLD, force: { x: 1, y: 0, z: 0 } }),
        act("pushAligned", { type: "force", at: aligned, in: TRIAL_WORLD, force: { x: 0, y: 1, z: 0 } }),
      ]),
      bodies: [0, 1],
      owns: () => true,
      finds: ({ body }) => body === 0 || body === 1,
      interval: LIFE,
      tell: ({ reason }) => assert.fail(reason),
    });
    assert.ok(carriedLaw?.type === "force" && carriedLaw.at.type === "made" && carriedLaw.at.rule?.type === "carried");
    assert.deepEqual(
      carriedLaw.at.members.map(({ frame, weight }) => [frame.type === "link" ? `link ${frame.body}` : frame.type, weight]),
      [["link 1", 0], ["moves", 0], ["link 0", 1]],
    );
    assert.ok(alignedLaw?.type === "force" && alignedLaw.at.type === "made" && alignedLaw.at.rule?.type === "aligned");
    assert.deepEqual(
      alignedLaw.at.members.map(({ frame, weight }) => [frame.type === "link" ? `link ${frame.body}` : frame.type, weight]),
      [["link 0", 1], ["link 1", 0]],
    );
    // When `to` is held, no body carries the frame even if `frame` is live.
    const heldCarrier = act("heldCarry", {
      type: "force",
      at: {
        type: "carried",
        frame: onBody("box", "side"),
        from: { type: "held", frame: onBody("table", "top"), at: atMoment("0") },
        to: { type: "held", frame: onBody("table", "top"), at: atMoment("0") },
      },
      in: TRIAL_WORLD,
      force: { x: 1, y: 0, z: 0 },
    });
    const { laws: heldLaws, findings } = laws([heldCarrier]);
    assert.deepEqual(heldLaws, []);
    assert.deepEqual(findings.map(({ kind, segments }) => [kind, segments]), [
      ["unsupported", ["statements", 5, "law", "at"]],
    ]);
  });

  test("a push on a common mass is written anew where a body is taken up and let go", (): void => {
    const { laws: read, findings } = laws([BEARS, act("push", { type: "force", at: { type: "mass", bodies: ["table"] }, in: TRIAL_WORLD, force: { x: 1, y: 0, z: 0 } })]);
    assert.deepEqual(findings, []);
    assert.deepEqual(read.map((law) => [law.during, law.type === "force" && law.at.type === "made" ? law.at.members.map(({ weight }) => weight) : null]), [
      [{ start: 0, end: 1 }, [20]], [{ start: 1, end: 3 }, [20, 2]], [{ start: 3, end: 4 }, [20]],
    ]);
  });

  test("a box that fills takes a push and a field by what it weighs where they are asked", (): void => {
    const nothing = { x: 0, y: 0, z: 0 };
    const grain = (mass: number) => ({ mass, centre: { x: 0.04, y: 0, z: 0 }, moments: nothing, products: nothing });
    const filling: IAutoMovieRig = {
      ...BOX,
      links: BOX.links.map((link) => ({
        ...link, contents: [{ share: 0, channels: [{ id: "filling", factor: 1 }], rows: [{ share: 0, mass: grain(0) }, { share: 1, mass: grain(4) }] }],
      })),
      channels: [{ id: "filling", unit: "share", range: { least: 0, most: 1 }, rest: 0 }],
    };
    const { timed, pieces } = stage([
      BEARS,
      act("push", { type: "force", at: { type: "mass", bodies: ["table"] }, in: TRIAL_WORLD, force: { x: 1, y: 0, z: 0 } }, "2", "3"),
      act("pull", { type: "field", on: { bodies: ["box"] }, in: TRIAL_WORLD, even: { x: 0, y: -3, z: 0 } }),
    ], filling);
    // It is half full at 2 s, so 2 kg of grain lie in it.
    const asked = { start: 2, end: 3 };
    const [law] = readLaws({ timed, pieces, bodies: [0, 1], owns: () => true, interval: asked, tell: ({ reason }) => assert.fail(reason) });
    assert.ok(law?.type === "force" && law.at.type === "made");
    const [, box] = law.at.members;
    near(box!.weight, 4, 1e-9, "weight of the box");
    assert.ok(box!.frame.type === "link");
    near(box!.frame.at.position.x, 0.02, 1e-9, "its centre");
    const answer = measureInfluence(timed, { pieces }, [1], asked);
    assert.ok(answer.success);
    const pulled = answer.value.applied.find(({ statement }) => statement === 7)!;
    near(readAt(pulled.force, 2.5)[1]!, -3 * 4, (4 * 9.80665 * distance) / Math.sqrt(3 * 0.1 ** 2), "the field");
  });

  test("an influence follows the clock inside each hold and delay", () => {
    const hold = (frame: IAutoMovieFrameReference, at: string): IAutoMovieFrameReference =>
      ({ type: "held", frame, at: atMoment(at) });
    const delay = (frame: IAutoMovieFrameReference, seconds: number): IAutoMovieFrameReference =>
      ({ type: "delayed", frame, seconds });
    const box = onBody("box");
    for (const [axes, x, warnings] of [
      [hold(delay(box, 1.5), "2"), 0.5, 0],
      [hold(delay(box, 1), "2"), 1, 0],
      [hold(delay(box, 0.25), "2"), 1, 1],
      [delay(hold(box, "3"), 5), 1, 1],
    ] as const) {
      const { timed, pieces } = stage([act("push", {
        type: "force", at: onBody("table"), in: axes, force: { x: 1, y: 0, z: 0 },
      })]);
      const findings: IPasses.IFinding[] = [];
      const [law] = readLaws({
        timed, pieces: pieces.map((piece) => piece.body === 0 ? piece : {
          ...piece, attitude: lineCurve("attitude", 0, 4, [0, 0, 0, 1], [0, 0, 1, 0]),
        }),
        bodies: [0, 1], owns: () => true, interval: { start: 1, end: 4 },
        finds: ({ body }) => body === 1, tell: (one) => findings.push(one),
      });
      assert.ok(law?.type === "force" && law.in.type === "moves");
      assert.deepEqual(findings.map(({ kind }) => kind), Array(warnings).fill("uncalculated"));
      for (const second of [1.5, 2, 3.5]) {
        near(readAt(law.in.move.place, second)[0]!, x, 1e-12, "axis origin");
        const [, , z, w] = readAt(law.in.move.attitude, second);
        near(z! / w!, x / (4 - x), 1e-12, "turn of the force axes");
      }
    }
  });

  test("a held reference needs its body at the named moment alone", () => {
    const { timed: { staging, schedule: { seconds } } } = stage([act("push", {
      type: "force", at: onBody("table"), in: { type: "held", frame: onBody("box"), at: atMoment("1") },
      force: { x: 1, y: 0, z: 0 },
    })]);
    const held = staging.statements[5]!.frames[1]!;
    assert.ok(held.type === "derived");
    const early = { ...staging, bodies: staging.bodies.map((body, i) =>
      i === 1 ? { ...body, to: seconds.indexOf(1) } : body) };
    const late = { start: 2, end: 3 };
    assert.deepEqual(lifeOfFrames(early, seconds, [held], late), late);
    assert.equal(lifeOfFrames(early, seconds, held.of, late), null);
    assert.equal(lifeOfFrames(early, seconds, [{ ...held, moment: seconds.indexOf(2) }], late), null);
    assert.equal(lifeOfFrames(early, seconds, [{ ...held, moment: -1 }], late), null);
  });

  test("a place that stays from a later second is read where the movement begins to be found", (): void => {
    const push = act("push", {
      type: "force", at: onBody("box"), in: { type: "held", frame: onBody("box"), at: atMoment("3") }, force: { x: 1, y: 0, z: 0 },
    });
    const read = (isFound: boolean) => {
      const findings: IPasses.IFinding[] = [];
      const [law] = readLaws({
        ...stage([push]), bodies: [1], owns: () => true, interval: { start: 1, end: 4 }, tell: (finding) => findings.push(finding), ...(isFound ? { finds: ({ body }) => body === 1 } : {}),
      });
      assert.ok(law?.type === "force" && law.in.type === "moves");
      return { x: readAt(law.in.move.place, 2)[0]!, findings };
    };
    const [found, finished] = [read(true), read(false)];
    near(found.x, 1, distance, "place at the begin of the run");
    near(finished.x, 3, distance, "place at the stated second");
    assert.deepEqual([found.findings.map(({ kind, severity }) => [kind, severity]), finished.findings], [[["uncalculated", "warning"]], []]);
  });

  test("a rule without a single answer is played as it is assumed, and told once", (): void => {
    const aimed = { type: "aimed", from: onBody("box"), axis: { x: 0, y: 1, z: 0 }, toward: onBody("box") } as const;
    const beside = { type: "offset", from: onBody("box"), by: { position: { x: 0, y: 0, z: 0 }, rotation: TRIAL_ORIGIN.rotation }, scatter: undefined } as const;
    const { timed, pieces } = stage([act("push", { type: "force", at: { ...aimed, toward: { type: "between", members: [{ frame: beside, weight: 1 }, { frame: onBody("box"), weight: 1 }] } }, in: TRIAL_WORLD, force: { x: 0, y: 5, z: 0 } })]);
    const answer = measureInfluence(timed, { pieces }, [1], LIFE);
    assert.ok(answer.success);
    assert.deepEqual(answer.warnings?.map(({ kind, segments }) => [kind, segments]), [["missing", ["statements", 5, "law"]]]);
    near(readAt(answer.value.applied[0]!.force, 2)[1]!, 5, 2 * 9.80665 * distance / Math.sqrt(3 * 0.1 ** 2), "the push is played");
  });

  test("an even field and a force beside the centre give force and moment on the link", (): void => {
    const { timed, pieces } = stage([
      act("pull", { type: "field", on: { bodies: ["box"] }, in: TRIAL_WORLD, even: { x: 0, y: -3, z: 0 } }),
      act("push", { type: "force", at: onBody("box", "side"), in: TRIAL_WORLD, force: { x: 0, y: 5, z: 0 } }, "1", "3"),
    ]);
    const answer = measureInfluence(timed, { pieces }, [0, 1], LIFE);
    assert.ok(answer.success);
    const [weight, mass] = [2 * 9.80665, 2];
    const most: number = (weight * distance) / Math.sqrt(3 * 0.1 ** 2);
    const at = (statement: number) => answer.value.applied.filter((one) => one.statement === statement && one.body === 1);
    assert.deepEqual([at(5).length, at(6).length], [1, 1]);
    assert.equal(answer.value.applied.some(({ body }) => body === 0), false);
    for (const second of [0.5, 2, 3.5]) readAt(at(5)[0]!.force, second).forEach((value, axis) => near(value, axis === 1 ? -3 * mass : 0, most, `field ${axis} at ${second} s`));
    readAt(at(6)[0]!.force, 2).forEach((value, axis) => near(value, axis === 1 ? 5 : 0, most, `force ${axis}`));
    readAt(at(6)[0]!.moment, 2).forEach((value, axis) => near(value, axis === 2 ? 0.5 : 0, most, `moment ${axis}`));
  });

  for (const [table, box] of [[1, 1], [1, 3], [5, 2]] as const)
    test(`a push between two bodies goes to each by its weight, ${table} to ${box}, and turns nothing more than itself`, (): void => {
      const force = { x: 200, y: 500, z: -300 };
      const between = { type: "between", members: [{ frame: onBody("table", "top"), weight: table }, { frame: onBody("box", "side"), weight: box }] } as const;
      const { timed, pieces } = stage([act("push", { type: "force", at: between, in: TRIAL_WORLD, force }, "1", "3")]);
      const answer = measureInfluence(timed, { pieces }, [0, 1], LIFE);
      assert.ok(answer.success);
      const weight: number = 20 * 9.80665;
      const most: number = weight * distance;
      const { applied } = answer.value;
      const sumOf = (body: number, of: "force" | "moment", second: number): readonly number[] =>
        applied.filter((one) => one.body === body).reduce<readonly number[]>((sum, one) => readAt(one[of], second).map((value, axis) => value + sum[axis]!), [0, 0, 0]);
      for (const second of [1.25, 2, 2.75])
        for (const body of [0, 1]) {
          const share: number = (body === 0 ? table : box) / (table + box);
          // Each share acts at the same weighted point, measured from its own link's origin.
          const x: number = (box * (second + 0.1)) / (table + box) - (body === 0 ? 0 : second);
          const y: number = (table * 0.1 + box) / (table + box) - (body === 0 ? 0 : 1);
          const wanted: readonly number[] = [y * force.z, -x * force.z, x * force.y - y * force.x];
          sumOf(body, "force", second).forEach((value, axis) => near(value, share * [force.x, force.y, force.z][axis]!, most, `force ${axis} on ${body} at ${second} s`));
          sumOf(body, "moment", second).forEach((value, axis) => near(value, share * wanted[axis]!, most, `moment ${axis} on ${body} at ${second} s`));
        }
    });

  test("an impulse between two bodies is one law on both, and one body alone gets its own part", (): void => {
    const between = { type: "between", members: [{ frame: onBody("table"), weight: 1 }, { frame: onBody("box"), weight: 3 }] } as const;
    const { timed, pieces } = stage([{
      type: "influence", id: "hit", when: { type: "moment", at: atMoment("2") },
      law: { type: "impulse", at: between, in: TRIAL_WORLD, impulse: { x: 0, y: 8, z: 0 } },
    }]);
    const pushOn = (bodies: readonly number[]): readonly (readonly [number, number])[] => {
      const answer = measureInfluence(timed, { pieces }, bodies, LIFE);
      assert.ok(answer.success);
      for (const push of answer.value.pushes) assert.equal(push.second, 2);
      return answer.value.pushes.map(({ push: { on, impulse } }) => [on.body, impulse.y]);
    };
    for (const [bodies, wanted] of [[[0, 1], [[0, 2], [1, 6]]], [[1], [[1, 6]]]] as const) {
      const pushes = pushOn(bodies);
      assert.deepEqual(pushes.map(([body]) => body), wanted.map(([body]) => body));
      pushes.forEach(([body, push], index) => near(push, wanted[index]![1], 1e-9, `push on ${body}`));
    }
  });

  test("bodies that nothing reaches are not looked at", (): void => {
    const { timed } = stage([]);
    const answer = measureInfluence(timed, { pieces: [] }, [0, 1], LIFE);
    assert.deepEqual(answer, { success: true, value: { applied: [], pushes: [], parted: [], entered: [], assumed: [], borne: [] } });
  });

  test("O1: measureInfluence tracks only links referenced by active laws instead of every link in the rig", (): void => {
    const chainLinks = Array.from({ length: 10 }, (_, i) => ({
      id: `seg${i}`,
      mass: { mass: 1, centre: TRIAL_ORIGIN.position, moments: { x: 0.01, y: 0.01, z: 0.01 }, products: TRIAL_ORIGIN.position },
      solids: [],
    }));
    const chainJoints = Array.from({ length: 9 }, (_, i) => ({
      id: `j${i}`, parent: `seg${i}`, child: `seg${i + 1}`, frame: TRIAL_ORIGIN,
      motion: { type: "axes" as const, axes: [{ id: "turn", motion: "turn" as const, direction: { x: 0, y: 1, z: 0 }, range: null, rest: 0, speed: 90, acceleration: 180 }] },
    }));
    const chainRig: IAutoMovieRig = {
      type: "rig", id: "chain",
      materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
      links: chainLinks, joints: chainJoints, sites: [],
    };
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "chain-force", end: atMoment("4"),
      bodies: [placeBody("chain", chainRig)],
      statements: [
        momentAt("0", 0), momentAt("4", 4),
        act("push", { type: "force", at: onBody("chain", "seg3"), in: TRIAL_WORLD, force: { x: 0, y: 5, z: 0 } }),
      ],
    });
    const pieces: readonly IAutoMovieResolvedPieces[] = [{
      body: 0, interval: LIFE, holder: -1,
      place: standCurve("place", [0, 0, 0], LIFE),
      attitude: standCurve("attitude", [0, 0, 0, 1], LIFE),
      coordinates: Array.from({ length: 9 }, () => standCurve("scalar", [0], LIFE)),
      still: new Float64Array(9),
    }];
    let maxLinksSwept: number = 0;
    const instrumented: ITimed = {
      ...timed,
      passes: {
        ...timed.passes,
        sweepTree: (props) => {
          maxLinksSwept = Math.max(maxLinksSwept, props.want.links?.length ?? 0);
          return timed.passes.sweepTree(props);
        },
      },
    };
    const answer = measureInfluence(instrumented, { pieces }, [0], LIFE);
    assert.ok(answer.success);
    assert.equal(answer.value.applied.length, 1);
    near(readAt(answer.value.applied[0]!.force, 2)[1]!, 5, 1e-3, "force magnitude");
    // Only seg3 (+ seg0 for the root reference) is swept, not all 10 links.
    assert.ok(maxLinksSwept <= 2, `expected <= 2 links swept, got ${maxLinksSwept}`);
  });

  const pool = {
    bedY: -1,
    outline: [{ x: -1, y: -0.5 }, { x: 1, y: -0.5 }, { x: 1, y: 0.5 }, { x: -1, y: 0.5 }],
  };
  const pond = (
    volume: NonNullable<AutoMoviePhysicsInfluencePreparing.ILaw.IFluid["volume"]>,
    yaw: number,
  ): IAutoMovieStagingStatement => {
    const water = { path: ["child", "pond"] as const, volume, level: 0.75 };
    return act("pond", {
      type: "fluid",
      on: { bodies: ["box"] },
      surface: {
        type: "offset", from: TRIAL_WORLD,
        by: { position: { x: 4, y: 1, z: 2 }, rotation: turnBy("y", yaw) },
      },
      bounded: true, density: 1000, viscosity: 0.001, flow: { x: 0, y: 0, z: 0 }, water,
    });
  };

  test("a selected water volume stays shared when bodies join (#8930)", (): void => {
    const { laws: parsed, findings } = laws([pond(pool, 90)]);
    assert.deepEqual(findings, []);
    const [law] = joinLaws(parsed, [{ body: 0, links: 1 }, { body: 1, links: 1 }]);
    assert.ok(law?.type === "fluid" && law.level);
    assert.deepEqual(law.on, [0]);
    assert.equal(law.volume, pool);
    near(readAt(law.level, 2)[0]!, 0.75, 1e-9, "surface offset");
  });

  test("a raised water surface keeps the bed fixed and turns the banks with the pool (#8930)", (): void => {
    const lift = (statement: IAutoMovieStagingStatement, y: number, z: number): number => {
      const { timed, pieces } = stage([statement]);
      const measured = measureInfluence(timed, {
        pieces: pieces.map((piece) => piece.body === 1
          ? { ...piece, place: standCurve("place", [4, y, z], LIFE) }
          : piece),
      }, [1], LIFE);
      assert.ok(measured.success);
      assert.equal(measured.value.applied.length, 1);
      return readAt(measured.value.applied[0]!.force, 2)[1]!;
    };
    const straight = pond(pool, 0);
    const full = 1000 * 0.008 * 9.80665;
    near(lift(straight, 0, 2), full, 1.5, "inside");
    near(lift(straight, -2, 2), 0, 1e-3, "below the bed");
    near(lift(straight, -0.5, 2), full, 1.5, "above the fixed bed");
    near(lift(straight, 0, 2.8), 0, 1e-3, "beyond the bank");
    near(lift(pond(pool, 90), 0, 2.8), full, 1.5, "inside after a quarter turn");
    near(lift(pond({ bedY: -1 }, 0), 0, 2.8), full, 1.5, "no banks");
    const island = [{ x: -0.25, y: -0.25 }, { x: -0.25, y: 0.25 }, { x: 0.25, y: 0.25 }, { x: 0.25, y: -0.25 }];
    near(lift(pond({ ...pool, holes: [island] }, 0), 0, 2), 0, 1e-3, "inside a hole");
  });

  test("fluid influence forwards water.level scalar curve to Physics buoyancy (#8829)", (): void => {
    const waterLaw = (level: number | { readonly keys: readonly { readonly at: ReturnType<typeof atMoment>; readonly value: number }[] }): IAutoMovieStagingInfluenceLaw => ({
      type: "fluid",
      on: { bodies: ["box"] },
      surface: TRIAL_WORLD,
      bounded: true,
      density: 1000,
      viscosity: 0.001,
      flow: { x: 0, y: 0, z: 0 },
      water: { path: ["pond"], level },
    });
    // Box sits at y = 1.0 m (half-extent 0.1 m, volume 0.008 m^3).
    // With water.level rising from 0 m (at t=0, box dry) to 2 m (at t=4, box fully submerged),
    // buoyancy is ~0 N at t=0.5 s (level = 0.25 m) and ~rho*V*g = 78.45 N at t=3.5 s (level = 1.75 m).
    const rising = act(
      "pond",
      waterLaw({
        keys: [
          { at: atMoment("0"), value: 0 },
          { at: atMoment("4"), value: 2 },
        ],
      }),
    );
    const { laws: parsed, findings } = laws([rising]);
    assert.deepEqual(findings, []);
    assert.equal(parsed.length, 1);
    assert.ok(parsed[0]!.type === "fluid" && parsed[0]!.level !== undefined && parsed[0]!.level !== null);
    near(readAt(parsed[0]!.level, 0)[0]!, 0, 1e-9, "initial water level");
    near(readAt(parsed[0]!.level, 4)[0]!, 2, 1e-9, "final water level");

    // Static water.level = 1.75 m fully submerges the box at y = 1.0 m with zero water-rise speed:
    // exact hydrostatic buoyancy = rho * V * g = 1000 * 0.008 * 9.80665 = 78.4532 N.
    const staticHigh = act("pond-static", waterLaw(1.75));
    const staticMeasured = measureInfluence(stage([staticHigh]).timed, { pieces: stage([staticHigh]).pieces }, [1], LIFE);
    assert.ok(staticMeasured.success);
    near(readAt(staticMeasured.value.applied[0]!.force, 2)[1]!, 1000 * 0.008 * 9.80665, 1.5, "static buoyancy at level=1.75m");

    // Rising water.level 0 -> 2 m over 4 s: dry at t = 0.5 s (level 0.25 m -> 0 N),
    // submerged at t = 3.5 s (level 1.75 m -> hydrostatic buoyancy + upward drag from +0.5 m/s level rise).
    const measured = measureInfluence(stage([rising]).timed, { pieces: stage([rising]).pieces }, [1], LIFE);
    assert.ok(measured.success);
    assert.equal(measured.value.applied.length, 1);
    const dryForceY: number = readAt(measured.value.applied[0]!.force, 0.5)[1]!;
    const submergedForceY: number = readAt(measured.value.applied[0]!.force, 3.5)[1]!;
    assert.ok(Math.abs(dryForceY) < 1e-3, `expected dry box at t=0.5s, got ${dryForceY} N`);
    assert.ok(submergedForceY > 1000 * 0.008 * 9.80665, `expected rising water drag above hydrostatic buoyancy, got ${submergedForceY} N`);
  });
});
