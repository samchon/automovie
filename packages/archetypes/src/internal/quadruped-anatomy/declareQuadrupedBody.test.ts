import {
  AutoMovieGeometryMeshInspectionOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometrySkinning,
} from "@automovie/geometry";
import type { IAutoMovieResolvedBone, IAutoMovieTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { EQUID_INPUTS } from "../../executable/cases/internal/EQUID_INPUTS";
import { AutoMovieArchetypeQuadrupedBody as Body } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeEquid as Equid } from "../../models/animals/equid/AutoMovieArchetypeEquid";
import { measureArchetypeJoin } from "../test/archetypes/measureArchetypeJoin";
import { prepareArchetype } from "../test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../test/archetypes/requireArchetypeFixture";

/** A coat binds to independently placed bars in model space. */
function frame(bone: string, transform: IAutoMovieTransform): IAutoMovieResolvedBone {
  const { scale, translation, rotation } = transform;
  assert.deepEqual(scale, { x: 1, y: 1, z: 1 });
  return { bone, localRotation: rotation, worldPosition: translation, worldRotation: rotation };
}

for (const detail of ["low", "high"] as const)
  for (const size of ["horse", "pony"] as const) {
    test(`moving joins keep all four ${detail} ${size} soles on the coat as the pasterns turn`, () => {
      const { reader, model } = prepareArchetype(Equid.equid("equid", {
        ...EQUID_INPUTS[size], detail,
      }, 17), { tables: ["pose", "gap"] });
      const coat = model.parts.find(({ id }) => id === "skin");
      assert.ok(coat?.geometry.type === "mesh");
      const mesh = coat.geometry.mesh;
      assert.ok(mesh.skin?.binds && mesh.indices);
      const { binds, ...skin } = mesh.skin;
      const deform = AutoMovieGeometrySkinning.prepareSkinMesh(
        { ...mesh, skin }, skin.joints.map((id, i) => frame(id, binds[i]!)),
      );
      const legs = Body.LIMBS.map((limb) => {
        const [, , cannon, pastern] = Body.BONES[limb];
        const joint = reader.joints.find(({ id }) => id === pastern);
        assert.ok(joint && joint.parent === cannon, pastern);
        return { cannon, pastern, axes: joint.axes };
      });
      for (const end of [null, 0, 1] as const) {
        const state = Object.fromEntries(legs.map(({ pastern, axes }) => [
          pastern, axes.map(({ range }) => {
            assert.ok(range);
            return end === null ? 0 : range[end];
          }),
        ]));
        const pose = requireArchetypeFixture(reader.read({ type: "pose", state }));
        const parts = new Map(pose.parts.map((part) => [part.id, part]));
        const drawn = deform(skin.joints.map((id) => frame(id, parts.get(id)!.transform!)));
        const nearest = AutoMovieGeometryMeshInspectionOperations.prepareNearestSurfacePoint(
          drawn, mesh.indices,
        );
        for (const { pastern, cannon } of legs) {
          const gap = requireArchetypeFixture(reader.read({
            type: "gap", state, from: [cannon], to: [pastern],
          }));
          assert.equal(gap.metres, 0, pastern);
          const part = parts.get(pastern);
          assert.ok(part?.transform && part.geometry.type === "primitive");
          const { shape } = part.geometry;
          assert.ok("height" in shape);
          const { translation: p, rotation } = part.transform;
          const d = AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 0, y: shape.height / 2, z: 0 });
          const sole = nearest([p.x + d.x, p.y + d.y, p.z + d.z]);
          assert.ok(sole && sole.distance <= 1e-10, `${pastern} at ${end}: ${sole?.distance} m`);
        }
      }
    });

    test(`moving joins connect the ${detail} ${size} saddle panels to the deck and coat`, () => {
      const { publication, reader } = prepareArchetype(Equid.equid("equid", {
        ...EQUID_INPUTS[size], tack: EQUID_INPUTS.equipment.saddle, detail,
      }, 17), { tables: ["pose", "gap"] });
      const measure = measureArchetypeJoin(publication);
      const pose = requireArchetypeFixture(reader.read({ type: "pose", state: {} }));
      for (const side of ["left", "right"])
        for (const [piece, deck] of [["pan", "saddle"], ["waist", "saddle-twist"]] as const) {
          const panel = `saddle-panel-${piece}-${side}`;
          const solid = requireArchetypeFixture(reader.read({
            type: "gap", state: {}, from: [panel], to: ["trunk"],
          }));
          assert.ok(solid.metres <= 1e-10, `${panel} clears the barrel by ${solid.metres} m`);
          for (const other of [deck, "skin"]) {
            const join = measure(pose, panel, other);
            assert.ok(join.gap <= 1e-10, `${panel} misses ${other} by ${join.gap} m`);
          }
        }
    });
  }
