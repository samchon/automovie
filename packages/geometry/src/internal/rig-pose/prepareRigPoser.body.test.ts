import { nclose, ulps } from "@automovie/config";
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

import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import { prepareAxisAngle, rotateVector } from "../rotation/quaternion";
import { prepareJointTransforms } from "../skinning/prepareJointTransforms";
import type { IRigPoser } from "./IRigPoser";
import { linkBones } from "./linkBones";
import { linkPlace } from "./linkPlace";
import { prepareRigPoser } from "./prepareRigPoser";

const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const FREE = { range: null, rest: 0 };

const at = (x: number, y: number, z: number): IAutoMovieRigidTransform => ({
  position: { x, y, z }, rotation: { x: 0, y: 0, z: 0, w: 1 },
});

const turn = (id: string, direction: IAutoMovieVector3): IAutoMovieRigAxis =>
  ({ id, motion: "turn", direction, ...FREE });

const joint = (
  child: string, parent: string, frame: IAutoMovieRigidTransform, ...axes: readonly IAutoMovieRigAxis[]
): IAutoMovieRigJoint => ({ id: child, parent, child, frame, motion: { type: "axes", axes } });

function poserOf(
  joints: readonly IAutoMovieRigJoint[],
  { channels, couplings, ...skin }: Partial<IAutoMovieSkinRig> & Pick<IAutoMovieRig, "channels" | "couplings"> = {},
): IRigPoser {
  return prepareRigPoser({
    rig: {
      type: "rig", id: "body", joints,
      links: ["ground", ...joints.map(({ child }) => child)].map((id) => ({ id, mass: null, solids: [] })),
      ...(channels && { channels }), ...(couplings && { couplings }),
    },
    root: at(0, 0, 0), ...skin,
  });
}

const ask = (values: Readonly<Record<string, number>>): IAutoMovieRigPose => ({
  root: null,
  values: Object.entries(values).map(([name, value]) => {
    const [of, axis] = name.split(".");
    return { coordinate: { of: of!, ...(axis !== undefined && { axis }) }, value };
  }),
});

describe("The laws of a pose on small bodies", (): void => {
  test("a scissor lift whose second hinge goes against the first keeps its platform level", (): void => {
    const poser: IRigPoser = poserOf(
      [joint("lower", "ground", at(0, 0, 0), turn("bend", Z)), joint("upper", "lower", at(2, 0, 0), turn("bend", Z)),
        joint("tray", "upper", at(1, 0, 0))],
      {
        couplings: [{
          type: "sum", id: "against", range: { least: 0, most: 0 },
          terms: [{ coordinate: { of: "upper" }, factor: 1 }, { coordinate: { of: "lower" }, factor: 1 }],
        }],
      },
    );
    for (const bend of [0, 30, 75]) {
      const { frames } = poser.pose(ask({ lower: bend }));
      const angle: number = (bend * Math.PI) / 180;
      const [upper, tray] = ["upper", "tray"].map((id) =>
        linkPlace(frames, poser.rig.links.findIndex((one) => one.id === id)));
      const expected: IAutoMovieVector3 = { x: 2 * Math.cos(angle), y: 2 * Math.sin(angle), z: 0 };
      assert.ok(AutoMovieGeometryVector3.distance(upper!, expected) < 1e-12);
      assert.ok(AutoMovieGeometryVector3.distance(tray!, AutoMovieGeometryVector3.add(expected, X)) < 1e-12);
    }
  });

  test("a lid takes its share of the eye by the way that it turns, and stops at its range", (): void => {
    const poser: IRigPoser = poserOf(
      [joint("eye", "ground", at(0, 0, 0), turn("look", Z)),
        joint("lid", "ground", at(0, 0, 0), turn("along", Z), turn("own", Z))],
      {
        couplings: [
          {
            type: "table", id: "goes", leader: { of: "eye" }, follower: { of: "lid", axis: "along" },
            rows: [{ leader: -100, follower: -25 }, { leader: 0, follower: 0 }, { leader: 100, follower: 50 }],
          },
          {
            type: "sum", id: "room", range: { least: -20, most: 50 },
            terms: ["along", "own"].map((axis) => ({ coordinate: { of: "lid", axis }, factor: 1 })),
          },
        ],
      },
    );
    const lidOf = (eye: number, own: number = 0): number => {
      const posed = poser.pose(ask({ eye, "lid.own": own }));
      return ["along", "own"].reduce((sum, axis) => sum + poser.valueOf({ of: "lid", axis })!(posed), 0);
    };
    for (const [eye, own, lid] of [[20, 0, 10], [-20, 0, -5], [20, 30, 40], [60, 30, 50], [0, 30, 30]] as const)
      assert.ok(nclose(lidOf(eye, own), lid, 1e-12), `${eye} ${own}`);
  });

  test("two lids stop where they touch, and each gives back its share of what is too much", (): void => {
    const contact: number = 40;
    const poser: IRigPoser = poserOf(
      [joint("upper", "ground", at(0, 0, 0), turn("close", Z)), joint("lower", "ground", at(0, 0, 0), turn("close", Z))],
      {
        couplings: [{
          type: "sum", id: "touch", range: { least: -1000, most: contact },
          terms: [{ coordinate: { of: "upper" }, factor: 1 }, { coordinate: { of: "lower" }, factor: -1 }],
        }],
      },
    );
    for (let upper: number = -30; upper <= 50; upper += 5)
      for (let lower: number = -50; lower <= 30; lower += 5) {
        const posed = poser.pose(ask({ upper, lower }));
        const [u, l] = ["upper", "lower"].map((of) => poser.valueOf({ of })!(posed)) as [number, number];
        const name: string = `${upper}, ${lower}`;
        if (upper - lower <= contact) {
          assert.deepEqual([u, l], [upper, lower], name);
          continue;
        }
        assert.ok(nclose(u - l, contact, 1e-12), name);
        // A closing turn gives back only toward zero, and an opening one not at all.
        assert.ok(u <= upper && u >= Math.min(upper, 0), name);
        assert.ok(l >= lower && l <= Math.max(lower, 0), name);
        if (upper > 0 && lower < 0) assert.ok(nclose(u * -lower, -l * upper, 1e-9), name);
      }
  });

  test("a limb gives back its whole roll however far it swings", (): void => {
    const ball: IAutoMovieRigJointMotion = { type: "ball", axis: X, side: Y, x: FREE, y: FREE, twist: FREE };
    // A fraction of 2 with no far end reads the inherited roll itself.
    const poser: IRigPoser = poserOf(
      [{ ...joint("arm", "ground", at(0, 0, 0)), motion: ball }, joint("sleeve", "arm", at(0.5, 0, 0), turn("roll", X))],
      { twists: [{ follower: { of: "sleeve" }, segment: "arm", parent: "ground", end: null, fraction: 2 }] },
    );
    const read = poser.valueOf({ of: "sleeve" })!;
    for (const swing of [0, 60, 120, 170])
      for (const roll of [-100, -30, 45, 150])
        for (const around of [0, 50, 90]) {
          const angle: number = (around * Math.PI) / 180;
          const posed = poser.pose(ask({
            "arm.x": swing * Math.cos(angle), "arm.y": swing * Math.sin(angle), "arm.twist": roll,
          }));
          assert.ok(nclose(read(posed), roll, 1e-9), `${swing} ${roll} ${around}: ${read(posed)}`);
        }
  });

  test("a tube on a chain of five joints without telling names lies as it was bound, and bends with them", (): void => {
    const names: readonly string[] = ["q7", "0", "~", "k k", "zz-1"];
    const poser: IRigPoser = poserOf(names.map((name, index) =>
      joint(name, names[index - 1] ?? "ground", at(index === 0 ? 0 : 1, 0, 0), turn("turn", Z))));
    const place = prepareJointTransforms(names, linkBones(poser.rig, poser.rest.frames));
    /** A ring of four points round the tube at each joint and halfway to the next, by two joints alike there. */
    const points = names.flatMap((_, index) => [0, 0.5].flatMap((along) =>
      [[0.2, 0], [0, 0.2], [-0.2, 0], [0, -0.2]].map(([y, z]) => ({
        point: { x: index + along, y: y!, z: z! },
        shares: along > 0 && index + 1 < names.length ? [[index, 0.5], [index + 1, 0.5]] as const : [[index, 1]] as const,
      }))));
    const drawn = (pose: IAutoMovieRigPose): readonly IAutoMovieVector3[] => {
      const moves = place(linkBones(poser.rig, poser.pose(pose).frames));
      return points.map(({ point, shares }) => shares.reduce((sum, [index, weight]) => {
        const { rotation, translation } = moves[index]!;
        return AutoMovieGeometryVector3.addScaled(sum, AutoMovieGeometryVector3.add(rotateVector(rotation, point), translation), weight);
      }, { x: 0, y: 0, z: 0 }));
    };
    drawn(ask({})).forEach((one, index) => assert.ok(AutoMovieGeometryVector3.distance(one, points[index]!.point) < 1e-9));
    // The third joint, at x = 2, turns by a right angle, and all behind it with it.
    const bent = drawn(ask({ "~": 90 }));
    const quarter = prepareAxisAngle(Z)(90);
    points.forEach(({ point, shares }, index) => {
      const turned: IAutoMovieVector3 = AutoMovieGeometryVector3.add({ x: 2, y: 0, z: 0 }, rotateVector(quarter, AutoMovieGeometryVector3.subtract(point, { x: 2, y: 0, z: 0 })));
      const share: number = shares.reduce<number>((sum, [number, weight]) => sum + (number >= 2 ? weight : 0), 0);
      const expected: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(AutoMovieGeometryVector3.scale(point, 1 - share), turned, share);
      assert.ok(AutoMovieGeometryVector3.distance(bent[index]!, expected) < ulps(8, 32), `${index}`);
    });
  });
});
