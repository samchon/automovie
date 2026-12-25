import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRig,
  IAutoMovieRigAxis,
  IAutoMovieRigidTransform,
  IAutoMovieRigJoint,
  IAutoMovieRigPose,
  IAutoMovieVector3,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { linkPlace } from "./linkPlace";
import { linkTurn } from "./linkTurn";
import { prepareJointValues } from "./prepareJointValues";
import { prepareRigPoser } from "./prepareRigPoser";

const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const NEG_Z: IAutoMovieVector3 = { x: 0, y: 0, z: -1 };
const EVEN: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const ORIGIN: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: EVEN };
const NEAR: number = 1e-9;

function axis(
  id: string,
  direction: IAutoMovieVector3,
  more: Partial<IAutoMovieRigAxis> = {},
): IAutoMovieRigAxis {
  return { id, motion: "turn", direction, range: null, rest: 0, ...more };
}

function roundTripPose(rig: IAutoMovieRig, initial: IAutoMovieRigPose): {
  readonly poser: ReturnType<typeof prepareRigPoser>;
  readonly original: ReturnType<ReturnType<typeof prepareRigPoser>["pose"]>;
  readonly rebuilt: ReturnType<ReturnType<typeof prepareRigPoser>["pose"]>;
  readonly extracted: readonly IAutoMovieRigPose.IValue[];
} {
  const poser = prepareRigPoser({ rig, root: ORIGIN });
  const original = poser.pose(initial);
  const valuesOf = prepareJointValues(poser.rig);
  const extracted: IAutoMovieRigPose.IValue[] = [];
  for (let link: number = 1; link < poser.rig.links.length; ++link) {
    for (const [coordinate, value] of valuesOf(link, original.frames)) {
      const { of, axis: axisName } = poser.rig.coordinates[coordinate]!;
      extracted.push({
        coordinate: axisName === null ? { of } : { of, axis: axisName },
        value,
      });
    }
  }
  const rebuilt = poser.pose({ root: null, values: extracted });
  return { poser, original, rebuilt, extracted };
}

function assertFramesMatch(
  rig: ReturnType<typeof prepareRigPoser>["rig"],
  actual: ArrayLike<number>,
  expected: ArrayLike<number>,
  tolerance: number = NEAR,
): void {
  for (let link: number = 0; link < rig.links.length; ++link) {
    const aPlace = linkPlace(actual, link);
    const ePlace = linkPlace(expected, link);
    assert.ok(nclose(aPlace.x, ePlace.x, tolerance), `link ${link} x: ${aPlace.x} vs ${ePlace.x}`);
    assert.ok(nclose(aPlace.y, ePlace.y, tolerance), `link ${link} y: ${aPlace.y} vs ${ePlace.y}`);
    assert.ok(nclose(aPlace.z, ePlace.z, tolerance), `link ${link} z: ${aPlace.z} vs ${ePlace.z}`);
    const aTurn = linkTurn(actual, link);
    const eTurn = linkTurn(expected, link);
    const dot: number = Math.abs(
      aTurn.x * eTurn.x + aTurn.y * eTurn.y + aTurn.z * eTurn.z + aTurn.w * eTurn.w,
    );
    assert.ok(1 - dot <= tolerance, `link ${link} rotation dot=${dot}`);
  }
}

describe("prepareJointValues coupled follower round-trips", (): void => {
  test("subtracts coaxial child-ball swing follower on a shoulder girdle", (): void => {
    const freeBall = { range: { least: -150, most: 150 }, rest: 0 };
    const rig: IAutoMovieRig = {
      type: "rig",
      id: "shoulder-arm",
      links: ["chest", "rightShoulder", "rightUpperArm", "hand"].map((id) => ({
        id,
        mass: null,
        solids: [],
      })),
      joints: [
        {
          id: "rightShoulder",
          parent: "chest",
          child: "rightShoulder",
          frame: { position: { x: -0.05, y: 0.2, z: 0 }, rotation: EVEN },
          motion: {
            type: "axes",
            axes: [
              axis("abductionFollows", NEG_Z, { range: { least: 0, most: 30 } }),
              axis("abduction", NEG_Z, { range: { least: -40, most: 30 } }),
              axis("flexion", Y, { range: { least: -25, most: 25 } }),
            ],
          },
        },
        {
          id: "rightUpperArm",
          parent: "rightShoulder",
          child: "rightUpperArm",
          frame: { position: { x: -0.15, y: 0, z: 0 }, rotation: EVEN },
          motion: {
            type: "ball",
            axis: { x: -1, y: 0, z: 0 },
            side: Z,
            x: freeBall,
            y: freeBall,
            twist: { range: { least: -120, most: 120 }, rest: 0 },
          },
        },
        {
          id: "hand",
          parent: "rightUpperArm",
          child: "hand",
          frame: { position: { x: -0.55, y: 0, z: 0 }, rotation: EVEN },
          motion: { type: "axes", axes: [] },
        },
      ],
      couplings: [
        {
          type: "swing",
          id: "rightShoulder.follows",
          ball: "rightUpperArm",
          from: { x: 0, y: -1, z: 0 },
          follower: { of: "rightShoulder", axis: "abductionFollows" },
          rows: [
            { angle: 0, follower: 0 },
            { angle: 30, follower: 0 },
            { angle: 120, follower: 27 },
          ],
        },
      ],
    };

    // Arm swing gives abductionFollows = +16.2 deg; free abduction = -26.2 deg (net -10.0 deg).
    const { poser, original, rebuilt, extracted } = roundTripPose(rig, {
      root: null,
      values: [
        { coordinate: { of: "rightShoulder", axis: "abduction" }, value: -26.2 },
        { coordinate: { of: "rightShoulder", axis: "flexion" }, value: 14 },
        { coordinate: { of: "rightUpperArm", axis: "x" }, value: 24 },
        { coordinate: { of: "rightUpperArm", axis: "y" }, value: 45 },
        { coordinate: { of: "rightUpperArm", axis: "twist" }, value: -35 },
      ],
    });

    // Follower axis is omitted; free abduction is recovered without double-counting the follower.
    assert.equal(
      extracted.find(
        ({ coordinate }) =>
          coordinate.of === "rightShoulder" && coordinate.axis === "abductionFollows",
      ),
      undefined,
    );
    const recoveredAbd = extracted.find(
      ({ coordinate }) => coordinate.of === "rightShoulder" && coordinate.axis === "abduction",
    )!;
    assert.ok(nclose(recoveredAbd.value, -26.2, NEAR));
    assertFramesMatch(poser.rig, rebuilt.frames, original.frames);
  });

  test("round-trips a same-joint coupled follower (knee flexion -> twistFollows + free twist)", (): void => {
    const rig: IAutoMovieRig = {
      type: "rig",
      id: "knee",
      links: ["thigh", "shin", "foot"].map((id) => ({ id, mass: null, solids: [] })),
      joints: [
        {
          id: "knee",
          parent: "thigh",
          child: "shin",
          frame: { position: { x: 0, y: -0.4, z: 0 }, rotation: EVEN },
          motion: {
            type: "axes",
            axes: [
              axis("flexion", X, { range: { least: 0, most: 140 } }),
              axis("twistFollows", Y, { range: { least: -20, most: 0 } }),
              axis("twist", Y, { range: { least: -30, most: 30 } }),
            ],
          },
        },
        {
          id: "foot",
          parent: "shin",
          child: "foot",
          frame: { position: { x: 0, y: -0.4, z: 0.1 }, rotation: EVEN },
          motion: { type: "axes", axes: [] },
        },
      ],
      couplings: [
        {
          type: "table",
          id: "knee.twistFollows",
          leader: { of: "knee", axis: "flexion" },
          follower: { of: "knee", axis: "twistFollows" },
          rows: [
            { leader: 0, follower: 0 },
            { leader: 60, follower: -12.04 },
            { leader: 120, follower: -15 },
          ],
        },
      ],
    };

    const { poser, original, rebuilt, extracted } = roundTripPose(rig, {
      root: null,
      values: [
        { coordinate: { of: "knee", axis: "flexion" }, value: 60 },
        { coordinate: { of: "knee", axis: "twist" }, value: 7.5 },
      ],
    });

    const flexion = extracted.find(({ coordinate }) => coordinate.axis === "flexion")!;
    const twist = extracted.find(({ coordinate }) => coordinate.axis === "twist")!;
    assert.ok(nclose(flexion.value, 60, NEAR));
    assert.ok(nclose(twist.value, 7.5, NEAR));
    assertFramesMatch(poser.rig, rebuilt.frames, original.frames);
  });

  test("round-trips non-coaxial leading, interleaved, and trailing followers in a multi-hop chain", (): void => {
    const joints: readonly IAutoMovieRigJoint[] = [
      {
        id: "driver",
        parent: "ground",
        child: "driver",
        frame: { position: X, rotation: EVEN },
        motion: { type: "axes", axes: [axis("turn", Z)] },
      },
      {
        id: "mid",
        parent: "driver",
        child: "mid",
        frame: { position: X, rotation: EVEN },
        motion: {
          type: "axes",
          axes: [
            // Leading non-coaxial follower + free axis.
            axis("leadFollow", Y),
            axis("freeMid", X),
          ],
        },
      },
      {
        id: "end",
        parent: "mid",
        child: "end",
        frame: { position: X, rotation: EVEN },
        motion: {
          type: "axes",
          axes: [
            // Free, interleaved non-coaxial follower, free, and trailing non-coaxial follower.
            axis("first", X),
            axis("between", Z),
            axis("second", Y),
            axis("after", { x: 0.6, y: 0, z: 0.8 }),
          ],
        },
      },
    ];
    const rig: IAutoMovieRig = {
      type: "rig",
      id: "chain",
      links: ["ground", "driver", "mid", "end"].map((id) => ({ id, mass: null, solids: [] })),
      joints,
      couplings: [
        {
          type: "table",
          id: "driver-to-mid",
          leader: { of: "driver", axis: "turn" },
          follower: { of: "mid", axis: "leadFollow" },
          rows: [
            { leader: -90, follower: -45 },
            { leader: 90, follower: 45 },
          ],
        },
        {
          type: "table",
          id: "mid-free-to-end-between",
          leader: { of: "mid", axis: "freeMid" },
          follower: { of: "end", axis: "between" },
          rows: [
            { leader: -90, follower: -30 },
            { leader: 90, follower: 30 },
          ],
        },
        {
          type: "table",
          id: "mid-follow-to-end-after",
          leader: { of: "mid", axis: "leadFollow" },
          follower: { of: "end", axis: "after" },
          rows: [
            { leader: -90, follower: -90 },
            { leader: 90, follower: 90 },
          ],
        },
      ],
    };

    const { poser, original, rebuilt, extracted } = roundTripPose(rig, {
      root: null,
      values: [
        { coordinate: { of: "driver", axis: "turn" }, value: 40 },
        { coordinate: { of: "mid", axis: "freeMid" }, value: -36 },
        { coordinate: { of: "end", axis: "first" }, value: 25 },
        { coordinate: { of: "end", axis: "second" }, value: -18 },
      ],
    });

    const byKey = new Map(
      extracted.map(({ coordinate, value }) => [`${coordinate.of}.${coordinate.axis}`, value]),
    );
    assert.ok(nclose(byKey.get("driver.turn")!, 40, NEAR));
    assert.ok(nclose(byKey.get("mid.freeMid")!, -36, NEAR));
    assert.ok(nclose(byKey.get("end.first")!, 25, NEAR));
    assert.ok(nclose(byKey.get("end.second")!, -18, NEAR));
    assertFramesMatch(poser.rig, rebuilt.frames, original.frames);
  });

  test("accounts for follower turns and follower slides when reading free slides", (): void => {
    const rig: IAutoMovieRig = {
      type: "rig",
      id: "slider-coupled",
      links: ["ground", "crank", "carriage"].map((id) => ({ id, mass: null, solids: [] })),
      joints: [
        {
          id: "crank",
          parent: "ground",
          child: "crank",
          frame: { position: X, rotation: EVEN },
          motion: { type: "axes", axes: [axis("angle", Z)] },
        },
        {
          id: "carriage",
          parent: "ground",
          child: "carriage",
          frame: { position: Y, rotation: EVEN },
          motion: {
            type: "axes",
            axes: [
              axis("swingFollow", Z),
              axis("pushFollow", X, { motion: "slide" }),
              axis("pushFree", X, { motion: "slide" }),
            ],
          },
        },
      ],
      couplings: [
        {
          type: "table",
          id: "crank-swing",
          leader: { of: "crank", axis: "angle" },
          follower: { of: "carriage", axis: "swingFollow" },
          rows: [
            { leader: 0, follower: 0 },
            { leader: 90, follower: 90 },
          ],
        },
        {
          type: "table",
          id: "crank-push",
          leader: { of: "crank", axis: "angle" },
          follower: { of: "carriage", axis: "pushFollow" },
          rows: [
            { leader: 0, follower: 0 },
            { leader: 90, follower: 0.4 },
          ],
        },
      ],
    };

    const { poser, original, rebuilt, extracted } = roundTripPose(rig, {
      root: null,
      values: [
        { coordinate: { of: "crank", axis: "angle" }, value: 45 },
        { coordinate: { of: "carriage", axis: "pushFree" }, value: 0.35 },
      ],
    });

    const freeSlide = extracted.find(
      ({ coordinate }) => coordinate.of === "carriage" && coordinate.axis === "pushFree",
    )!;
    assert.ok(nclose(freeSlide.value, 0.35, NEAR));
    assertFramesMatch(poser.rig, rebuilt.frames, original.frames);
  });
});
