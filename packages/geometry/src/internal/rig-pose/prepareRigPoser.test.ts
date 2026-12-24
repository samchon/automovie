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

import { prepareAxisAngle } from "../rotation/quaternion";
import { prepareJointTransforms } from "../skinning/prepareJointTransforms";
import type { IPosedRig } from "./IPosedRig";
import type { IRigPoser } from "./IRigPoser";
import { checkRigPose } from "./checkRigPose";
import { linkBones } from "./linkBones";
import { linkPlace } from "./linkPlace";
import { prepareRigPoser } from "./prepareRigPoser";
import { prepareShapeWeights } from "./prepareShapeWeights";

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
    type: "rig", id: "row", location: { file: "row.ts", line: 1, column: 1 },
    links: ids.map((id) => ({ id, mass: null, solids: [] })), joints, ...more,
  };
}

const poserOf = (rig: IAutoMovieRig, more: Partial<IAutoMovieSkinRig> = {}): IRigPoser =>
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
        { thigh: axes(axis("bend", Z)), shin: axes(axis("turn", X)) },
        {
          couplings: [{
            type: "table", id: "screw", leader: { of: "to-thigh" }, follower: { of: "to-shin" },
            rows: [{ leader: 0, follower: 0 }, { leader: 20, follower: 10 }, { leader: 60, follower: 14 }],
          }],
        },
      ),
    );
    const turnOf = (pose: IAutoMovieRigPose): number => poser.valueOf({ of: "to-shin" })!(poser.pose(pose));
    // Linear between the rows and constant beyond them.
    for (const [bend, turn] of [[-5, 0], [10, 5], [40, 12], [90, 14]] as const) near(turnOf(ask(["to-thigh", bend])), turn);
    const stated: IAutoMovieRigPose = ask(["to-thigh", 40], ["to-shin", 3]);
    near(turnOf(stated), 3);
    assert.deepEqual(checkRigPose(poser.rig, stated), []);
    assert.deepEqual(poser.pose(ask()), poser.rest);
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
    const names: readonly string[] = ["loin", "chest", "neck"];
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
      const posed: IPosedRig = poser.pose(ask(["to-loin", -5 * side], ["to-chest", 40 * side], ["to-neck", 20 * side]));
      // The sum is 55. Its excess of 10 is a sixth of the 60 that push.
      [-5, (40 * 5) / 6, (20 * 5) / 6].forEach((value, index) =>
        near(poser.valueOf({ of: `to-${names[index]!}` })!(posed), side * value));
    }
  });

  test("the bounds of a turn change with the sum of two others, linear between the rows and held beyond them", (): void => {
    const sum = { of: "to-gauge" };
    const poser: IRigPoser = poserOf(rowOf(
      { neck: axes(axis("bend", Z)), skull: axes(axis("nod", Z)), head: axes(axis("roll", X)), gauge: axes(axis("sum", Z)) },
      {
        couplings: [
          {
            type: "sum", id: "bent", range: { least: 0, most: 0 },
            terms: [{ coordinate: sum, factor: 1 }, { coordinate: { of: "to-neck" }, factor: -1 }, { coordinate: { of: "to-skull" }, factor: -1 }],
          },
          // From -80 to 80 at a sum of 0, and from -40 to 20 at a sum of 40.
          {
            type: "sum", id: "right", range: { least: -1000, most: 80 },
            terms: [{ coordinate: { of: "to-head" }, factor: 1 }, { coordinate: sum, factor: 1, table: { rows: [{ at: 0, value: 0 }, { at: 40, value: 60 }] } }],
          },
          {
            type: "sum", id: "left", range: { least: -80, most: 1000 },
            terms: [{ coordinate: { of: "to-head" }, factor: 1 }, { coordinate: sum, factor: 1, table: { rows: [{ at: 0, value: 0 }, { at: 40, value: -40 }] } }],
          },
        ],
      },
    ));
    for (const [neck, skull, roll, taken] of [
      [-5, -5, 90, 80], [15, 5, 90, 50], [5, 15, -90, -60], [40, 20, 90, 20], [40, 20, -90, -40], [15, 5, 45, 45],
    ] as const)
      near(poser.valueOf({ of: "to-head" })!(poser.pose(ask(["to-neck", neck], ["to-skull", skull], ["to-head", roll]))), taken);
  });

  test("a link halfway along a segment takes half of the twist of its end", (): void => {
    const poser: IRigPoser = poserOf(
      {
        ...rowOf({ forearm: axes(), hand: axes(axis("roll", X)) }),
        links: ["ground", "forearm", "hand", "sleeve"].map((id) => ({ id, mass: null, solids: [] })),
        joints: [
          ...rowOf({ forearm: axes(), hand: axes(axis("roll", X)) }).joints!,
          { id: "to-sleeve", parent: "forearm", child: "sleeve", frame: at(0.5, 0, 0), motion: axes(axis("roll", X)) },
        ],
      },
      { twists: [{ follower: { of: "to-sleeve" }, segment: "forearm", parent: "ground", end: "hand", fraction: 0.5 }] },
    );
    near(poser.valueOf({ of: "to-sleeve" })!(poser.pose(ask(["to-hand", 80]))), 40);
  });

  test("a chain lies down on its floor and keeps its length", (): void => {
    const poser: IRigPoser = poserOf(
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
    near(Math.hypot(x - 1, y), 1);
    assert.deepEqual(poser.pose(ask()).frames, poser.rest.frames);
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
