import type { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
import type {
  IAutoMovieDirection,
  IAutoMovieDirections,
  IAutoMovieResolvedRig,
  IAutoMovieRig,
  IAutoMovieRigCoupling,
  IAutoMovieRigJoint,
  IAutoMovieRigJointBall,
  IAutoMovieRigLink,
  IAutoMovieRigRange,
  IAutoMovieRigRelation,
  IAutoMovieRigSite,
  IAutoMovieRigSolid,
  IAutoMovieRigSurface,
  IAutoMovieStaging,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { HORSE_TROTS_STAGING } from "../internal/test/HORSE_TROTS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { readStaged } from "../internal/test/readStaged";
import { refuseStaged } from "../internal/test/refuseStaged";
import { AutoMovieKinematicsRigAdmission } from "./AutoMovieKinematicsRigAdmission";
import { AutoMovieKinematicsRigAsking } from "./AutoMovieKinematicsRigAsking";

type Answer = AutoMovieKinematicsRigAsking.IAnswer;

const RADIAN: number = Math.PI / 180;
const still: { readonly x: 0; readonly y: 0; readonly z: 0; readonly w: 1 } = { x: 0, y: 0, z: 0, w: 1 };

function at(x: number, y: number, z: number): IAutoMovieVector3 {
  return { x, y, z };
}
function box(id: string, half: IAutoMovieVector3, centre: IAutoMovieVector3): IAutoMovieRigSolid {
  return { kind: "box", id, material: "any", halfExtents: half, transform: { position: centre, rotation: still } };
}
function ball(id: string, radius: number, centre: IAutoMovieVector3): IAutoMovieRigSolid {
  return { kind: "sphere", id, material: "any", radius, transform: { position: centre, rotation: still } };
}
function link(id: string, solids: readonly IAutoMovieRigSolid[], drawn?: number): IAutoMovieRigLink {
  return drawn === undefined ? { id, mass: null, solids } : { id, mass: null, solids, drawn };
}
/** One turn about `z`, or one slide along `x`, that carries a link of the same name. */
function joint(id: string, parent: string, position: IAutoMovieVector3, motion: "turn" | "slide", range: IAutoMovieRigRange | null, rest: number = 0): IAutoMovieRigJoint {
  return {
    id: `${id}-joint`, parent, child: id, frame: { position, rotation: still },
    motion: { type: "axes", axes: [{ id: "only", motion, direction: motion === "turn" ? at(0, 0, 1) : at(1, 0, 0), range, rest }] },
  };
}
function rigOf(links: readonly IAutoMovieRigLink[], joints: readonly IAutoMovieRigJoint[], couplings: readonly IAutoMovieRigCoupling[] = [], sites: readonly IAutoMovieRigSite[] = []): IAutoMovieRig {
  return {
    type: "rig", id: "asked",
    materials: [{ id: "any", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
    links, joints, couplings, sites,
  };
}
function admit(rig: IAutoMovieRig): IAutoMovieResolvedRig {
  return acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig }));
}
function apart(a: string, b: string, gap: number, tolerance: number = 0.001): IAutoMovieRigRelation {
  return { type: "apart", id: `${a}-${b}`, a: [a], b: [b], gap, tolerance };
}
function one(rig: IAutoMovieResolvedRig, relation: IAutoMovieRigRelation, within: readonly AutoMovieKinematicsRigAsking.IWithin[] = [], most: number = 200000): Answer {
  const [answer] = acceptStaged(AutoMovieKinematicsRigAsking.ask({ rig, relations: [relation], within, most }));
  assert.ok(answer);
  return answer;
}
function numberOf(rig: IAutoMovieResolvedRig, name: string): number {
  return rig.coordinates.findIndex(({ of }) => of === `${name}-joint`);
}
/** The value of the joint of one link in the worst pose. */
function worstAt(rig: IAutoMovieResolvedRig, answer: Answer, name: string): number {
  const found = answer.worst?.at.find(({ coordinate }) => coordinate === numberOf(rig, name));
  assert.ok(found);
  return found.value;
}
function near(actual: number, expected: number, tolerance: number): void {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not within ${tolerance} of ${expected}`);
}
/** Metres that an answer of the type `nearest` misses. */
function missing({ outcome }: Answer): number {
  assert.equal(outcome.type, "nearest");
  return outcome.type === "nearest" ? outcome.remains.value : NaN;
}

/** A door of width 0.8 and thickness 0.05, hinged at one corner, and a round post that its far corner passes at `room` metres. */
function doorRig(room: number, scale: number = 1, ids: (name: string) => string = (name) => name): IAutoMovieRig {
  const reach: number = Math.hypot(0.8, 0.05) + 0.02 + room;
  return rigOf(
    [
      link(ids("frame"), [ball(ids("post"), 0.02 * scale, at(reach * scale * Math.SQRT1_2, reach * scale * Math.SQRT1_2, 0))]),
      link(ids("door"), [box(ids("leaf"), at(0.4 * scale, 0.025 * scale, 0.5 * scale), at(0.4 * scale, 0.025 * scale, 0))]),
    ],
    [joint(ids("door"), ids("frame"), at(0, 0, 0), "turn", { least: 0, most: 90 })],
  );
}
test("two relations reuse the convex form of the same leaf", () => {
  const rig = admit(doorRig(0.01));
  const leaf = rig.rig.links[1]!.solids[0]!;
  assert.ok(leaf.kind === "box");
  const half = leaf.halfExtents;
  let reads = 0;
  const counted = { ...leaf, get halfExtents() { ++reads; return half; } };
  const links = rig.rig.links.map((link, i) => i === 1 ? { ...link, solids: [counted] } : link);
  const measured = { ...rig, rig: { ...rig.rig, links } };
  const a = apart("post", "door", 0.005);
  const b = apart("post", "leaf", 0.02);
  const separate = [one(measured, a), one(measured, b)];
  const apartReads = reads;
  reads = 0;
  const both = acceptStaged(AutoMovieKinematicsRigAsking.ask({ rig: measured, relations: [a, b], most: 200000 }));
  assert.deepEqual(both, separate);
  assert.ok(reads > 0 && reads < apartReads);
});

/** The turn of the door at which its diagonal points at the post. */
const DIAGONAL: number = 45 - Math.atan2(0.05, 0.8) / RADIAN;

/** A crank of 5 cm, a rod of 15 cm and a slider with a ball, against a ball on the axle. */
function crankRig(joined: boolean, slide: IAutoMovieRigRange, hold: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } }): IAutoMovieRig {
  return rigOf(
    [link("bed", [ball("axle", 0.01, at(0, 0, 0))]), link("crank", []), link("rod", []), link("slider", [ball("head", 0.01, at(0, 0, 0))])],
    [
      joint("crank", "bed", at(0, 0, 0), "turn", null),
      joint("rod", "crank", at(0.05, 0, 0), "turn", null),
      joint("slider", "bed", at(0, 0, 0), "slide", slide, slide.most),
    ],
    joined ? [{ type: "loop", id: "pin", a: "slider", b: "rod-end", hold }] : [],
    [{ id: "rod-end", on: { type: "link", id: "rod", frame: { position: at(0.15, 0, 0), rotation: still } }, surface: { type: "point" } }],
  );
}

/** The place of the slider of the crank drive over the turn of its crank. */
function sliderAt(degrees: number): number {
  const angle: number = degrees * RADIAN;
  return 0.05 * Math.cos(angle) + Math.sqrt(0.15 ** 2 - (0.05 * Math.sin(angle)) ** 2);
}

function siteOn(id: string, on: string, position: IAutoMovieVector3, surface: IAutoMovieRigSurface): IAutoMovieRigSite {
  return { id, on: { type: "link", id: on, frame: { position, rotation: still } }, surface };
}
function rectangle(x: number, z: number): IAutoMovieRigSurface {
  return { type: "patch", outline: [{ x: -x, z: -z }, { x, z: -z }, { x, z }, { x: -x, z }] };
}
function bar(points: readonly IAutoMovieVector3[], radius: number, closed: boolean = false): IAutoMovieRigSurface {
  return { type: "line", points, closed, radius };
}
/** Something that slides by `range` along `x` on something that rests. */
function slideRig(range: number, below: IAutoMovieRigSurface, above: IAutoMovieRigSurface, height: number, aside: number = 0, solids: readonly IAutoMovieRigSolid[] = []): IAutoMovieResolvedRig {
  return admit(rigOf(
    [link("below", solids), link("above", [])],
    [joint("above", "below", at(0, 0, 0), "slide", { least: -range, most: range })],
    [],
    [siteOn("bearer", "below", at(0, 0, 0), below), siteOn("load", "above", at(0, height, aside), above)],
  ));
}
const COVERED: IAutoMovieRigRelation = { type: "covered", id: "load-bearer", of: "load", on: "bearer", tolerance: 0.001 };

/** An arm of 40 cm, a platform on its end with a ball 10 cm further, and a peg 10 cm below that ball. */
function platformRig(turnZ: IAutoMovieDirection | null): IAutoMovieResolvedRig {
  const open: IAutoMovieDirection = { type: "open" };
  return admit(rigOf(
    [link("base", [ball("peg", 0.01, at(0.5, -0.1, 0))]), link("arm", []), link("platform", [ball("tip", 0.01, at(0.1, 0, 0))])],
    [joint("arm", "base", at(0, 0, 0), "turn", { least: 0, most: 60 }), joint("platform", "arm", at(0.4, 0, 0), "turn", { least: -90, most: 90 })],
    turnZ === null ? [] : [{ type: "loop", id: "level", a: "foot", b: "top", hold: { x: open, y: open, z: open, turnZ } }],
    [siteOn("foot", "base", at(0, 0, 0), { type: "point" }), siteOn("top", "platform", at(0, 0, 0), { type: "point" })],
  ));
}

/** The same rig with couplings that stand beside those that a rig can state, until every reader knows them. */
function coupled(rig: IAutoMovieResolvedRig, couplings: readonly AutoMovieGeometryRigRoomOperations.RigCoupling[]): IAutoMovieResolvedRig {
  return { ...rig, couplings };
}
/** An arm of 50 cm along `x` on a ball that swings by `most` degrees to each side, with a ball at its end. */
function hitch(most: number, border?: IAutoMovieRigJointBall.IBorder): IAutoMovieRigJoint {
  const freedom = { range: { least: -most, most }, rest: 0 };
  return {
    id: "arm-joint", parent: "base", child: "arm", frame: { position: at(0, 0, 0), rotation: still },
    motion: { type: "ball", axis: at(1, 0, 0), side: at(0, 1, 0), x: freedom, y: freedom, twist: { range: { least: 0, most: 0 }, rest: 0 }, ...(border === undefined ? {} : { border }) },
  };
}

describe("What parts of a rig keep to each other", (): void => {
  const read = (declared: IAutoMovieStaging, body: string): IAutoMovieResolvedRig => {
    const found = acceptStaged(readStaged(declared)).bodies.find((each) => each.id === body);
    assert.ok(found);
    return found.rig;
  };
  const crane = (): IAutoMovieResolvedRig => read(EXCAVATOR_DIGS_STAGING, "excavator");

  test("parts between which nothing turns are answered with one pose", (): void => {
    const [answer] = acceptStaged(AutoMovieKinematicsRigAsking.ask({ rig: crane(), relations: [apart("base", "base", -10)], most: 1 }));
    assert.equal(answer?.outcome.type, "met");
  });

  test("a proven range is no wider than the one in which it holds", (): void => {
    const rig: IAutoMovieResolvedRig = crane();
    const joint: number = rig.coordinates.findIndex((each) => each.of === "bucket");
    const [answer] = acceptStaged(AutoMovieKinematicsRigAsking.ask({ rig, relations: [apart("boom", "bucket", 0.2)], most: 100000 }));
    assert.ok(answer);
    if (answer.proven === null) {
      assert.ok(answer.worst && answer.worst.distance < 0.2);
      return;
    }
    // What was proven holds when it is asked again alone.
    assert.equal(answer.proven.coordinate, joint);
    const [again] = acceptStaged(AutoMovieKinematicsRigAsking.ask({ rig, relations: [apart("boom", "bucket", 0.2)], within: [answer.proven], most: 100000 }));
    assert.equal(again?.outcome.type, "met");
  });

  test("too few poses give no answer that sounds like one", (): void => {
    const rig: IAutoMovieResolvedRig = read(HORSE_TROTS_STAGING, "horse");
    const [first, second] = rig.ends;
    assert.ok(first && second);
    const [a, b] = [first, second].map((end) => rig.links[rig.sites[end.site]?.link ?? 0]?.id ?? "");
    const [answer] = acceptStaged(AutoMovieKinematicsRigAsking.ask({ rig, relations: [apart(a ?? "", b ?? "", 0.01)], most: 2 }));
    assert.notEqual(answer?.outcome.type, "met");
  });

  test("a door that is clear at both ends hits a post between them", (): void => {
    // The far corner is the only point that comes so near, so the least distance is `room`.
    const rig: IAutoMovieResolvedRig = admit(doorRig(0.01));
    const door: number = numberOf(rig, "door");
    const ask = (gap: number, within: readonly AutoMovieKinematicsRigAsking.IWithin[] = []): Answer => one(rig, apart("post", "door", gap, 0.0001), within);
    const clear: Answer = ask(0.0099);
    assert.equal(clear.outcome.type, "met");
    assert.equal(clear.worst, null);
    assert.deepEqual(clear.proven, { coordinate: door, range: { least: 0, most: 90 } });

    const hit: Answer = ask(0.011);
    near(missing(hit), 0.001, 0.0002);
    near(worstAt(rig, hit, "door"), DIAGONAL, 0.5);
    assert.deepEqual([hit.worst?.a, hit.worst?.b], ["post", "door"]);
    for (const end of [0, 90]) assert.equal(ask(0.011, [{ coordinate: door, range: { least: end, most: end } }]).outcome.type, "met");
  });

  test("a follower that comes back after two turns is followed for two turns", (): void => {
    // The hand is at -150 degrees only when the wheel is at -300, beyond one full turn of it.
    const angle: number = -150 * RADIAN;
    const rig: IAutoMovieResolvedRig = admit(rigOf(
      [link("stand", [ball("peg", 0.05, at(0.5 * Math.cos(angle), 0.5 * Math.sin(angle), 0))]), link("wheel", []), link("hand", [box("pointer", at(0.5, 0.02, 0.02), at(0.5, 0, 0))])],
      [joint("wheel", "stand", at(0, 0, 0), "turn", null), joint("hand", "stand", at(0, 0, 0), "turn", null)],
      [{ type: "sum", id: "gear", terms: [{ coordinate: { of: "hand-joint" }, factor: 1 }, { coordinate: { of: "wheel-joint" }, factor: -0.5 }], range: { least: 0, most: 0 } }],
    ));
    const answer: Answer = one(rig, apart("hand", "peg", 0));
    // The peg's middle lies on the pointer's own line, 2 cm below its face.
    near(missing(answer), 0.07, 0.003);
    near(worstAt(rig, answer, "hand"), -150, 1);
    near(worstAt(rig, answer, "wheel"), 2 * worstAt(rig, answer, "hand"), 0.05);
    // The same place is asked by a value of the hand that is one turn further.
    const further = (least: number, most: number): Answer => one(rig, apart("hand", "peg", 0), [{ coordinate: numberOf(rig, "hand"), range: { least, most } }]);
    near(worstAt(rig, further(200, 220), "hand"), 210, 1);
    assert.equal(further(230, 300).outcome.type, "met");
  });

  test("the proven range of a beam ends where its lower corner meets the ground", (): void => {
    const [half, thick, height]: readonly [number, number, number] = [1, 0.03, 0.4];
    const rig: IAutoMovieResolvedRig = admit(rigOf(
      [link("ground", [box("floor", at(3, 0.5, 1), at(0, -0.5, 0))]), link("beam", [box("plank", at(half, thick, 0.1), at(0, 0, 0))])],
      [joint("beam", "ground", at(0, height, 0), "turn", { least: -60, most: 60 })],
    ));
    const beam: number = numberOf(rig, "beam");
    const relation: IAutoMovieRigRelation = apart("beam", "ground", 0, 0.0005);
    // The corner stands at `height - half sin(q) - thick cos(q)`.
    const end: number = (Math.asin(height / Math.hypot(half, thick)) - Math.atan2(thick, half)) / RADIAN;
    const answer: Answer = one(rig, relation);
    assert.equal(answer.outcome.type, "nearest");
    assert.ok(answer.proven);
    assert.equal(answer.proven.coordinate, beam);
    near(answer.proven.range.most, end, 0.1);
    near(answer.proven.range.least, -end, 0.1);
    assert.equal(one(rig, relation, [answer.proven]).outcome.type, "met");
    assert.equal(one(rig, relation, [{ coordinate: beam, range: { least: 0, most: end + 1 } }]).outcome.type, "nearest");
  });

  test("two hinges are covered together and not one after another", (): void => {
    // At -30 and 30 degrees apart from each other the tip is lower. It is farthest with both straight.
    const wall = (gap: number): readonly [IAutoMovieResolvedRig, Answer] => {
      const rig: IAutoMovieResolvedRig = admit(rigOf(
        [link("post", [box("wall", at(0.1, 3, 3), at(0.5 + 0.4 + 0.05 + 0.02 + 0.1, 0, 0))]), link("upper", []), link("lower", [ball("tip", 0.05, at(0.4, 0, 0))])],
        [joint("upper", "post", at(0, 0, 0), "turn", { least: -60, most: 50 }), joint("lower", "upper", at(0.5, 0, 0), "turn", { least: -60, most: 70 })],
      ));
      return [rig, one(rig, apart("tip", "wall", gap, 0.0005))];
    };
    assert.equal(wall(0.02)[1].outcome.type, "met");
    assert.equal(wall(0.02)[1].proven, null);
    const [rig, answer]: readonly [IAutoMovieResolvedRig, Answer] = wall(0.025);
    near(missing(answer), 0.005, 0.001);
    // The tip leaves its farthest place with the square of the angles.
    near(worstAt(rig, answer, "upper"), 0, 5);
    near(worstAt(rig, answer, "lower"), 0, 8);
  });

  test("two halves that follow one leader never cross, as free ones would", (): void => {
    const halves = (coupled: boolean): IAutoMovieResolvedRig => admit(rigOf(
      [link("body", []), link("grip", []), link("left", [ball("left-tip", 0.01, at(0.3, 0, 0))]), link("right", [ball("right-tip", 0.01, at(0.3, 0, 0))])],
      [
        joint("grip", "body", at(0, 0, 0), "turn", { least: 0, most: 25 }),
        joint("left", "body", at(0, 0, 0), "turn", { least: -30, most: 30 }, 5),
        joint("right", "body", at(0, 0, 0), "turn", { least: -30, most: 30 }, -5),
      ],
      coupled ? [1, -1].map((side): IAutoMovieRigCoupling => ({
        type: "table", id: `table-${side}`, leader: { of: "grip-joint" }, follower: { of: side > 0 ? "left-joint" : "right-joint" },
        rows: [{ leader: 0, follower: 5 * side }, { leader: 25, follower: 30 * side }],
      })) : [],
    ));
    // Both tips stand `2 r sin(q)` apart, least at 5 degrees.
    const least: number = 2 * 0.3 * Math.sin(5 * RADIAN) - 0.02;
    const rig: IAutoMovieResolvedRig = halves(true);
    assert.equal(one(rig, apart("left", "right", least, 0.0005)).outcome.type, "met");
    const answer: Answer = one(rig, apart("left", "right", least + 0.005, 0.0005));
    near(missing(answer), 0.005, 0.001);
    near(worstAt(rig, answer, "grip"), 0, 0.2);
    assert.ok(answer.outcome.type === "nearest");
    assert.deepEqual(answer.outcome.against, [{ type: "limit", body: "asked", part: "grip-joint", field: "range", limit: { value: 0, unit: "deg" } }]);
    // Both tips can stand on the same place when nothing ties them.
    near(missing(one(halves(false), apart("left", "right", 0, 0.001))), 0.02, 0.003);
  });

  test("a latch takes no pose out of the question", (): void => {
    const [plain, latched]: readonly IAutoMovieRig[] = [false, true].map((locked): IAutoMovieRig => {
      const { links, joints }: IAutoMovieRig = doorRig(0.01);
      return rigOf(
        [...links, link("bolt", [])],
        [...joints!, joint("bolt", "door", at(0.7, 0, 0), "slide", { least: 0, most: 0.1 })],
        locked ? [{ type: "latch", id: "lock", locked: { of: "door-joint" }, by: { of: "bolt-joint" }, free: { least: 0.05, most: 0.1 } }] : [],
      );
    });
    for (const gap of [0.009, 0.012])
      assert.deepEqual(one(admit(latched!), apart("post", "door", gap)), one(admit(plain!), apart("post", "door", gap)));
  });

  /** A wheel that turns without an end, a slide, and a ball on the slide that comes toward a post. */
  function camRig(tie: Partial<Pick<IAutoMovieRigCoupling & { type: "table" }, "while" | "repeats">>): IAutoMovieResolvedRig {
    return admit(rigOf(
      [link("bed", [ball("post", 0.01, at(0.3, 0, 0))]), link("wheel", []), link("slide", [ball("head", 0.01, at(0, 0, 0))])],
      [joint("wheel", "bed", at(0, 0, 0), "turn", null), joint("slide", "bed", at(0, 0, 0), "slide", { least: 0, most: 0.2 })],
      [{ type: "table", id: "cam", leader: { of: "wheel-joint" }, follower: { of: "slide-joint" }, rows: [{ leader: 0, follower: 0 }, { leader: 540, follower: 0.1 }, { leader: 720, follower: 0 }], ...tie }],
    ));
  }

  test("a cam whose rows are two turns long is followed for two turns", (): void => {
    const rig: IAutoMovieResolvedRig = camRig({ repeats: true });
    // The slide is farthest at 540 degrees, which is the same place as -180 and as no other within one turn.
    const answer: Answer = one(rig, apart("slide", "bed", 0.185));
    near(missing(answer), 0.005, 0.001);
    near(worstAt(rig, answer, "wheel"), -180, 1);
    assert.equal(one(rig, apart("slide", "bed", 0.179)).outcome.type, "met");
  });

  test("a tie that binds for a while excludes no pose, and a miss names what it did not test", (): void => {
    const rig: IAutoMovieResolvedRig = camRig({ repeats: true, while: [{ coordinate: { of: "slide-joint" }, range: { least: 0, most: 0.05 } }] });
    assert.equal(one(rig, apart("slide", "bed", 0.079)).outcome.type, "met");
    const { outcome }: Answer = one(rig, apart("slide", "bed", 0.1));
    assert.ok(outcome.type === "undecided" && outcome.reason.includes("cam"));
  });

  test("a tray stays within its sleeve by the play across its slide", (): void => {
    const rig: IAutoMovieResolvedRig = admit(rigOf(
      [link("sleeve", [box("room", at(0.3, 0.05, 0.1), at(0, 0, 0))]), link("tray", [box("drawer", at(0.1, 0.048, 0.097), at(0, 0, 0))])],
      [joint("tray", "sleeve", at(0, 0, 0), "slide", { least: -0.15, most: 0.15 })],
    ));
    const inside = (gap: number): Answer => one(rig, { type: "inside", id: "tray", group: ["tray"], volume: ["sleeve"], gap, tolerance: 0.0001 });
    assert.equal(inside(0.002).outcome.type, "met");
    near(missing(inside(0.003)), 0.001, 0.0002);
  });

  test("a pad lies wholly on its face until its edge passes the other edge", (): void => {
    const outline = (x: number, z: number): readonly { readonly x: number; readonly z: number }[] => [{ x: -x, z: -z }, { x, z: -z }, { x, z }, { x: -x, z }];
    const patch = (id: string, on: string, x: number, z: number, y: number): IAutoMovieRigSite => ({
      id, on: { type: "link", id: on, frame: { position: at(0, y, 0), rotation: still } }, surface: { type: "patch", outline: outline(x, z) },
    });
    const rig = (height: number): IAutoMovieResolvedRig => admit(rigOf(
      [link("bench", []), link("pad", [])],
      [joint("pad", "bench", at(0, 0.5, 0), "slide", { least: -0.3, most: 0.3 })],
      [],
      [patch("face", "bench", 0.25, 0.1, 0.5), patch("sole", "pad", 0.05, 0.06, height)],
    ));
    const covered: IAutoMovieRigRelation = { type: "covered", id: "sole-face", of: "sole", on: "face", tolerance: 0.001 };
    const answer: Answer = one(rig(0), covered);
    // The pad may go by half of the difference of both lengths, and goes 10 cm further.
    near(missing(answer), 0.1, 0.002);
    assert.ok(answer.proven);
    near(answer.proven.range.most, 0.2, 0.0015);
    near(answer.proven.range.least, -0.2, 0.0015);
    assert.equal(one(rig(0), covered, [answer.proven]).outcome.type, "met");
    // A pad that floats lies on nothing.
    near(missing(one(rig(0.01), covered, [{ coordinate: 0, range: { least: -0.1, most: 0.1 } }])), 0.01, 0.002);
  });

  test("a site without an outline is named instead of tested", (): void => {
    const rig: IAutoMovieResolvedRig = admit(crankRig(true, { least: 0.05, most: 0.2 }));
    const { outcome } = one(rig, { type: "covered", id: "end", of: "rod-end", on: "rod-end", tolerance: 0.001 });
    assert.ok(outcome.type === "untested" && outcome.missing.includes("rod-end"));
    // A link without a solid has no distance.
    assert.equal(one(rig, apart("crank", "head", 0)).outcome.type, "untested");
  });

  test("a slider that a crank drives keeps what the loop leaves it", (): void => {
    // `x = r cos(c) + sqrt(l² - r² sin²(c))` is least at half a turn, where it is `l - r`.
    const slide: IAutoMovieRigRange = { least: 0.07, most: 0.2 };
    const least: number = 0.15 - 0.05 - 0.02;
    const relation: IAutoMovieRigRelation = apart("head", "axle", least - 0.01, 0.002);
    const joined: IAutoMovieResolvedRig = admit(crankRig(true, slide));
    assert.equal(one(joined, relation, [{ coordinate: numberOf(joined, "crank"), range: { least: 150, most: 210 } }]).outcome.type, "met");
    // Without the loop the slide alone decides, and it reaches further in.
    near(missing(one(admit(crankRig(false, slide)), relation)), 0.02, 0.004);
  });

  test("a slide on a crank comes as near to its axle as the rod is longer than the crank", (): void => {
    // The slide counts from its farthest place, 20 cm from the axle, and comes back to 10 cm.
    const plain: IAutoMovieResolvedRig = admit(rigOf(
      [link("bed", [ball("axle", 0.01, at(0, 0, 0))]), link("crank", []), link("slider", [ball("head", 0.01, at(0, 0, 0))])],
      [joint("crank", "bed", at(0, 0, 0), "turn", null), joint("slider", "bed", at(0.2, 0, 0), "slide", null)],
    ));
    const rig: IAutoMovieResolvedRig = coupled(plain, [{ type: "rod", leader: numberOf(plain, "crank"), follower: numberOf(plain, "slider"), crank: 0.05, rod: 0.15, offset: 0, dead: 0 }]);
    assert.equal(one(rig, apart("bed", "slider", 0.078)).outcome.type, "met");
    const answer: Answer = one(rig, apart("bed", "slider", 0.085));
    near(missing(answer), 0.005, 0.001);
    near(sliderAt(worstAt(rig, answer, "crank")), 0.2 + worstAt(rig, answer, "slider"), 1e-9);
  });

  test("a slide that follows how far a ball swings goes as far as the border of the ball lets it", (): void => {
    const plain: IAutoMovieResolvedRig = admit(rigOf(
      [link("base", [ball("post", 0.01, at(0, 0, 0))]), link("arm", []), link("foot", [ball("toe", 0.01, at(0, 0, 0))])],
      [hitch(45), joint("foot", "base", at(0.3, 0, 0), "slide", null)],
    ));
    // Both parts of the swing at their bounds would be more than 45 degrees.
    const rig: IAutoMovieResolvedRig = coupled(plain, [{ type: "swing", ball: numberOf(plain, "arm"), from: at(1, 0, 0), follower: numberOf(plain, "foot"), rows: Float64Array.of(0, 0, 90, -0.09) }]);
    assert.equal(one(rig, apart("base", "foot", 0.233)).outcome.type, "met");
    near(missing(one(rig, apart("base", "foot", 0.24))), 0.005, 0.001);
  });

  test("an arm on a ball with a measured border reaches no place beyond it", (): void => {
    const [radius, turn] = [0.5, (degrees: number) => at(Math.cos(degrees * RADIAN), Math.sin(degrees * RADIAN), 0)] as const;
    // The border is a cone of 30 degrees about a direction 20 degrees beside the rest, and the post lies 50 degrees from that direction.
    const { x, y, z } = turn(-30);
    const bordered = (border?: IAutoMovieRigJointBall.IBorder): IAutoMovieResolvedRig => {
      const plain: IAutoMovieResolvedRig = admit(rigOf(
        [link("base", [ball("post", 0.02, at(radius * x, radius * y, radius * z))]), link("arm", [ball("tip", 0.02, at(radius, 0, 0))])],
        [hitch(60)],
      ));
      return { ...plain, rig: { ...plain.rig, joints: [hitch(60, border)] } };
    };
    const rig: IAutoMovieResolvedRig = bordered({ pole: turn(20), from: at(0, 0, 1), rows: [{ at: 0, most: 30 }, { at: 200, most: 30 }] });
    const room: number = 2 * radius * Math.sin(10 * RADIAN) - 0.04;
    assert.equal(one(rig, apart("base", "arm", room - 0.004, 0.002)).outcome.type, "met");
    near(missing(one(rig, apart("base", "arm", room + 0.006, 0.002))), 0.006, 0.002);
    // By its ellipse alone the arm would reach the post.
    assert.notEqual(one(bordered(), apart("base", "arm", room - 0.004, 0.002)).outcome.type, "met");
  });

  test("a loop that no value closes is impossible and never met", (): void => {
    // The slider ends 6 cm before the nearest place that the rod can reach.
    const rig: IAutoMovieResolvedRig = admit(crankRig(true, { least: 0, most: 0.04 }));
    const { outcome, proven } = one(rig, apart("head", "axle", 0.1, 0.002));
    assert.equal(proven, null);
    assert.ok(outcome.type === "impossible");
    assert.deepEqual(outcome.against.map((each) => each.type === "limit" && each.part), ["pin"]);
  });

  test("a loop that misses by less than a proof tells is not called met", (): void => {
    // A loop counts as closed within a tenth of the tolerance, 0.2 mm. A slider that ends 0.1 mm before the nearest place of the rod is within it.
    const ending = (short: number): Answer => one(admit(crankRig(true, { least: 0, most: 0.1 - short })), apart("head", "axle", 0.07, 0.002));
    assert.equal(ending(0.0001).outcome.type, "met");
    // One that ends 0.22 mm before it is not, and the parts are told to 1 mm.
    const { outcome } = ending(0.00022);
    assert.ok(outcome.type === "undecided");
    assert.equal(outcome.termination, "missingEvidence");
    assert.match(outcome.reason, /No admitted pose/);
  });

  test("a gap that a crank drive misses is shown by a pose that closes the drive", (): void => {
    const slide: IAutoMovieRigRange = { least: 0.07, most: 0.2 };
    const least: number = 0.15 - 0.05 - 0.02;
    // Held about both axes across the pin, or free about them, the drive is the same.
    for (const hold of [{ turnZ: { type: "open" } }, undefined] as const) {
      const rig: IAutoMovieResolvedRig = admit(crankRig(true, slide, hold));
      const answer: Answer = one(rig, apart("head", "axle", least + 0.005, 0.001));
      near(missing(answer), 0.005, 0.0015);
      const crank: number = worstAt(rig, answer, "crank");
      near(Math.cos(crank * RADIAN), -1, 0.05);
      near(worstAt(rig, answer, "slider"), sliderAt(crank), 0.001);
    }
  });

  test("a loop that holds a turn keeps a platform level, or within its range", (): void => {
    const relation = (gap: number): IAutoMovieRigRelation => apart("tip", "peg", gap, 0.001);
    // A level platform carries the ball no nearer than the arm does when it lies down.
    const level: IAutoMovieResolvedRig = platformRig({ type: "held", value: 0 });
    assert.equal(one(level, relation(0.078)).outcome.type, "met");
    near(missing(one(level, relation(0.085))), 0.005, 0.0015);
    // Turned by up to 10 degrees it lowers the ball on a circle of 10 cm.
    const [across, down]: readonly [number, number] = [0.1 - 0.1 * Math.cos(10 * RADIAN), 0.1 - 0.1 * Math.sin(10 * RADIAN)];
    near(missing(one(platformRig({ type: "bounded", least: -10, most: 10 }), relation(0.07))), 0.07 - (Math.hypot(across, down) - 0.02), 0.002);
    // Without the loop the ball reaches the circle's nearest point to the peg.
    near(missing(one(platformRig(null), relation(0.07))), 0.07 - (0.1 * Math.SQRT2 - 0.1 - 0.02), 0.002);
  });

  test("a linkage whose longest bar outreaches the three others is impossible", (): void => {
    const end = (id: string): IAutoMovieRigSite => siteOn(`${id}-end`, id, at(0.1, 0, 0), { type: "point" });
    const rig: IAutoMovieResolvedRig = admit(rigOf(
      [link("ground", []), link("crank", []), link("coupler", [ball("one", 0.01, at(0, 0, 0))]), link("rocker", [ball("two", 0.01, at(0, 0, 0))])],
      [
        joint("crank", "ground", at(0, 0, 0), "turn", null),
        joint("coupler", "crank", at(0.1, 0, 0), "turn", null),
        joint("rocker", "ground", at(0.5, 0, 0), "turn", null),
      ],
      [{ type: "loop", id: "pin", a: "coupler-end", b: "rocker-end", hold: { turnZ: { type: "open" } } }],
      [end("coupler"), end("rocker")],
    ));
    assert.equal(one(rig, apart("coupler", "rocker", 0.01)).outcome.type, "impossible");
  });

  test("a grip lies on its bar while both of its ends do", (): void => {
    const [half, radius, grip]: readonly [number, number, number] = [0.3, 0.015, 0.05];
    const below: IAutoMovieRigSurface = bar([at(-half, 0, 0), at(half, 0, 0)], radius);
    const above = (thick: number): IAutoMovieRigSurface => bar([at(-grip, 0, 0), at(grip, 0, 0)], thick);
    // It touches from outside, or it is the same round surface.
    for (const [thick, height] of [[0.01, radius + 0.01], [radius, 0]] as const) {
      const rig: IAutoMovieResolvedRig = slideRig(0.4, below, above(thick), height);
      const answer: Answer = one(rig, COVERED);
      near(missing(answer), 0.4 + grip - half, 0.002);
      assert.ok(answer.proven);
      near(answer.proven.range.most, half - grip, 0.0015);
      near(answer.proven.range.least, grip - half, 0.0015);
      assert.equal(one(rig, COVERED, [answer.proven]).outcome.type, "met");
    }
    const within = [{ coordinate: 0, range: { least: -0.1, most: 0.1 } }];
    near(missing(one(slideRig(0.4, below, above(0.01), radius + 0.02), COVERED, within)), 0.01, 0.002);
    // A thinner one in the middle of the bar touches nothing.
    near(missing(one(slideRig(0.4, below, above(0.01), 0), COVERED, within)), 0.005, 0.002);
  });

  test("a grip follows a bent bar around its corner", (): void => {
    const corner = (length: number): IAutoMovieVector3[] => [at(0.2 - length, 0, 0.2), at(0.2, 0, 0.2), at(0.2, 0, 0.2 - length)];
    const ring: IAutoMovieRigSurface = bar([...corner(0.4), at(-0.2, 0, -0.2)], 0.015, true);
    const rig: IAutoMovieResolvedRig = slideRig(0.03, ring, bar(corner(0.1), 0.015), 0);
    assert.equal(one(rig, COVERED, [{ coordinate: 0, range: { least: 0, most: 0 } }]).outcome.type, "met");
    // One arm stays on its side of the ring and the other leaves its own.
    near(missing(one(rig, COVERED)), 0.03, 0.002);
  });

  test("a pad lies on one face of a solid, whichever solid it is", (): void => {
    const surface: IAutoMovieRigSurface = { type: "solid", solid: "block" };
    const transform = { position: at(0, 0, 0), rotation: still };
    const corners: IAutoMovieVector3[] = [-0.25, 0.25].flatMap((x) => [-0.05, 0.05].flatMap((y) => [-0.1, 0.1].map((z) => at(x, y, z))));
    const blocks: readonly IAutoMovieRigSolid[] = [box("block", at(0.25, 0.05, 0.1), at(0, 0, 0)), { kind: "hull", id: "block", material: "any", points: corners, transform }];
    for (const block of blocks) {
      const answer: Answer = one(slideRig(0.3, surface, rectangle(0.05, 0.06), 0.05, 0, [block]), COVERED);
      near(missing(answer), 0.1, 0.002);
      assert.ok(answer.proven);
      near(answer.proven.range.most, 0.2, 0.0015);
    }
    // A disc bears a line while its farther end is no farther from the middle than the edge.
    const drum: IAutoMovieRigSolid = { kind: "cylinder", id: "block", material: "any", radius: 0.2, halfLength: 0.05, transform };
    const disc: Answer = one(slideRig(0.3, surface, bar([at(-0.05, 0, 0), at(0.05, 0, 0)], 0.01), 0.06, 0, [drum]), COVERED);
    // At the end of its way the round side is the nearer one: 14 cm beside it and 1 cm above.
    near(missing(disc), Math.hypot(0.14, 0.01), 0.002);
    assert.ok(disc.proven);
    near(disc.proven.range.most, 0.15, 0.0015);
  });

  test("a pad over a notch is missed by half of the notch's width", (): void => {
    const notched: IAutoMovieRigSurface = {
      type: "patch",
      outline: [{ x: -0.3, z: -0.2 }, { x: 0.3, z: -0.2 }, { x: 0.3, z: 0.2 }, { x: 0.05, z: 0.2 }, { x: 0.05, z: 0 }, { x: -0.05, z: 0 }, { x: -0.05, z: 0.2 }, { x: -0.3, z: 0.2 }],
    };
    const ask = (aside: number, least: number, most: number): Answer => one(slideRig(0.2, notched, rectangle(0.1, 0.05), 0, aside), COVERED, [{ coordinate: 0, range: { least, most } }]);
    near(missing(ask(0.1, 0, 0)), 0.05, 0.001);
    // Both feet of the pad beside the notch, and all of it before the notch.
    assert.equal(ask(0.1, 0.155, 0.195).outcome.type, "met");
    assert.equal(ask(-0.1, -0.1, 0.1).outcome.type, "met");
  });

  test("a drawn surface that stands out of its solid takes from the distance", (): void => {
    const rig: IAutoMovieResolvedRig = admit(rigOf(
      [link("one", [ball("first", 0.1, at(0, 0, 0))], 0.01), link("two", [ball("second", 0.1, at(0, 0, 0))], 0.02)],
      [joint("two", "one", at(0.3, 0, 0), "turn", { least: 20, most: 20 }, 20)],
    ));
    const answer: Answer = one(rig, apart("one", "two", 0.08), [], 1);
    // Nothing moves them, so no value of a joint helps.
    assert.ok(answer.outcome.type === "impossible");
    near(answer.outcome.remains.value, 0.01, 0.001);
    near(answer.worst!.distance, 0.07, 0.001);
    assert.equal(one(rig, apart("one", "two", 0.07), [], 1).outcome.type, "met");
  });

  test("more joints than a proof can cover are named", (): void => {
    const names: readonly string[] = Array.from({ length: 7 }, (_, index) => `part-${index}`);
    const rig: IAutoMovieResolvedRig = admit(rigOf(
      [link("root", [ball("start", 0.1, at(0, 0, 0))]), ...names.map((name) => link(name, [ball(`${name}-ball`, 0.1, at(0, 0, 0))]))],
      names.map((name, index) => joint(name, index === 0 ? "root" : names[index - 1]!, at(0.3, 0, 0), "turn", { least: -90, most: 90 })),
    ));
    const { outcome } = one(rig, apart("root", "part-6", 0));
    assert.ok(outcome.type === "undecided" && names.every((name) => outcome.reason.includes(`"${name}-joint"`)));
  });

  test("neither names nor size nor order change an answer", (): void => {
    const plain: IAutoMovieResolvedRig = admit(doorRig(0.01));
    const answer: Answer = one(plain, apart("post", "door", 0.012));
    const renamed: Answer = one(admit(doorRig(0.01, 1, (name) => `q${name.length}${name[0]!}`)), apart("q4p", "q4d", 0.012));
    assert.deepEqual(renamed.worst?.at, answer.worst?.at);
    assert.equal(missing(renamed), missing(answer));
    assert.deepEqual(renamed.proven, answer.proven);
    for (const scale of [1 / 64, 64]) {
      const scaled: Answer = one(admit(doorRig(0.01, scale)), apart("post", "door", 0.012 * scale, 0.001 * scale));
      near(missing(scaled) / scale, missing(answer), 0.001);
      near(worstAt(plain, scaled, "door"), worstAt(plain, answer, "door"), 0.05);
    }
    const relations: readonly IAutoMovieRigRelation[] = [apart("post", "door", 0.012), apart("post", "leaf", 0.005)];
    const ask = (asked: readonly IAutoMovieRigRelation[]): readonly Answer[] => acceptStaged(AutoMovieKinematicsRigAsking.ask({ rig: plain, relations: asked, most: 10000 }));
    assert.deepEqual([...ask([...relations].reverse())].reverse(), ask(relations));
    // Without a request the relations of the rig itself are asked.
    assert.deepEqual(acceptStaged(AutoMovieKinematicsRigAsking.ask({ rig: admit({ ...doorRig(0.01), relations }), most: 10000 })), ask(relations));
  });

  test("everything that cannot be taken as it is asked is named at once, and every relation has an answer", (): void => {
    const rig: IAutoMovieResolvedRig = admit(doorRig(0.01));
    const answer = AutoMovieKinematicsRigAsking.ask({
      rig, most: 0, within: [{ coordinate: 9, range: { least: 0, most: 1 } }, { coordinate: 0, range: { least: 100, most: 120 } }],
      relations: [apart("gone", "door", 0), apart("post", "lost", Infinity, 0), apart("post", "door", 1)],
    });
    // A door that shall stand beyond its end stands at its end, which leaves one pose.
    assert.deepEqual(answer.value.map(({ relation, outcome }) => [relation, outcome.type]), [["gone-door", "untested"], ["post-lost", "untested"], ["post-door", "nearest"]]);
    assert.equal(worstAt(rig, answer.value[2]!, "door"), 90);
    assert.deepEqual(refuseStaged(answer).map(({ kind, segments }) => [kind, segments.join(".")]), [
      ["range", "most"],
      ["reference", "within.0.coordinate"],
      ["range", "within.1.range"],
      ["reference", "relations.0.a.0"],
      ["range", "relations.1.tolerance"],
      ["range", "relations.1.gap"],
      ["reference", "relations.1.b.0"],
    ]);
  });

  test("a relation that cannot be asked leaves the others as they are without it", (): void => {
    const rig: IAutoMovieResolvedRig = admit(doorRig(0.01));
    const sound: readonly IAutoMovieRigRelation[] = [apart("post", "door", 0.009), apart("post", "leaf", 0.012)];
    const alone: readonly Answer[] = acceptStaged(AutoMovieKinematicsRigAsking.ask({ rig, relations: sound, most: 10000 }));
    const broken: readonly (readonly [IAutoMovieRigRelation, string, string])[] = [
      [apart("post", "lost", 0), "reference", "lost"],
      [{ type: "apart", id: "bare", a: [], b: ["door"], gap: 0, tolerance: 0.001 }, "missing", "a"],
      [apart("post", "door", 0, 0), "range", "above 0"],
      [apart("post", "door", NaN), "range", "gap"],
      [{ type: "covered", id: "gone", of: "gone", on: "gone", tolerance: 0.001 }, "reference", "gone"],
    ];
    for (const [relation, kind, word] of broken) {
      const answer = AutoMovieKinematicsRigAsking.ask({ rig, relations: [sound[0]!, relation, sound[1]!], most: 10000 });
      assert.ok(refuseStaged(answer).every((one) => one.kind === kind && one.segments[1] === 1), kind);
      const [first, { outcome, worst, proven }, last] = answer.value as [Answer, Answer, Answer];
      assert.deepEqual([first, last], alone);
      assert.ok(outcome.type === "untested" && outcome.missing.includes(word), word);
      assert.deepEqual([worst, proven], [null, null]);
    }
  });

  test("a surface that is none is named at the relation that needs it", (): void => {
    const rig: IAutoMovieResolvedRig = admit(doorRig(0.01));
    // Its only triangle names a corner that is not there.
    const torn = { kind: "mesh", positions: new Float64Array(9), indices: Uint32Array.of(0, 1, 7), closed: false, transform: { position: at(0, 0, 0), rotation: still } } as const;
    const links = rig.rig.links.map((one) => (one.id === "frame" ? { ...one, solids: one.solids.map(({ id, material }) => ({ ...torn, id, material })) } : one));
    const answer = AutoMovieKinematicsRigAsking.ask({
      rig: { ...rig, rig: { ...rig.rig, links } }, most: 100, relations: [apart("leaf", "lost", 0), apart("post", "door", 0.012)],
    });
    assert.deepEqual(refuseStaged(answer).map(({ kind, segments }) => [kind, segments.join(".")]), [["reference", "relations.0.b.0"], ["range", "relations.1"]]);
    assert.deepEqual(answer.value.map(({ outcome }) => outcome.type), ["untested", "untested"]);
  });

  test("a range that the joint does not have is asked at the nearest one", (): void => {
    const rig: IAutoMovieResolvedRig = admit(doorRig(0.01));
    const door: number = numberOf(rig, "door");
    const ask = (least: number, most: number) =>
      AutoMovieKinematicsRigAsking.ask({ rig, relations: [apart("post", "door", 1)], within: [{ coordinate: door, range: { least, most } }], most: 10000 });
    for (const [least, most, end] of [[-20, -10, 0], [95, 120, 90]] as const) {
      const answer = ask(least, most);
      assert.deepEqual(refuseStaged(answer).map(({ kind }) => kind), ["range"]);
      assert.deepEqual(answer.value, acceptStaged(ask(end, end)));
    }
    // One whose ends are exchanged names no value, so all of them are asked.
    assert.deepEqual(ask(60, 30).value, acceptStaged(ask(0, 90)));
  });

  test("a slide without an end leaves its relations untested, and is answered in a range", (): void => {
    const rig: IAutoMovieResolvedRig = admit(rigOf(
      [link("rail", [ball("stop", 0.1, at(0, 0, 0))]), link("cart", [ball("load", 0.1, at(0, 0, 0))])],
      [joint("cart", "rail", at(1, 0, 0), "slide", null)],
    ));
    const answer = AutoMovieKinematicsRigAsking.ask({ rig, relations: [apart("rail", "cart", 0), apart("stop", "load", 0)], most: 100 });
    assert.ok(answer.value.length === 2 && answer.value.every(({ outcome }) => outcome.type === "untested" && outcome.missing.includes("cart-joint")));
    const [finding, ...others] = refuseStaged(answer);
    assert.equal(others.length, 0);
    assert.ok(finding?.kind === "missing" && finding.value === "cart-joint");
    assert.equal(one(rig, apart("rail", "cart", 0.2), [{ coordinate: 0, range: { least: -0.5, most: 4 } }]).outcome.type, "met");
  });
});
