import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMesh,
  IAutoMovieMeshDeformationField,
  IAutoMovieMeshDeformationInfluence,
  IAutoMovieVector3,
} from "@automovie/interface";

import { createMeshDeformer } from "./createMeshDeformer";

// The legacy host's tolerance and refusal helpers, inlined.
function nclose(a: number, b: number, eps: number = 1e-6): boolean {
  return Math.abs(a - b) <= eps;
}

function throwsError(task: () => unknown, messageIncludes: string | readonly string[] = []): boolean {
  const fragments: readonly string[] = typeof messageIncludes === "string" ? [messageIncludes] : messageIncludes;
  try {
    task();
    return false;
  } catch (error) {
    return error instanceof Error && fragments.every((fragment: string): boolean => error.message.includes(fragment));
  }
}

/** The deformed mesh where nothing is wrong with it; what is told of it is thrown. */
function clean(
  fields: readonly IAutoMovieMeshDeformationField[],
): (mesh: IAutoMovieMesh, influence?: readonly IAutoMovieMeshDeformationInfluence[]) => IAutoMovieMesh {
  const deform = createMeshDeformer(fields);
  return (mesh: IAutoMovieMesh, influence?: readonly IAutoMovieMeshDeformationInfluence[]): IAutoMovieMesh => {
    const result = deform(mesh, influence);
    if (!result.success) throw new Error(result.errors.map(({ reason }) => reason).join("\n"));
    return result.value;
  };
}

// Ported from the legacy host geometry/meshDeformation.test.ts.
describe("createMeshDeformer", () => {
  test("gives the mesh as it comes out and names what is wrong with it", (): void => {
    const mesh: IAutoMovieMesh = {
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
      indices: [0, 1, 2],
      normals: [0, 0, 1, 0, 0, 1, 0, 0, 1],
      uvs: null,
      skin: null,
    };
    const push: IAutoMovieMeshDeformationField = {
      center: { x: 0, y: 0, z: 0 },
      radius: { x: 0.25, y: 0.25, z: 0.25 },
      displacement: { x: 2, y: 2, z: 0 },
      stretch: { x: 0, y: 0, z: 0 },
    };
    const told = (
      fields: readonly IAutoMovieMeshDeformationField[],
      input: IAutoMovieMesh = mesh,
      influence?: readonly IAutoMovieMeshDeformationInfluence[],
    ): { value: IAutoMovieMesh | null; findings: [string, unknown][] } => {
      const result = createMeshDeformer(fields)(input, influence);
      assert.ok(!result.success);
      return { value: result.value, findings: result.errors.map(({ path, value }) => [path, value]) };
    };

    // The first corner passes the opposite edge: the triangle is given turned.
    const turned = told([push]);
    assert.deepEqual(turned.value?.positions, [2, 2, 0, 1, 0, 0, 0, 1, 0]);
    assert.deepEqual(turned.findings, [["$input.fields", [0]]]);

    // A field without a size moves nothing, and the others still do.
    const radius = { x: 0, y: 1, z: 1 };
    const still = told([{ ...push, radius }]);
    assert.deepEqual(still.value, mesh);
    assert.deepEqual(still.findings, [["$input.fields[0].radius", radius]]);

    // A vertex that leaves the range of numbers stays in its place.
    const M: number = Number.MAX_VALUE;
    const far: IAutoMovieMeshDeformationField = { ...push, displacement: { x: 0, y: 0, z: M } };
    const kept = told([far, far]);
    assert.deepEqual(kept.value, mesh);
    assert.deepEqual(kept.findings, [["$input.fields", [0]]]);

    // Stretched by -2 at its centre, the surface is mirrored there and stands.
    const mirrored = told([{ ...push, displacement: { x: 0, y: 0, z: 0 }, stretch: { x: -2, y: 0, z: 0 } }], { ...mesh, indices: [] });
    assert.deepEqual(mirrored.value?.positions, mesh.positions);
    assert.deepEqual(mirrored.findings, [["$input.fields", [0]]]);

    // A weight beyond its range counts as the nearest one within it.
    const lift: IAutoMovieMeshDeformationField = { ...push, displacement: { x: 0, y: 0, z: 0.1 } };
    const flat = { x: 0, y: 0, z: 0 };
    const wide = told([lift], mesh, [1.5, 1, 1].map((weight: number) => ({ weight, gradient: flat })));
    assert.deepEqual(wide.value, clean([lift])(mesh));
    assert.deepEqual(wide.findings, [["$input.influence", [0]]]);

    // Two vertices of one source that part keep no source.
    const alias: IAutoMovieMesh = {
      ...mesh,
      positions: [...mesh.positions, 0, 0, 0],
      normals: [...mesh.normals!, 0, 0, 1],
      physicalVertices: {
        sources: [0, 1, 2].map((id: number) => ({ domain: "sheet", id })),
        vertices: [0, 1, 2, 0],
      },
    };
    const parted = told([lift], alias, [1, 1, 1, 0].map((weight: number) => ({ weight, gradient: flat })));
    assert.equal(parted.value?.positions[2], 0.1);
    assert.equal(parted.value?.positions[11], 0);
    assert.equal(parted.value?.physicalVertices, undefined);
    assert.deepEqual(parted.findings.map(([path]) => path), ["$input.mesh.physicalVertices"]);

    // Without whole triangles there is no mesh to give.
    assert.equal(told([], { ...mesh, indices: [0, 1] }).value, null);
  });

  test("detects triangle inversion and preserves orientation under valid deformation and scaling", (): void => {
    const mesh: IAutoMovieMesh = {
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
      indices: [0, 1, 2],
      normals: [0, 0, 1, 0, 0, 1, 0, 0, 1],
      uvs: null,
      skin: null,
    };
    function field(d: number): IAutoMovieMeshDeformationField {
      return {
        center: { x: 0, y: 0, z: 0 },
        radius: { x: 0.25, y: 0.25, z: 0.25 },
        displacement: { x: d, y: d, z: 0 },
        stretch: { x: 0, y: 0, z: 0 },
      };
    }
    const flipped: number[] = Array.from(mesh.normals!).map((v: number): number => -v);

    const before: string = JSON.stringify(mesh);
    for (const [label, variant] of [
      ["indexed", mesh],
      ["non-indexed", { ...mesh, indices: null }],
      ["normal-free", { ...mesh, normals: null }],
      ["reversed", { ...mesh, indices: [2, 1, 0], normals: flipped }],
      ["flipped normals", { ...mesh, normals: flipped }],
    ] satisfies [string, IAutoMovieMesh][]) {
      const p: ArrayLike<number> = clean([
        field(0.2),
      ])(variant).positions;
      assert(
        nclose(
          (p[3]! - p[0]!) * (p[7]! - p[1]!) - (p[4]! - p[1]!) * (p[6]! - p[0]!),
          0.6,
          1e-6,
        ),
        `${label} area`,
      );
      assert(
        throwsError(
          (): unknown =>
            clean([field(0.5)])(variant),
          "nonzero source and output area without overflow",
        ),
        `${label} collapse`,
      );
      assert(
        throwsError(
          (): unknown =>
            clean([field(2)])(variant),
          "opposes its transported surface orientation",
        ),
        `${label} reversal`,
      );
    }
    assert.deepStrictEqual(JSON.stringify(mesh), before, "input kept");

    const turned: IAutoMovieMesh = clean([
      {
        ...field(0),
        radius: { x: 1000, y: 1000, z: 1000 },
        stretch: { x: 0, y: -2, z: -2 },
      },
    ])(mesh);
    assert(
      nclose(turned.positions[7]!, 1 - 2 * (1 - 1 / 1000 ** 2) ** 3, 1e-6) &&
        turned.positions[7]! < 0 &&
        turned.normals![2]! < 0,
      "half turn",
    );

    const identity = clean([]);
    const tiny: IAutoMovieMesh = {
      ...mesh,
      positions: mesh.positions.map((v: number): number => v * 1e-80),
    };
    assert.deepStrictEqual(identity(tiny).positions, tiny.positions, "tiny");
    assert.deepStrictEqual(
      clean([field(2)])({
        ...mesh,
        indices: [],
      }).positions,
      [2, 2, 0, 1, 0, 0, 0, 1, 0],
      "no faces",
    );
    assert.deepStrictEqual(
      identity({
        positions: [],
        normals: null,
        indices: null,
        uvs: null,
        skin: null,
      }).positions,
      [],
      "empty",
    );

    for (const [label, invalid] of [
      ["two coordinates", { ...mesh, positions: [0, 0] }],
      ["two indices", { ...mesh, indices: [0, 1] }],
      ["index 0.5", { ...mesh, indices: [0, 1, 0.5] }],
      ["index -1", { ...mesh, indices: [0, 1, -1] }],
      ["index 3", { ...mesh, indices: [0, 1, 3] }],
      ["one normal", { ...mesh, normals: [0, 0, 1] }],
      ["one point", { ...mesh, indices: null, positions: [0, 0, 0] }],
      ["collinear", { ...mesh, positions: [0, 0, 0, 1, 0, 0, 2, 0, 0] }],
      [
        "1e200",
        {
          ...mesh,
          positions: mesh.positions.map((v: number): number => v * 1e200),
        },
      ],
    ] satisfies [string, IAutoMovieMesh][])
      assert(
        throwsError((): unknown => identity(invalid), "Mesh deformation"),
        label,
      );
    assert(
      throwsError(
        (): unknown =>
          clean([field(1e308)])(mesh),
        "nonzero source and output area without overflow",
      ),
      "area overflow",
    );

  });

  test("applies supported fields and copies unaffected data without losing finite extremes", (): void => {
    const triangle: IAutoMovieMesh = {
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
      indices: [0, 1, 2],
      normals: [0, 0, 1, 0, 0, 1, 0, 0, 1],
      uvs: null,
      skin: null,
    };

    for (const stretch of [1e150, 1e155]) {
      const apply = clean([
        {
          center: { x: 0, y: 0, z: 0 },
          radius: { x: 1e160, y: 1e160, z: 1e160 },
          displacement: { x: 0, y: 0, z: 0 },
          stretch: { x: stretch, y: 0, z: 0 },
        },
      ]);
      assert.deepStrictEqual(
        apply(triangle).normals,
        triangle.normals,
        `normals ${stretch}`,
      );
      assert.deepStrictEqual(
        apply({ ...triangle, normals: null }).normals,
        null,
        `no normals ${stretch}`,
      );
    }

    for (const radius of [1, 1e-200, 1e160])
      for (const amount of [0, 0.1]) {
        const influence: IAutoMovieMeshDeformationField = {
          center: { x: 0, y: 0, z: 0 },
          radius: { x: radius, y: radius, z: radius },
          displacement: { x: 0, y: 0, z: amount * radius },
          stretch: { x: 0, y: 0, z: 0 },
        };
        const result: IAutoMovieMesh = clean(
          [influence],
        )({
          positions: [radius / 2, 0, 0, 0, 0, 0],
          indices: [],
          normals: [0, 0, 1, 0, 0, 1],
          uvs: null,
          skin: null,
        });
        const slope: number = (amount * 27) / 16;
        assert(
          nclose(result.positions[2]! / radius, (amount * 27) / 64, 1e-12),
          `height ${radius}/${amount}`,
        );
        assert(
          nclose(result.normals![0]!, slope / Math.hypot(slope, 1), 1e-12),
          `normal x ${radius}/${amount}`,
        );
        assert(
          nclose(result.normals![2]!, 1 / Math.hypot(slope, 1), 1e-12),
          `normal z ${radius}/${amount}`,
        );
        assert.deepStrictEqual(
          result.normals!.slice(3),
          [0, 0, 1],
          `centre ${radius}/${amount}`,
        );
      }

    const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const field: IAutoMovieMeshDeformationField = {
      center: { ...zero },
      radius: { x: 2, y: 2, z: 2 },
      displacement: { x: 0, y: 0, z: 1 },
      stretch: { ...zero },
    };
    const line: IAutoMovieMesh = {
      positions: [0, 0, 0, 1, 0, 0, 2, 0, 0, 3, 0, 0, 0, 1, 0],
      indices: [0, 1, 4],
      normals: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1],
      uvs: new Array(10).fill(0),
      skin: null,
    };
    const before: string = JSON.stringify(line);
    const apply = clean([field]);
    field.displacement.z = 100;
    const lifted: IAutoMovieMesh = apply(line);
    const length: number = Math.hypot(27 / 32, 1);
    assert(
      nclose(lifted.positions[2]!, 1, 1e-6) &&
        nclose(lifted.positions[5]!, 27 / 64, 1e-6) &&
        lifted.positions[8] === 0 &&
        lifted.positions[11] === 0,
      "heights",
    );
    assert(
      nclose(lifted.normals![3]!, 27 / 32 / length, 1e-6) &&
        nclose(lifted.normals![4]!, 0, 1e-6) &&
        nclose(lifted.normals![5]!, 1 / length, 1e-6),
      "inverse-transpose normal",
    );
    assert.deepStrictEqual(JSON.stringify(line), before, "input kept");
    assert(
      lifted.indices === line.indices &&
        lifted.uvs === line.uvs &&
        lifted.skin === line.skin,
      "attributes passed",
    );

    const outside: number[] = [
      2, 0, 0, -2, 0, 0, 0, 2, 0, 0, -2, 0, 0, 0, 2, 0, 0, -2, 1.6, 1.6, 0, 1.6,
      0, 1.6, 0, 1.6, 1.6,
    ];
    assert.deepStrictEqual(
      apply({
        ...line,
        positions: outside,
        normals: null,
        indices: null,
        uvs: null,
      }).positions,
      outside,
      "outside support",
    );
    assert.deepStrictEqual(
      clean([])(line),
      line,
      "no fields",
    );
    assert.deepStrictEqual(
      apply({ ...line, normals: null }).normals,
      null,
      "no normals",
    );
    assert.deepStrictEqual(
      apply({ positions: [], indices: [], normals: [], uvs: null, skin: null })
        .positions,
      [],
      "empty",
    );

    const base: IAutoMovieMeshDeformationField = {
      ...field,
      displacement: { x: 0, y: 0, z: 1 },
    };
    for (const radius of [
      { x: 0, y: 2, z: 2 },
      { x: -1, y: 2, z: 2 },
    ])
      assert(
        throwsError(
          (): unknown =>
            clean([{ ...base, radius }])(line),
          "vectors and strictly positive radii",
        ),
        `radius ${radius.x}`,
      );
    const M: number = Number.MAX_VALUE;
    const huge: IAutoMovieMeshDeformationField = {
      ...base,
      displacement: { x: 0, y: 0, z: M },
    };
    for (const [label, fields, reason] of [
      [
        "stretch -2",
        [{ ...base, displacement: zero, stretch: { x: -2, y: 0, z: 0 } }],
        "local surface orientation",
      ],
      [
        "stretch -1",
        [{ ...base, displacement: zero, stretch: { x: -1, y: 0, z: 0 } }],
        "local surface orientation",
      ],
      ["stretch MAX", [{ ...base, stretch: { x: M, y: M, z: M } }], "local surface orientation"],
      ["displacement MAX twice", [huge, huge], "must not overflow"],
    ] satisfies [string, IAutoMovieMeshDeformationField[], string][])
      assert(
        throwsError(
          (): unknown => clean(fields)(line),
          reason,
        ),
        label,
      );
    clean([
      { ...base, displacement: zero, stretch: { x: -0.99, y: 0, z: 0 } },
    ])(line);
  });

  test("transports deformer influence and normals across reflection and translation", (): void => {
    const mesh: IAutoMovieMesh = {
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
      normals: [0, 0, 1, 0, 0, 1, 0, 0, 1],
      indices: [0, 1, 2],
      uvs: null,
      skin: null,
    };
    const field: IAutoMovieMeshDeformationField = {
      center: { x: 0, y: 0, z: 0 },
      radius: { x: 2, y: 2, z: 2 },
      displacement: { x: 0, y: 0, z: 1 },
      stretch: { x: 0, y: 0, z: 0 },
    };
    const apply = clean([field]);
    function constant(weight: number): IAutoMovieMeshDeformationInfluence[] {
      return [0, 1, 2].map(() => ({ weight, gradient: { x: 0, y: 0, z: 0 } }));
    }

    const samples: IAutoMovieMeshDeformationInfluence[] = [0.25, 0.75, 0.25].map(
      (weight: number) => ({
        weight,
        gradient: { x: 0.5, y: 0, z: 0 },
      }),
    );
    const before: string = JSON.stringify(samples);
    const result: IAutoMovieMesh = apply(mesh, samples);
    const slope: number = (-0.75 * 27) / 32 + (0.5 * 27) / 64;
    assert(
      nclose(result.positions[2]!, 0.25, 1e-6) &&
        nclose(result.positions[5]!, (0.75 * 27) / 64, 1e-6),
      "heights",
    );
    assert(
      nclose(result.normals![0]!, -0.5 / Math.hypot(0.5, 1), 1e-6) &&
        nclose(result.normals![2]!, 1 / Math.hypot(0.5, 1), 1e-6),
      "centre normal",
    );
    assert(
      nclose(result.normals![3]!, -slope / Math.hypot(slope, 1), 1e-6) &&
        nclose(result.normals![5]!, 1 / Math.hypot(slope, 1), 1e-6),
      "product rule",
    );
    assert.deepStrictEqual(JSON.stringify(samples), before, "samples kept");

    assert.deepStrictEqual(apply(mesh, constant(0)), mesh, "zero mask");
    assert.deepStrictEqual(apply(mesh, constant(1)), apply(mesh), "unit mask");

    const reflect = clean([
      {
        ...field,
        displacement: { x: 0, y: 0, z: 0 },
        stretch: { x: -2, y: 0, z: 0 },
      },
    ]);
    assert(
      throwsError((): unknown => reflect(mesh), "local surface orientation"),
      "unmasked reflection",
    );
    assert(
      nclose(reflect(mesh, constant(0.25)).positions[3]!, 1 - (0.5 * 27) / 64, 1e-6),
      "moderated",
    );

    for (const [label, influence] of [
      ["none", []],
      ["below 0", constant(-0.01)],
      ["above 1", constant(1.01)],
    ] satisfies [string, IAutoMovieMeshDeformationInfluence[]][])
      assert(
        throwsError((): unknown => apply(mesh, influence), "Mesh influence"),
        label,
      );

    const translate = clean([
      {
        ...field,
        radius: { x: 1000, y: 1000, z: 1000 },
        displacement: { x: 2, y: 0, z: 0 },
      },
    ]);
    const origin: IAutoMovieMesh = {
      ...mesh,
      positions: [0, 0, 0],
      normals: null,
      indices: [],
    };
    translate(origin);
    translate(origin, [{ weight: 0.5, gradient: { x: -0.25, y: 0, z: 0 } }]);
    assert(
      throwsError(
        (): unknown =>
          translate(origin, [{ weight: 0.5, gradient: { x: -1, y: 0, z: 0 } }]),
        "local surface orientation",
      ),
      "mask reversal",
    );
  });
});
