import { AutoMovieCoreMeshCrossingQuery } from "@automovie/core";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieHumanBodyLaw } from "../../../generation/anatomy/AutoMovieHumanBodyLaw";
import { AutoMovieHumanPreparedSkin } from "../../../skeleton/skin/AutoMovieHumanPreparedSkin";
import { F_AVERAGE } from "../../test/people/F_AVERAGE";
import { F_SMALL } from "../../test/people/F_SMALL";
import { M_AVERAGE } from "../../test/people/M_AVERAGE";
import { M_LARGE } from "../../test/people/M_LARGE";

for (const [name, person] of Object.entries({ F_SMALL, M_LARGE }))
  test(`${name} closes the original head and upper arm tapes`, () => {
    const definition = AutoMovieHumanBodyLaw.define(person.params);
    assert.ok(definition.success);
    assert.deepEqual(definition.value.diagnostics, []);
  });

for (const [name, person] of Object.entries({ F_AVERAGE, M_AVERAGE }))
  test(`${name} fits the master archive with both eyes and no crossing`, () => {
    const definition = AutoMovieHumanBodyLaw.define(person.params);
    assert.ok(definition.success);
    const body = definition.value;
    const { mesh, frames, options } = AutoMovieHumanPreparedSkin.bodyInputs(body, "master");
    const { positions, indices } = mesh;
    assert.ok(positions.length <= 3 * 100_000);
    const geometry = { positions, indices, normals: null, uvs: null, skin: null };
    assert.deepEqual(AutoMovieCoreMeshCrossingQuery.prepareSelf(geometry)(positions).crossings, []);
    const skin = AutoMovieHumanPreparedSkin.prepare(mesh, frames, options);
    const id = AutoMovieHumanPreparedSkin.identity(mesh, frames, options);
    const bytes = AutoMovieHumanPreparedSkin.encode(skin, id, 15 * 1024 * 1024);
    const decoded = AutoMovieHumanPreparedSkin.decode(bytes, id, bytes.length);
    assert.deepEqual(decoded.coordinates, skin.coordinates);
    assert.equal(decoded.eyeMeshes.length, 2);
    assert.ok(decoded.bodyMesh.indices);
    assert.equal(new Set(decoded.bodyMesh.indices).size * 3, decoded.coordinates.length);
  });
