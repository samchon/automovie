import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryRigPoseOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedRig, IAutoMovieStaging } from "@automovie/interface";
import { AutoMovieRenderPreparedModel } from "@automovie/render";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { BICYCLE_INPUTS } from "../../../executable/cases/internal/BICYCLE_INPUTS";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeBicycle } from "./AutoMovieArchetypeBicycle";

const location = { file: "ride.ts", line: 1, column: 1 } as const;

/** A bicycle on its stand whose crank goes once round and on. */
function ride(id: string): IAutoMovieStaging {
  const at = (moment: string) => ({ type: "instant", id: moment }) as const;
  return {
    type: "staging", id: "ride", location, end: at("end"),
    tolerance: { distance: 0.005, angle: 1, time: 0.001 }, gravity: { x: 0, y: -9.80665, z: 0 }, clearance: null,
    bodies: [{
      id: "bicycle", location, fixed: true, rig: { type: "reference", target: "model", id, location },
      start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
    }],
    statements: [
      { type: "instant", id: "begin", location, at: { type: "second", second: 0 } },
      { type: "instant", id: "end", location, at: { type: "second", second: 2 } },
      { type: "base", id: "turns", location, body: "bicycle", during: { type: "interval", from: at("begin"), to: null }, pace: { type: "keyed" }, keys: [
        { at: at("begin"), values: [{ of: "crank", value: 0 }] }, { at: at("end"), values: [{ of: "crank", value: 400 }] },
      ] },
    ],
  };
}

test("a bicycle is staged without its chain, and a drawn frame has every link of it in its place", (): void => {
  const compiler = new AutoMovieCompiler();
  try {
    const declared = AutoMovieArchetypeBicycle.create({ ...BICYCLE_INPUTS, stem: 0.105 });
    assert.ok(compiler.add(declared).success);
    const publication = requireArchetypeFixture(compiler.model.compile(declared.id));
    const { motion } = requireArchetypeFixture(compiler.staging.compile({ staging: ride(declared.id) }));
    const rig: IAutoMovieResolvedRig = motion.bodies[0]!.rig;
    assert.deepEqual(rig.links.filter(({ id }) => id.startsWith("chain")), []);
    assert.ok(rig.coordinates.length < 20, `${rig.coordinates.length} coordinates`);

    const chain: readonly string[] = publication.model.parts.map(({ id }) => id).filter((id) => id.startsWith("chain-link"));
    assert.ok(chain.length > 60);
    const reader = requireArchetypeFixture(compiler.model.prepare(publication, { tables: ["extent"], sites: [] }));
    const instance = AutoMovieRenderPreparedModel.prepare({
      id: declared.id, name: null, origin: "generated", body: null, asset: null,
      parts: [...publication.model.parts], materials: [...publication.model.materials],
    }).instantiate();
    const binding = instance.bindBody({ rig, joints: reader.joints });
    const { matchRigs, pickRows, prepareRigPoser } = AutoMovieGeometryRigPoseOperations;
    const poser = prepareRigPoser({ rig: rig.rig, root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } });
    const own = matchRigs(poser.rig, rig);
    // A link needs more than one round of the crank to come back, so 400 degrees are not 40.
    for (const crank of [0, 53, 400]) {
      const posed = poser.pose({ root: null, values: [{ coordinate: { of: "crank" }, value: crank }] });
      binding.write({
        type: "present", frames: pickRows(posed.frames, own.links, 7), values: pickRows(posed.values, own.coordinates, 1),
        velocities: null, rates: null, loose: [], looseSpeeds: null, cells: [],
      });
      binding.object.updateMatrixWorld(true);
      for (const id of chain) {
        const drawn: THREE.Box3 = new THREE.Box3().setFromObject(instance.model.parts.get(id)!, true);
        for (const axis of ["x", "y", "z"] as const) {
          const { min, max } = requireArchetypeFixture(reader.read({
            type: "extent", parts: [id], along: { x: 0, y: 0, z: 0, [axis]: 1 }, state: { crank: [crank] },
          }));
          assert.ok(Math.abs(drawn.min[axis] - min) < 1e-5 && Math.abs(drawn.max[axis] - max) < 1e-5, `${id} at ${crank} along ${axis}`);
        }
      }
    }
  } finally {
    compiler.close();
  }
});
