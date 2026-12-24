import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import { SceneArchetype } from "../package/SceneArchetype";
import { SceneBuild } from "./SceneBuild";
import { sceneFrame } from "./sceneFrame";

/** Sums and turns of a few numbers below 10 m round by less than a nanometre. */
const ROUNDING: number = 1e-9;

const COUNTER = { length: 1.8, depth: 0.6, height: 0.9, mass: 65 } as const;

describe("SceneBuild.rested", () => {
  test("brings the lowest point of a thing to what bears it, however the thing is turned", () => {
    const compiler = new AutoMovieCompiler();
    try {
      // The counter stands on its origin and its middle lies over it, so each
      // turn has a size of its own below the origin.
      for (const [axis, degrees, below] of [
        ["x", 0, 0],
        ["x", 180, COUNTER.height],
        ["x", 90, COUNTER.depth / 2],
        ["z", 90, COUNTER.length / 2],
      ] as const)
        for (const [bearer, yaw] of [[0, 0], [0.75, 130]] as const) {
          const thing: IPlaygroundComposition.IObject = {
            ...SceneBuild.object("thing", "createTable", "counter", 2, -3, yaw, bearer, COUNTER),
            rotation: sceneFrame.multiply(
              sceneFrame.axisAngle({ x: 0, y: 1, z: 0 }, yaw),
              sceneFrame.axisAngle({ x: axis === "x" ? 1 : 0, y: 0, z: axis === "z" ? 1 : 0 }, degrees),
            ),
          };
          const rested = SceneBuild.rested(thing, compiler);
          assert.ok(Math.abs(rested.y! - (bearer + below)) < ROUNDING, `${axis} ${degrees} at ${bearer}: ${rested.y}`);
          assert.deepEqual([rested.x, rested.z, rested.rotation], [thing.x, thing.z, thing.rotation]);
        }
      // A thing that states only its heading stands as it is modelled.
      assert.ok(Math.abs(SceneBuild.rested(
        SceneBuild.object("thing", "createTable", "counter", 0, 0, 45, 0.5, COUNTER), compiler).y! - 0.5) < ROUNDING);
    } finally {
      compiler.close();
    }
  });
});

describe("SceneBuild.belted", () => {
  test("hangs a thing by its named place beside either thigh of any body, however it is turned", () => {
    const compiler = new AutoMovieCompiler();
    try {
      for (const measure of [{ hipHalfWidth: 0.09, thighRadius: 0.08 }, { hipHalfWidth: 0.06, thighRadius: 0.05 }])
        for (const side of ["left", "right"] as const)
          for (const turn of [undefined, { x: 1, y: 0, z: 0, w: 0 }]) {
            const hung = SceneBuild.belted(
              { subject: "wire", producer: "createStagePrimingWire", params: { mass: 0.026 }, by: "grip", ...(turn === undefined ? {} : { turn }) },
              "wearer", measure, side, compiler,
            );
            const { worn } = hung;
            assert.ok(worn && "bone" in worn);
            assert.deepEqual([worn.subject, worn.bone, worn.hip], ["wearer", "hips", undefined]);
            const site: IAutoMovieVector3 = SceneArchetype.model(hung, undefined, compiler).affordance("grip").frame.translation;
            const at: IAutoMovieVector3 = sceneFrame.add(
              worn.offset.position, sceneFrame.rotateVector(worn.offset.rotation, site));
            const outside: number = measure.hipHalfWidth + measure.thighRadius;
            const out: number = side === "left" ? at.x : -at.x;
            assert.ok(out > outside && out < outside + 0.1, `${side}: ${out}`);
            assert.ok(Math.abs(at.y - 0.05) < ROUNDING && Math.abs(at.z - 0.08) < ROUNDING);
          }
    } finally {
      compiler.close();
    }
  });
});
