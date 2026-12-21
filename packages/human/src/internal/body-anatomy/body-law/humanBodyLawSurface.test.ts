import { AutoMovieGeometryMeshCrossingQuery } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieHumanBodyAnatomy } from "../../../generation/anatomy/AutoMovieHumanBodyAnatomy";
import { AutoMovieHumanBodyLaw } from "../../../generation/anatomy/AutoMovieHumanBodyLaw";
import { AutoMovieHumanPreparedSkin } from "../../../skeleton/skin/AutoMovieHumanPreparedSkin";
import { deriveHumanLidMargins } from "../../eye-rig/deriveHumanLidMargins";
import { F_AVERAGE } from "../../test/people/F_AVERAGE";
import { F_SMALL } from "../../test/people/F_SMALL";
import { M_AVERAGE } from "../../test/people/M_AVERAGE";
import { M_LARGE } from "../../test/people/M_LARGE";
import { checkHumanGarmentSurface } from "../../test/skin-rig/checkHumanGarmentSurface";

for (const [name, person] of Object.entries({ F_SMALL, M_LARGE }))
  test(`${name} closes the original head and upper arm tapes`, () => {
    const definition = AutoMovieHumanBodyLaw.define(person.params);
    assert.ok(definition.success);
    assert.deepEqual(definition.value.diagnostics, []);
  });

for (const [name, person] of Object.entries({ F_AVERAGE, M_AVERAGE })) {
  // Each assertion can run alone. Together they share the same measured
  // person and the exact prepared skin used for archive publication.
  function build() {
    const definition = AutoMovieHumanBodyLaw.define(person.params);
    assert.ok(definition.success);
    const body = definition.value;
    const inputs = AutoMovieHumanPreparedSkin.bodyInputs(body, "master");
    let prepared: ReturnType<typeof AutoMovieHumanPreparedSkin.prepare> | undefined;
    return {
      ...inputs,
      read() {
        return prepared ??= AutoMovieHumanPreparedSkin.prepare(inputs.mesh, inputs.frames, inputs.options);
      },
    };
  }
  let current: ReturnType<typeof build> | undefined;
  test(`${name} fits the master archive with both eyes and no crossing`, () => {
    current ??= build();
    const { mesh, frames, options } = current;
    const { positions, indices } = mesh;
    const { margins } = deriveHumanLidMargins(mesh, options.lidMargins);
    assert.equal(margins.size, 2);
    for (const [sign, arcs] of margins) {
      const boundary = new Set(arcs.flat());
      assert.equal(boundary.size, arcs[0].length + arcs[1].length - 2);
      for (const vertex of boundary) {
        const owner = mesh.owners[mesh.coordinates[3 * vertex]!]!;
        assert.equal(Math.sign(positions[3 * vertex + 2]!), sign);
        assert.equal(mesh.coordinates[3 * vertex + 1], options.lidMargins![owner]!.posterior);
      }
    }
    assert.ok(positions.length <= 3 * 100_000);
    const geometry = { positions, indices, normals: null, uvs: null, skin: null };
    assert.deepEqual(AutoMovieGeometryMeshCrossingQuery.prepareSelf(geometry)(positions).crossings, []);
    const skin = current.read();
    const id = AutoMovieHumanPreparedSkin.identity(mesh, frames, options);
    const bytes = AutoMovieHumanPreparedSkin.encode(skin, id, 15 * 1024 * 1024);
    const decoded = AutoMovieHumanPreparedSkin.decode(bytes, id, bytes.length);
    assert.deepEqual(decoded.coordinates, skin.coordinates);
    assert.deepEqual(decoded.bodyMesh.indices, skin.bodyMesh.indices);
    assert.equal(decoded.eyeMeshes.length, 2);
    assert.deepEqual(decoded.lidMargins, skin.lidMargins);
    assert.ok(decoded.lidMargins);
    const instance = decoded.instantiate();
    const original = skin.instantiate();
    const neutral = instance.positions().slice();
    assert.deepEqual(neutral, original.positions());
    // The lining can fold through the opposite shelf even when both
    // rims move and the neutral skin is clear. Inspect the decoded
    // triangles spanning the pocket, its margin and the orbital wall.
    const lidTriangles: number[] = [];
    const triangles = decoded.bodyMesh.indices!;
    function lid(v: number): boolean {
      const owner = decoded.owners[decoded.coordinates[3 * v]!]!;
      return decoded.lidMargins![owner] !== undefined;
    }
    for (let i = 0; i < triangles.length; i += 3) {
      const a = triangles[i]!;
      const b = triangles[i + 1]!;
      const c = triangles[i + 2]!;
      if (lid(a) || lid(b) || lid(c)) lidTriangles.push(a, b, c);
    }
    assert.ok(lidTriangles.length > 0);
    const inspect = AutoMovieGeometryMeshCrossingQuery.prepareSelf({
      ...geometry, positions: Array.from(neutral), indices: lidTriangles,
    });
    let blink: typeof neutral;
    try {
      const phases = [inspect(neutral).crossings];
      for (const weight of [0.25, 0.5, 0.75, 1]) {
        const expressionWeights = { eyeBlinkLeft: weight, eyeBlinkRight: weight };
        for (const figure of [instance, original])
          assert.ok(figure.patch({ expressionWeights }).success);
        const positions = instance.positions();
        assert.deepEqual(positions, original.positions());
        phases.push(inspect(positions).crossings);
      }
      assert.deepEqual(phases, [[], [], [], [], []]);
      blink = instance.positions().slice();
    } finally {
      original.dispose();
      instance.dispose();
    }
    for (const [name, margin] of Object.entries(decoded.lidMargins)) {
      const owner = decoded.owners.indexOf(name);
      const front = new Map<number, number>();
      const back = new Map<number, number>();
      for (let i = 0; i < decoded.coordinates.length; i += 3) {
        if (decoded.coordinates[i] !== owner) continue;
        const station = decoded.coordinates[i + 1]!;
        if (station === margin.anterior) front.set(decoded.coordinates[i + 2]!, i / 3);
        if (station === margin.posterior) back.set(decoded.coordinates[i + 2]!, i / 3);
      }
      assert.ok(front.size > 2);
      assert.deepEqual(new Set(front.keys()), new Set(back.keys()));
      const phases = [...front.keys()].sort((a, b) => a - b);
      let upper = 0;
      let lower = 0;
      for (const [i, phase] of phases.entries()) {
        const a = 3 * front.get(phase)!;
        const b = 3 * back.get(phase)!;
        const next = 3 * front.get(phases[(i + 1) % phases.length]!)!;
        for (const other of [b, next])
          assert.ok(Math.hypot(
            blink[a]! - blink[other]!,
            blink[a + 1]! - blink[other + 1]!,
            blink[a + 2]! - blink[other + 2]!,
          ) > 0);
        const anterior = blink[a + 1]! - neutral[a + 1]!;
        const posterior = blink[b + 1]! - neutral[b + 1]!;
        upper = Math.min(upper, Math.max(anterior, posterior));
        lower = Math.max(lower, Math.min(anterior, posterior));
      }
      assert.ok(upper < 0 && lower > 0, `Both lid edges must move together on ${name}`);
    }
    for (const side of ["left", "right"])
      for (const band of ["Upper", "Lower"])
        assert.ok(decoded.skeleton.helpers?.some(({ bone }) => bone === `${side}${band}Lid`));
    assert.ok(decoded.bodyMesh.indices);
    assert.equal(new Set(decoded.bodyMesh.indices).size * 3, decoded.coordinates.length);
  });

  test(`${name} covers the required regions of the prepared wearer`, () => {
    current ??= build();
    checkHumanGarmentSurface(current.read(), name === "M_AVERAGE" ? "none" : "bra",
      AutoMovieHumanBodyAnatomy.resolve(person.params));
  });
}
