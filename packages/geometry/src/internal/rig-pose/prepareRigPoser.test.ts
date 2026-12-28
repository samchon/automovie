import type {
  IAutoMovieRig,
  IAutoMovieRigAxis,
  IAutoMovieRigidTransform,
  IAutoMovieRigJoint,
  IAutoMovieRigJointMotion,
  IAutoMovieRigPose,
  IAutoMovieSkinRig,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { prepareAxisAngle } from "../rotation/quaternion";
import { prepareJointTransforms } from "../skinning/prepareJointTransforms";
import type { IPosedRig } from "./IPosedRig";
import type { IRigPoser } from "./IRigPoser";
import { checkRigPose } from "./checkRigPose";
import { linkBones } from "./linkBones";
import { linkPlace } from "./linkPlace";
import { prepareRigPoser } from "./prepareRigPoser";
import { prepareShapeWeights } from "./prepareShapeWeights";
import { settleRigValues } from "./settleRigValues";

const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

const at = (x: number, y: number, z: number): IAutoMovieRigidTransform => ({
  position: { x, y, z },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
});

const axis = (id: string, direction: IAutoMovieVector3, more: Partial<IAutoMovieRigAxis> = {}): IAutoMovieRigAxis => ({
  id, motion: "turn", direction, range: null, rest: 0, ...more,
});

const axes = (...all: readonly IAutoMovieRigAxis[]): IAutoMovieRigJointMotion => ({ type: "axes", axes: all });

/** Links in a row, each joint named by its child, one unit along X from its parent. */
function rowOf(
  motions: Readonly<Record<string, IAutoMovieRigJointMotion>>,
  more: Partial<IAutoMovieRig> = {},
): IAutoMovieRig {
  const ids: readonly string[] = ["ground", ...Object.keys(motions)];
  const joints: readonly IAutoMovieRigJoint[] = Object.entries(motions).map(([id, motion], index) => ({
    id: `to-${id}`, parent: ids[index]!, child: id, frame: at(1, 0, 0), motion,
  }));
  return {
    type: "rig", id: "row",
    links: ids.map((id) => ({ id, mass: null, solids: [] })), joints, ...more,
  };
}

const poserOf = (rig: IAutoMovieRig, more: Partial<IAutoMovieSkinRig> = {}): ReturnType<typeof prepareRigPoser> =>
  prepareRigPoser({ rig, root: at(0, 0, 0), ...more });

const ask = (...values: readonly (readonly [of: string, value: number, axis?: string])[]): IAutoMovieRigPose => ({
  root: null,
  values: values.map(([of, value, name]) => ({ coordinate: { of, ...(name !== undefined && { axis: name }) }, value })),
});

const near = (actual: number, expected: number): void =>
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} is not ${expected}`);

const placeOf = ({ rig }: IRigPoser, { frames }: IPosedRig, id: string): IAutoMovieVector3 =>
  linkPlace(frames, rig.links.findIndex((one) => one.id === id));

const nearPlace = (actual: IAutoMovieVector3, x: number, y: number, z: number): void => {
  near(actual.x, x);
  near(actual.y, y);
  near(actual.z, z);
};

describe("A pose of any rig", (): void => {
  test("an inspection preserves the request and every independent placement with or without held links", (): void => {
    const poser = poserOf(rowOf({
      pivot: axes(axis("angle", Z, { range: { least: -30, most: 60 } })),
      pointer: axes(axis("angle", X)),
    }));
    const root = { position: { x: 3, y: 5, z: 1 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
    const request = { ...ask(["to-pivot", 80], ["missing", 1], ["to-pointer", -75]), root };
    const held = new Map([["pivot", at(12, 11, 4)]]);
    const direct = poser.pose(request);
    const fixed = poser.pose(request, held);
    const inspection = poser.inspect(request);
    assert.deepEqual(inspection.faults, checkRigPose(poser.rig, request));
    assert.deepEqual(inspection.values, direct.values);
    assert.notDeepEqual(direct.frames, fixed.frames);
    root.position.x = 100;
    root.rotation.w = -1;
    const first = inspection.place(held);
    assert.deepEqual(first, fixed);
    first.values.fill(0);
    first.frames.fill(0);
    assert.deepEqual(inspection.place(), direct);
    assert.deepEqual(inspection.place(held), fixed);
  });

  test("reading names and axes remain independent even with an embedded separator", (): void => {
    const readings = [
      { id: "frame", joint: "to-first", axes: [axis("arm\0bend", X)] },
      { id: "frame\0arm", joint: "to-second", axes: [axis("bend", Y)] },
    ];
    const rig = rowOf({ first: axes(axis("pitch", X)), second: axes(axis("yaw", Y)) });
    for (const order of [readings, readings.slice().reverse()]) {
      const poser = poserOf(rig, { readings: order });
      const posed = poser.pose(ask(["to-first", 35], ["to-second", -20]));
      const implicit = readings.map(({ id }) => poser.valueOf({ of: id })!(posed));
      near(implicit[0]!, 35);
      near(implicit[1]!, -20);
      assert.deepEqual(
        readings.map(({ id, axes }) => poser.valueOf({ of: id, axis: axes[0]!.id })!(posed)),
        implicit,
      );
    }
  });

  test("a closed follower chain remains coupled until a declared value breaks it", (): void => {
    const rig = rowOf({ cat: axes(axis("bend", Z)), dog: axes(axis("turn", X)), dial: axes(axis("spin", Y)) }, {
      couplings: [
        { type: "table", id: "forward", leader: { of: "to-cat" }, follower: { of: "to-dog" },
          rows: [{ leader: 0, follower: 0 }, { leader: 45, follower: 90 }] },
        { type: "table", id: "back", leader: { of: "to-dog" }, follower: { of: "to-cat" },
          rows: [{ leader: 0, follower: 0 }, { leader: 90, follower: 45 }] },
        { type: "table", id: "read", leader: { of: "to-dog" }, follower: { of: "to-dial" },
          rows: [{ leader: 0, follower: 0 }, { leader: 90, follower: 30 }] },
      ],
    });
    for (const couplings of [rig.couplings!, rig.couplings!.slice().reverse()]) {
      const poser = poserOf({ ...rig, couplings });
      for (const input of [ask(["to-cat", 45]), ask(["to-dog", 90]), ask(), ask(["to-cat", 45])]) {
        const placed = poser.pose(input);
        assert.deepEqual([...placed.values], input.values.length ? [45, 90, 30] : [0, 0, 0]);
        assert.deepEqual(checkRigPose(poser.rig, input), []);
      }
    }
  });

  for (const [name, count] of [["stage", 3], ["assembly.node", 32]] as const)
    test(`an ordered acyclic run reads each active table once in either declaration order for ${name}`, (): void => {
      const ids = Array.from({ length: count + 1 }, (_, i) => `${name}.${i}`);
      const tables = ids.slice(1).map((id, i) => ({
        type: "table" as const, id: `carry.${i}`,
        leader: { of: `to-${ids[i]}` }, follower: { of: `to-${id}` },
        rows: [{ leader: 0, follower: 0 }, { leader: 64, follower: 64 }],
      }));
      const observed: number[] = [];
      for (const ordered of [tables, tables.slice().reverse()]) {
        const { rig } = poserOf(rowOf(
          Object.fromEntries(ids.map((id) => [id, axes(axis("spin", Z))])),
          { couplings: ordered },
        ));
        let visits = 0;
        const counted = { ...rig, couplings: rig.couplings.map((law) => {
          assert.equal(law.type, "table");
          return { ...law, get rows() { ++visits; return law.rows; } };
        }) };
        for (const override of [false, true]) {
          const pose = override
            ? ask([`to-${ids[0]}`, 32], [`to-${ids[1]}`, 16])
            : ask([`to-${ids[0]}`, 32]);
          const before = visits;
          const taken = settleRigValues(counted, pose);
          observed.push(visits - before);
          assert.deepEqual([...taken], [32, ...new Array<number>(count).fill(override ? 16 : 32)]);
        }
      }
      assert.deepEqual(observed, [count, count - 1, count, count - 1]);
    });

  for (const [id, length] of [["dial", 1], ["frame.head", 9]] as const)
    test(`the driven targets share one angle decomposition per reading of ${id}`, (): void => {
      const meter = `${id}.turns`;
      const joint = `to-${id}`;
      const turns = [axis("up", X), axis("out", Y), axis("roll", Z)];
      const rig = rowOf({
        [id]: axes(...turns),
        ...Object.fromEntries(Array.from({ length }, (_, i) => [`link${i}`, axes()])),
      }, { channels: [{ id: "gate", unit: "share", range: null, rest: 0 }] });
      let decompositions = 0;
      const poser = poserOf(rig, { readings: [{
        id: meter, joint,
        axes: [{ ...turns[0]!, get direction() { ++decompositions; return X; } }, ...turns.slice(1)],
      }] });
      const plain = poserOf(rig, { readings: [{ id: meter, joint, axes: turns }] });
      const gate = {
        coordinate: { of: "gate" },
        curve: { points: [{ source: 0, output: 0 }, { source: 1, output: 1 }] },
      };
      const selected = ["up", "out", "roll", "up"];
      const targets = selected.map((name, i) => ({
        name: String(i), weight: { factors: [gate, {
          coordinate: { of: meter, axis: name },
          curve: { points: [{ source: -90, output: -1 }, { source: 90, output: 1 }] },
        }] },
      }));
      const weigh = prepareShapeWeights(targets, poser);
      const independent = targets.map((target) => prepareShapeWeights([target], plain));
      const work: number[] = [];
      for (const [angle, active] of [[40, 1], [15, 0], [-35, 0.5], [40, 1], [-35, 0.5]] as const) {
        const input = ask([joint, angle, "up"], [joint, angle / 2, "out"], [joint, -angle, "roll"], ["gate", active]);
        const posed = poser.pose(input);
        const before = decompositions;
        const weights = weigh(posed);
        work.push(decompositions - before);
        assert.deepEqual(weights, independent.map((read) => read(plain.pose(input))[0]));
        assert.equal(weights[0], weights[3]);
        if (!active) assert.deepEqual(weights, [0, 0, 0, 0]);
      }
      assert.deepEqual(work, [1, 0, 1, 1, 1]);
    });

  test("a slider, a wheel without limits, a hinge and a ball take one form of pose", (): void => {
    const poser: IRigPoser = poserOf(
      rowOf({
        carriage: axes(axis("rail", Y, { motion: "slide", range: { least: 0, most: 2 } })),
        wheel: axes(axis("roll", Z)),
        flap: axes(axis("open", Z, { range: { least: 0, most: 90 } })),
        knob: {
          type: "ball", axis: X, side: Y,
          x: { range: { least: -60, most: 60 }, rest: 0 }, y: { range: { least: -60, most: 60 }, rest: 0 }, twist: { range: null, rest: 0 },
        },
        tip: axes(),
      }),
    );
    const posed: IPosedRig = poser.pose(
      ask(["to-carriage", 1.5], ["to-wheel", 720], ["to-flap", 90], ["to-knob", 30, "x"]),
    );
    nearPlace(placeOf(poser, posed, "carriage"), 1, 1.5, 0);
    nearPlace(placeOf(poser, posed, "flap"), 3, 1.5, 0);
    nearPlace(placeOf(poser, posed, "knob"), 3, 2.5, 0);
    // The swing by 30 degrees about Y takes the X axis of the knob toward -Z.
    nearPlace(placeOf(poser, posed, "tip"), 3, 2.5 + Math.sqrt(3) / 2, -0.5);
  });

  test("a value above its limit is cut and told with the limit and the unit, and so is a name that is none", (): void => {
    const { rig } = poserOf(rowOf({ carriage: axes(axis("rail", Y, { motion: "slide", range: { least: 0, most: 2 } })) }));
    assert.deepEqual(checkRigPose(rig, ask(["to-carriage", 3], ["door", 1])), [
      { reason: "range", coordinate: { of: "to-carriage" }, value: 3, taken: 2, least: 0, most: 2, unit: "m" },
      { reason: "name", coordinate: { of: "door" }, value: 1, taken: null, least: null, most: null, unit: null },
    ]);
  });

  test("of two values for one coordinate the last one counts, and nothing is told of the first", (): void => {
    const poser: IRigPoser = poserOf(rowOf({ door: axes(axis("open", Z, { range: { least: 0, most: 90 } })) }));
    const pose: IAutoMovieRigPose = ask(["to-door", 120], ["to-door", 30]);
    near(poser.valueOf({ of: "to-door" })!(poser.pose(pose)), 30);
    assert.deepEqual(checkRigPose(poser.rig, pose), []);
  });

  test("a rotation of the root that is not of unit length is told, and one within rounding is not", (): void => {
    const { rig } = poserOf(rowOf({ door: axes(axis("open", Z, { range: { least: 0, most: 90 } })) }));
    const turned = (w: number): IAutoMovieRigPose => ({
      ...ask(["to-door", 30]), root: { position: { x: 0, y: 1, z: 2 }, rotation: { x: 0, y: 0, z: 0, w } },
    });
    assert.deepEqual(checkRigPose(rig, turned(2)), [{ reason: "root", rotation: { x: 0, y: 0, z: 0, w: 2 }, length: 2 }]);
    assert.deepEqual(checkRigPose(rig, turned(0)), [{ reason: "root", rotation: { x: 0, y: 0, z: 0, w: 0 }, length: 0 }]);
    for (const w of [1, -1, 1 + 5e-7]) assert.deepEqual(checkRigPose(rig, turned(w)), []);
  });

  test("a turn follows another one by a table, unless the pose states it", (): void => {
    const poser: IRigPoser = poserOf(
      rowOf(
        { lever: axes(axis("bend", Z)), plate: axes(axis("turn", X)) },
        {
          couplings: [{
            type: "table", id: "screw", leader: { of: "to-lever" }, follower: { of: "to-plate" },
            rows: [{ leader: 0, follower: 0 }, { leader: 20, follower: 10 }, { leader: 60, follower: 14 }],
          }],
        },
      ),
    );
    const turnOf = (pose: IAutoMovieRigPose): number => poser.valueOf({ of: "to-plate" })!(poser.pose(pose));
    // Linear between the rows and constant beyond them.
    for (const [bend, turn] of [[-5, 0], [10, 5], [40, 12], [90, 14]] as const) near(turnOf(ask(["to-lever", bend])), turn);
    const stated: IAutoMovieRigPose = ask(["to-lever", 40], ["to-plate", 3]);
    near(turnOf(stated), 3);
    assert.deepEqual(checkRigPose(poser.rig, stated), []);
    assert.deepEqual(poser.pose(ask()), poser.rest);
  });

  test("a chain of any names stands where its turns put it", (): void => {
    const { joints, ...rig } = rowOf({ b: axes(axis("turn", Z)), c: axes(), d: axes(), e: axes() });
    const poser: IRigPoser = poserOf({ ...rig, joints: joints!.map((joint) => ({ ...joint, frame: at(0, 1, 0) })) });
    const { x, y, z } = placeOf(poser, poser.pose(ask(["to-b", 90])), "e");
    assert.ok(Math.max(Math.abs(x + 3), Math.abs(y - 1), Math.abs(z)) < 1e-12);
  });

  test("a chain of five hinges with skew axes stands where a calculation by hand puts it", (): void => {
    // Unit axes with rational parts, no two of them parallel or square to each other. Each
    // turn has a rational cosine and sine, so its matrix by Rodrigues has rational parts.
    const hinges: readonly (readonly [direction: readonly [number, number, number], cosine: number, sine: number])[] = [
      [[1 / 3, 2 / 3, 2 / 3], 3 / 5, 4 / 5],
      [[2 / 7, 3 / 7, 6 / 7], 5 / 13, -12 / 13],
      [[4 / 9, -1 / 9, 8 / 9], 8 / 17, 15 / 17],
      [[6 / 11, 2 / 11, -9 / 11], 4 / 5, -3 / 5],
      [[2 / 11, 6 / 11, 9 / 11], 12 / 13, 5 / 13],
    ];
    const poser: IRigPoser = poserOf(rowOf({
      ...Object.fromEntries(hinges.map(([[x, y, z]], index) => [`h${index}`, axes(axis("turn", { x, y, z }))])),
      tip: axes(),
    }));
    const posed: IPosedRig = poser.pose(
      ask(...hinges.map(([, cosine, sine], index) => [`to-h${index}`, (AutoMovieGeometryMath.atan2(sine, cosine) * 180) / Math.PI] as const)),
    );
    // The columns of the turn so far, and the place that it has reached.
    let columns: readonly (readonly [number, number, number])[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    let place: readonly [number, number, number] = [0, 0, 0];
    const forward = (): void => {
      const [x] = columns;
      place = [place[0] + x![0], place[1] + x![1], place[2] + x![2]];
    };
    const check = (id: string): void => {
      const { x, y, z } = placeOf(poser, posed, id);
      [x, y, z].forEach((value, k) => assert.ok(Math.abs(value - place[k]!) < 1e-12, `${id}: ${value} is not ${place[k]!}`));
    };
    hinges.forEach(([[a, b, c], cosine, sine], index) => {
      forward();
      check(`h${index}`);
      const rest: number = 1 - cosine;
      const turn: readonly (readonly [number, number, number])[] = [
        [cosine + rest * a * a, rest * a * b + sine * c, rest * a * c - sine * b],
        [rest * a * b - sine * c, cosine + rest * b * b, rest * b * c + sine * a],
        [rest * a * c + sine * b, rest * b * c - sine * a, cosine + rest * c * c],
      ];
      const [x, y, z] = columns;
      const part = ([u, v, w]: readonly [number, number, number], k: 0 | 1 | 2): number => x![k] * u + y![k] * v + z![k] * w;
      columns = turn.map((column) => [part(column, 0), part(column, 1), part(column, 2)]);
    });
    forward();
    check("tip");
  });

  test("a body of 70 joints on four legs swings its tail and nothing else", (): void => {
    const lines: readonly (readonly [string, number])[] = [["trunk", 2], ["leg-a", 14], ["leg-b", 14], ["leg-c", 14], ["leg-d", 14], ["tail", 12]];
    const joints: readonly IAutoMovieRigJoint[] = lines.flatMap(([line, count], number) =>
      Array.from({ length: count }, (_, index): IAutoMovieRigJoint => ({
        id: `to-${line}-${index}`, parent: index > 0 ? `${line}-${index - 1}` : number > 0 ? "trunk-1" : "ground",
        child: `${line}-${index}`, frame: at(1, 0, 0), motion: axes(axis("bend", Z)),
      })));
    assert.equal(joints.length, 70);
    const poser: IRigPoser = poserOf({
      ...rowOf({}), joints, links: ["ground", ...joints.map(({ child }) => child)].map((id) => ({ id, mass: null, solids: [] })),
    });
    const posed: IPosedRig = poser.pose(ask(["to-tail-0", 90]));
    nearPlace(placeOf(poser, posed, "tail-11"), 3, 11, 0);
    nearPlace(placeOf(poser, posed, "leg-d-13"), 16, 0, 0);
  });

  test("a slide that follows a turn makes a screw, or meets every knot of its table", (): void => {
    const nutOf = (rows: readonly (readonly [number, number])[], repeats: boolean) => {
      const poser: IRigPoser = poserOf(rowOf(
        { nut: axes(axis("turn", X), axis("travel", X, { motion: "slide" })) },
        {
          couplings: [{
            type: "table", id: "thread", leader: { of: "to-nut", axis: "turn" }, follower: { of: "to-nut", axis: "travel" },
            rows: rows.map(([leader, follower]) => ({ leader, follower })), ...(repeats && { repeats }),
          }],
        },
      ));
      return (turn: number): number => placeOf(poser, poser.pose(ask(["to-nut", turn, "turn"])), "nut").x - 1;
    };
    const screw = nutOf([[0, 0], [360, 0.005]], true);
    for (const [turn, way] of [[360, 0.005], [90, 0.00125], [-720, -0.01]] as const) assert.ok(Math.abs(screw(turn) - way) < 1e-12);
    const knots = [[0, 0], [30, 0.004], [90, 0.011], [150, 0.009]] as const;
    const bent = nutOf(knots, false);
    for (const [turn, way] of knots) assert.ok(Math.abs(bent(turn) - way) < 1e-12);
  });

  test("a helper takes half of a turn about an axis of its own, whichever way that points", (): void => {
    const share: number = Math.SQRT1_2;
    const poser: IRigPoser = poserOf(rowOf(
      { helper: axes(axis("follow", { x: share, y: share, z: 0 })), tip: axes(), crank: axes(axis("roll", X)) },
      {
        couplings: [{
          type: "sum", id: "half", range: { least: 0, most: 0 },
          terms: [{ coordinate: { of: "to-helper" }, factor: 1 }, { coordinate: { of: "to-crank" }, factor: -0.5 }],
        }],
      },
    ));
    const posed: IPosedRig = poser.pose(ask(["to-crank", 80]));
    near(poser.valueOf({ of: "to-helper" })!(posed), 40);
    // The X axis turned by 40 degrees about the bisector of X and Y.
    const [cosine, sine] = [AutoMovieGeometryMath.cos((40 * Math.PI) / 180), AutoMovieGeometryMath.sin((40 * Math.PI) / 180)];
    nearPlace(placeOf(poser, posed, "tip"), 1 + (1 + cosine) / 2, (1 - cosine) / 2, -share * sine);
  });

  test("a base goes along with what is raised on it, whichever way that is raised", (): void => {
    const free = { range: { least: -120, most: 120 }, rest: 0 };
    const poser: IRigPoser = poserOf(
      rowOf(
        { base: axes(axis("lift", Z)), arm: { type: "ball", axis: X, side: Y, x: free, y: free, twist: { range: null, rest: 0 } } },
        {
          couplings: [{
            type: "swing", id: "along", ball: "to-arm", from: X, follower: { of: "to-base" },
            rows: [{ angle: 30, follower: 0 }, { angle: 90, follower: 20 }],
          }],
        },
      ),
    );
    const liftOf = (x: number, y: number, twist: number): number =>
      poser.valueOf({ of: "to-base" })!(poser.pose(ask(["to-arm", x, "x"], ["to-arm", y, "y"], ["to-arm", twist, "twist"])));
    for (const [x, y] of [[60, 0], [0, 60], [-60, 0], [36, -48]] as const) near(liftOf(x, y, 0), 10);
    near(liftOf(20, 0, 0), 0);
    near(liftOf(0, 110, 0), 20);
    near(liftOf(0, 0, 70), 0);
  });

  test("a turn that follows a channel adds to the free one, and both keep one range", (): void => {
    const poser: IRigPoser = poserOf(
      rowOf(
        { lid: axes(axis("openFollows", Z), axis("open", Z)) },
        {
          channels: [{ id: "blink", unit: "share", range: { least: 0, most: 1 }, rest: 0 }],
          couplings: [
            {
              type: "sum", id: "blinks", range: { least: 0, most: 0 },
              terms: [{ coordinate: { of: "to-lid", axis: "openFollows" }, factor: 1 }, { coordinate: { of: "blink" }, factor: -40 }],
            },
            {
              type: "sum", id: "room", range: { least: -10, most: 50 },
              terms: [{ coordinate: { of: "to-lid", axis: "openFollows" }, factor: 1 }, { coordinate: { of: "to-lid", axis: "open" }, factor: 1 }],
            },
          ],
        },
      ),
    );
    const total = (pose: IAutoMovieRigPose): number => {
      const { values } = poser.pose(pose);
      return values[0]! + values[1]!;
    };
    near(total(ask(["blink", 0.5])), 20);
    near(total(ask(["blink", 0.5], ["to-lid", 10, "open"])), 30);
    near(total(ask(["blink", 1], ["to-lid", 35, "open"])), 50);
  });

  test("links that push one sum past its bound give back one share, and one that turns against them nothing", (): void => {
    const names: readonly string[] = ["low", "saddle", "yoke"];
    const poser: IRigPoser = poserOf(rowOf(
      Object.fromEntries(names.map((id) => [id, axes(axis("turn", X))])),
      {
        couplings: [{
          type: "sum", id: "trunk", range: { least: -45, most: 45 },
          terms: names.map((id) => ({ coordinate: { of: `to-${id}` }, factor: 1 })),
        }],
      },
    ));
    for (const side of [1, -1]) {
      const posed: IPosedRig = poser.pose(ask(["to-low", -5 * side], ["to-saddle", 40 * side], ["to-yoke", 20 * side]));
      // The sum is 55. Its excess of 10 is a sixth of the 60 that push.
      [-5, (40 * 5) / 6, (20 * 5) / 6].forEach((value, index) =>
        near(poser.valueOf({ of: `to-${names[index]!}` })!(posed), side * value));
    }
  });

  test("the bounds of a turn change with the sum of two others, linear between the rows and held beyond them", (): void => {
    const sum = { of: "to-gauge" };
    const poser: IRigPoser = poserOf(rowOf(
      { yoke: axes(axis("bend", Z)), fork: axes(axis("nod", Z)), dial: axes(axis("roll", X)), gauge: axes(axis("sum", Z)) },
      {
        couplings: [
          {
            type: "sum", id: "bent", range: { least: 0, most: 0 },
            terms: [{ coordinate: sum, factor: 1 }, { coordinate: { of: "to-yoke" }, factor: -1 }, { coordinate: { of: "to-fork" }, factor: -1 }],
          },
          // From -80 to 80 at a sum of 0, and from -40 to 20 at a sum of 40.
          {
            type: "sum", id: "right", range: { least: -1000, most: 80 },
            terms: [{ coordinate: { of: "to-dial" }, factor: 1 }, { coordinate: sum, factor: 1, table: { rows: [{ at: 0, value: 0 }, { at: 40, value: 60 }] } }],
          },
          {
            type: "sum", id: "left", range: { least: -80, most: 1000 },
            terms: [{ coordinate: { of: "to-dial" }, factor: 1 }, { coordinate: sum, factor: 1, table: { rows: [{ at: 0, value: 0 }, { at: 40, value: -40 }] } }],
          },
        ],
      },
    ));
    for (const [yoke, fork, roll, taken] of [
      [-5, -5, 90, 80], [15, 5, 90, 50], [5, 15, -90, -60], [40, 20, 90, 20], [40, 20, -90, -40], [15, 5, 45, 45],
    ] as const)
      near(poser.valueOf({ of: "to-dial" })!(poser.pose(ask(["to-yoke", yoke], ["to-fork", fork], ["to-dial", roll]))), taken);
  });

  test("a link halfway along a segment takes half of the twist of its end", (): void => {
    const poser = poserOf(
      {
        ...rowOf({ bar: axes(), crank: axes(axis("roll", X)) }),
        links: ["ground", "bar", "crank", "sleeve"].map((id) => ({ id, mass: null, solids: [] })),
        joints: [
          ...rowOf({ bar: axes(), crank: axes(axis("roll", X)) }).joints!,
          { id: "to-sleeve", parent: "bar", child: "sleeve", frame: at(0.5, 0, 0), motion: axes(axis("roll", X)) },
        ],
      },
      { twists: [{ follower: { of: "to-sleeve" }, segment: "bar", parent: "ground", end: "crank", fraction: 0.5 }] },
    );
    near(poser.valueOf({ of: "to-sleeve" })!(poser.pose(ask(["to-crank", 80]))), 40);
    for (const pose of [ask(["to-crank", 80]), ask(["to-crank", 80], ["to-sleeve", 10])]) {
      const inspection = poser.inspect(pose);
      assert.deepEqual(inspection.place(), poser.pose(pose));
      assert.deepEqual(inspection.place(), poser.pose(pose));
    }
  });

  test("twists on non-identity tilted rest joints return exact zero at rest and preserve moved twist", (): void => {
    const tilt = (ax: number, ay: number, az: number, deg: number): IAutoMovieRigidTransform => {
      const half: number = (deg * Math.PI) / 360;
      const s: number = Math.sin(half) / Math.hypot(ax, ay, az);
      return {
        position: { x: 0.3, y: -0.2, z: 0.1 },
        rotation: { x: ax * s, y: ay * s, z: az * s, w: Math.cos(half) },
      };
    };
    const poser = poserOf(
      {
        type: "rig",
        id: "tilted-arm",
        links: ["ground", "upper", "lower", "twistA", "twistB"].map((id) => ({ id, mass: null, solids: [] })),
        joints: [
          { id: "shoulder", parent: "ground", child: "upper", frame: tilt(0.3, 0.7, -0.5, 47), motion: axes(axis("roll", X)) },
          { id: "elbow", parent: "upper", child: "lower", frame: tilt(-0.4, 0.2, 0.8, 33), motion: axes(axis("roll", X)) },
          { id: "to-twistA", parent: "upper", child: "twistA", frame: tilt(0.1, -0.6, 0.4, 29), motion: axes(axis("roll", X)) },
          { id: "to-twistB", parent: "upper", child: "twistB", frame: tilt(-0.5, 0.4, -0.3, 61), motion: axes(axis("roll", X)) },
        ],
        channels: [],
      },
      {
        twists: [
          { follower: { of: "to-twistA" }, segment: "upper", parent: "ground", end: "lower", fraction: 0.5 },
          { follower: { of: "to-twistB" }, segment: "upper", parent: "ground", end: "lower", fraction: 0.5, carriesEnd: true },
        ],
      },
    );
    const restPose = poser.pose(ask());
    assert.ok(Object.is(poser.valueOf({ of: "to-twistA" })!(restPose), 0));
    assert.ok(Object.is(poser.valueOf({ of: "to-twistB" })!(restPose), 0));
    assert.deepEqual(restPose.frames, poser.rest.frames);
    // Moved twist still computes exact non-zero follower roll.
    const moved = poser.pose(ask(["elbow", 40]));
    assert.ok(Math.abs(poser.valueOf({ of: "to-twistA" })!(moved)) > 1);
  });

  test("a chain lies down on its floor and keeps its length", (): void => {
    const poser = poserOf(
      rowOf({ root: axes(axis("bend", Z)), tip: axes(axis("bend", Z)) }),
      {
        floors: [{
          normal: Y, offset: -0.5, points: [],
          chain: [{ coordinate: { of: "to-root" }, clearance: 0 }, { coordinate: { of: "to-tip" }, clearance: 0 }],
          end: { position: { x: 3, y: 0, z: 0 }, clearance: 0 },
        }],
      },
    );
    const { x, y } = placeOf(poser, poser.pose(ask(["to-root", -80])), "tip");
    near(y, -0.5);
    near(AutoMovieGeometryMath.hypot(x - 1, y), 1);
    const inspection = poser.inspect(ask(["to-root", -80]));
    assert.deepEqual(inspection.place(), poser.pose(ask(["to-root", -80])));
    assert.deepEqual(poser.pose(ask()).frames, poser.rest.frames);
    assert.deepEqual(inspection.place(), poser.pose(ask(["to-root", -80])));
  });

  test("a joint is read about its own axes, also where they are not square to each other", (): void => {
    const tilted: IAutoMovieVector3 = { x: 0.6, y: 0.8, z: 0 };
    const third: IAutoMovieVector3 = { x: 0.28, y: 0, z: 0.96 };
    for (const [bend, raise, roll] of [[30, -20, 50], [-70, 60, 10], [0, 0, 0], [5, 75, -75]] as const) {
      // A turn has two readings about three axes. The rest tells which of both is meant.
      const own = (rests: readonly number[]): readonly IAutoMovieRigAxis[] => [
        axis("bend", X, { rest: rests[0]! }), axis("raise", tilted, { rest: rests[1]! }), axis("roll", third, { rest: rests[2]! }),
      ];
      const poser: IRigPoser = poserOf(rowOf({ arm: axes(...own([0, 0, 0])) }), {
        readings: [{ id: "look", joint: "to-arm", axes: own([bend + 3, raise - 2, roll + 4]) }],
      });
      const posed: IPosedRig = poser.pose(ask(["to-arm", bend, "bend"], ["to-arm", raise, "raise"], ["to-arm", roll, "roll"]));
      near(poser.valueOf({ of: "look", axis: "bend" })!(posed), bend);
      near(poser.valueOf({ of: "look", axis: "raise" })!(posed), raise);
      near(poser.valueOf({ of: "look", axis: "roll" })!(posed), roll);
    }
  });

  test("a skin and its shapes follow links and values of any names", (): void => {
    const poser: IRigPoser = poserOf(rowOf(
      { boom: axes(axis("lift", Z)), bucket: axes() },
      { channels: [{ id: "dent", unit: "m", range: null, rest: 0 }] },
    ));
    const posed: IPosedRig = poser.pose(ask(["to-boom", 90], ["dent", 0.25]));
    const [bucket] = prepareJointTransforms(["bucket"], linkBones(poser.rig, poser.rest.frames))(
      linkBones(poser.rig, posed.frames),
    );
    // The rest lies at (2, 0, 0) and the pose at (1, 1, 0), turned by 90 degrees about Z.
    nearPlace(bucket!.translation, 1, -1, 0);
    const [press, bulge] = prepareShapeWeights(
      [
        { name: "dent" },
        {
          name: "bulge",
          weight: {
            factors: [
              { coordinate: { of: "to-boom" }, curve: { points: [{ source: 0, output: 0 }, { source: 180, output: 1 }] } },
              { coordinate: { of: "dent" }, curve: { points: [{ source: 0, output: 0 }, { source: 1, output: 2 }] } },
            ],
          },
        },
      ],
      poser,
    )(posed);
    near(press!, 0.25);
    near(bulge!, 0.25);
  });

  test("a link that another rig has moved stands where it is held, and what hangs on it follows", (): void => {
    const poser: IRigPoser = poserOf(rowOf({ body: axes(), tail: axes() }));
    const held: IAutoMovieRigidTransform = { position: { x: 5, y: 0, z: 0 }, rotation: prepareAxisAngle(Z)(90) };
    nearPlace(placeOf(poser, poser.pose(ask(), new Map([["body", held]])), "tail"), 5, 1, 0);
  });
});
