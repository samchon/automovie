import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieModelPart,
  IAutoMovieModelPlace,
  IAutoMoviePart,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { KERB_BANDS } from "../../internal/street-fixtures/KERB_BANDS";
import { archetypeRange } from "../../internal/test/archetypes/archetypeRange";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeBollard } from "../../models/architecture/structure/AutoMovieArchetypeBollard";
import { AutoMovieArchetypeCrowdBarrier } from "../../models/architecture/structure/AutoMovieArchetypeCrowdBarrier";
import { AutoMovieArchetypeKerb } from "../../models/architecture/structure/AutoMovieArchetypeKerb";
import { AutoMovieArchetypeLampPost } from "../../models/architecture/structure/AutoMovieArchetypeLampPost";
import { AutoMovieArchetypeSignPost } from "../../models/architecture/structure/AutoMovieArchetypeSignPost";
import { AutoMovieArchetypeTrafficCone } from "../../models/architecture/structure/AutoMovieArchetypeTrafficCone";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { OBSTACLE_INPUTS } from "./internal/OBSTACLE_INPUTS";
import { STREET_INPUTS } from "./internal/STREET_INPUTS";

const INCH: number = AutoMovieArchetypeUnits.INCH;
const FOOT: number = AutoMovieArchetypeUnits.FOOT;
// A millimetre, the tolerance of a placed contact.
const MM: number = 1e-3;

const near = (
  actual: number,
  expected: number,
  label: string,
  within: number = MM,
): void =>
  assert.ok(
    Math.abs(actual - expected) <= within,
    `${label}: ${actual} is not ${expected}`,
  );

function spanLineOf(site: IAutoMovieModelPlace): { length: number; diameter: number } {
  const surface = site.surface;
  assert.ok(surface !== undefined && surface.type === "line", `${site.id} is not a line site`);
  const [a, b] = surface.points;
  assert.ok(a !== undefined && b !== undefined, `${site.id} lacks endpoints`);
  return {
    length: Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z),
    diameter: 2 * surface.radius,
  };
}

function worldMeshPoints(part: IAutoMovieModelPart): IAutoMovieVector3[] {
  assert.equal(part.geometry.type, "mesh");
  if (part.geometry.type !== "mesh") throw new Error("unreachable");
  const t: IAutoMovieVector3 = part.transform?.translation ?? { x: 0, y: 0, z: 0 };
  const q = part.transform?.rotation ?? { x: 0, y: 0, z: 0, w: 1 };
  const { positions } = part.geometry.mesh;
  const out: IAutoMovieVector3[] = [];
  for (let i = 0; i < positions.length; i += 3) {
    const local = AutoMovieGeometryVector3.create(
      positions[i]!,
      positions[i + 1]!,
      positions[i + 2]!,
    );
    out.push(
      part.transform === null
        ? local
        : AutoMovieGeometryVector3.add(t, AutoMovieGeometryQuaternion.rotateVector(q, local)),
    );
  }
  return out;
}

function partSpan(
  part: IAutoMovieModelPart,
  axis: "x" | "y" | "z",
): readonly [number, number] {
  const dir: IAutoMovieVector3 = { x: 0, y: 0, z: 0, [axis]: 1 };
  const t: IAutoMovieVector3 = part.transform?.translation ?? { x: 0, y: 0, z: 0 };
  const q = part.transform?.rotation ?? { x: 0, y: 0, z: 0, w: 1 };
  const centre: number = t[axis];
  const localDir = AutoMovieGeometryQuaternion.rotateVector(
    { x: -q.x, y: -q.y, z: -q.z, w: q.w },
    dir,
  );
  if (part.geometry.type === "mesh") {
    let low = Infinity;
    let high = -Infinity;
    for (const world of worldMeshPoints(part)) {
      if (world[axis] < low) low = world[axis];
      if (world[axis] > high) high = world[axis];
    }
    return [low, high];
  }
  if (part.geometry.type === "primitive") {
    const { shape } = part.geometry;
    if (shape.type === "box") {
      const half =
        Math.abs(localDir.x) * (shape.width / 2) +
        Math.abs(localDir.y) * (shape.height / 2) +
        Math.abs(localDir.z) * (shape.depth / 2);
      return [centre - half, centre + half];
    }
    if (shape.type === "cylinder") {
      const perp = Math.hypot(localDir.x, localDir.z);
      const half = Math.abs(localDir.y) * (shape.height / 2) + perp * shape.radius;
      return [centre - half, centre + half];
    }
    if (shape.type === "capsule") {
      const half = Math.abs(localDir.y) * (shape.height / 2) + shape.radius;
      return [centre - half, centre + half];
    }
    if (shape.type === "sphere") {
      return [centre - shape.radius, centre + shape.radius];
    }
    if (shape.type === "cone") {
      const perp = Math.hypot(localDir.x, localDir.z);
      const base = localDir.y * (shape.height / 2);
      const apex = -localDir.y * (shape.height / 2);
      return [
        centre + Math.min(base - perp * shape.radius, apex),
        centre + Math.max(base + perp * shape.radius, apex),
      ];
    }
  }
  throw new Error(`Unsupported geometry on ${part.id}`);
}

function inspectPart(part: IAutoMoviePart) {
  const fixture = openPartFixture({ item: part });
  try {
    const ref = { type: "reference", target: "part-model", id: "item" } as const;
    const scene = requireArchetypeFixture(
      fixture.compiler.model.product(ref, { type: "scene" }),
    );
    const affordances = requireArchetypeFixture(
      fixture.compiler.model.product(ref, { type: "affordances" }),
    );
    const extent = fixture.extent("item");
    const mass = fixture.weigh("item").mass;
    const spanOf = (
      axis: "x" | "y" | "z",
      match?: RegExp,
    ): readonly [number, number] => {
      if (match === undefined) return [extent.min[axis], extent.max[axis]];
      const matched = scene.parts.filter(({ id }) => match.test(id));
      assert.ok(matched.length > 0, `no part matching ${match}`);
      let low = Infinity;
      let high = -Infinity;
      for (const one of matched) {
        const [a, b] = partSpan(one, axis);
        if (a < low) low = a;
        if (b > high) high = b;
      }
      return [low, high];
    };
    const sizeOf = (axis: "x" | "y" | "z", match?: RegExp): number => {
      const [low, high] = spanOf(axis, match);
      return high - low;
    };
    return { scene, affordances, mass, spanOf, sizeOf };
  } finally {
    fixture.close();
  }
}

describe("a bollard", (): void => {
  // Reliance R-1007: each pipe size with its own mass.
  test.each([["R-1007-04", 4.5, 76], ["R-1007-10", 10.75, 284]] as const)(
    "is %s with its own pipe and mass and a post bar as tall as it stands",
    (named, inches, pounds): void => {
      const bollard = inspectPart(AutoMovieArchetypeBollard.part({ model: named }));
      near(bollard.sizeOf("x"), inches * INCH, "pipe");
      near(bollard.mass, pounds * AutoMovieArchetypeUnits.POUND, "mass", 1e-6);
      near(spanLineOf(bollard.affordances.find(({ id }) => id === "post")!).length, 36 * INCH, "bar");
    },
  );
});

describe("a crowd barrier", (): void => {
  const input = { ...AutoMovieArchetypeCrowdBarrier.REFERENCE, ...OBSTACLE_INPUTS.crowdBarrier };
  const barrier = inspectPart(AutoMovieArchetypeCrowdBarrier.part(OBSTACLE_INPUTS.crowdBarrier));
  const { length, tube, spacing } = input;
  const inner: number = length - 2 * tube;
  const centre = (match: RegExp): number => {
    const [low, high] = barrier.spanOf("x", match);
    return (low + high) / 2;
  };

  test("spaces as many pickets as fit evenly between its two posts", (): void => {
    const picketIds = [
      ...new Set(
        barrier.scene.parts
          .map(({ id }) => /\/(picket-\d+)/.exec(id)?.[1])
          .filter((name): name is string => name !== undefined),
      ),
    ];
    const count: number = Math.floor(inner / spacing) - 1;
    assert.equal(picketIds.length, count);
    const at: number[] = picketIds
      .map((name) => centre(new RegExp(`/${name}(?:"|$|\\/)`)))
      .sort((a, b) => a - b);
    at.forEach((x: number, k: number): void =>
      near(x, -inner / 2 + (inner * (k + 1)) / (count + 1), `picket ${k}`, 1e-9),
    );
    const postIds = [
      ...new Set(
        barrier.scene.parts
          .map(({ id }) => /\/(post-[a-z]+)/.exec(id)?.[1])
          .filter((name): name is string => name !== undefined),
      ),
    ];
    assert.equal(postIds.length, 2);
    for (const name of postIds)
      near(Math.abs(centre(new RegExp(`/${name}(?:"|$|\\/)`))), length / 2 - tube / 2, "post", 1e-9);
  });

  test("grips its top rail along the length between the posts", (): void => {
    const rail = spanLineOf(barrier.affordances.find((site) => site.id === "rail")!);
    near(rail.diameter, tube, "diameter", 1e-12);
    near(rail.length, inner, "length", 1e-9);
  });
});

describe("a step and a kerb", (): void => {
  test("stand on the ground with their backs at the origin", (): void => {
    const step = inspectPart(
      AutoMovieArchetypeKerb.part({
        kind: "step",
        length: 1,
        height: 0.196,
        depth: 0.254,
        mass: 60,
      }),
    );
    for (const [along, low, high] of [
      ["x", -0.5, 0.5],
      ["y", 0, 0.196],
      ["z", 0, 0.254],
    ] as const) {
      near(step.spanOf(along)[0], low, `${along} low`, 1e-12);
      near(step.spanOf(along)[1], high, `${along} high`, 1e-12);
    }
    near(step.mass, 60, "mass", 1e-12);
  });

  test("offer the HB2 unit's top and its front edge", (): void => {
    const kerb = inspectPart(AutoMovieArchetypeKerb.part({ kind: "kerb", height: 0.12 }));
    const [bottom, crown] = kerb.spanOf("y");
    near(crown - bottom, 0.255, "full HB2", 1e-12);
    near(bottom, -0.135, "bedded depth", 1e-12);
    const top = kerb.affordances.find(({ id }) => id === "top")!;
    near(top.frame.translation.y, 0.12, "top", 1e-12);
    near(top.frame.translation.z, 0.0625, "middle", 1e-12);
    near(top.width!, archetypeRange(KERB_BANDS.kerb.length!).minimum, "width", 1e-12);
    near(top.depth!, archetypeRange(KERB_BANDS.kerb.depth!).minimum, "depth", 1e-12);
    const edge = kerb.affordances.find(({ id }) => id === "edge")!;
    near(edge.frame.translation.y, 0.12, "edge height", 1e-12);
    near(edge.frame.translation.z, archetypeRange(KERB_BANDS.kerb.depth!).minimum, "edge front", 1e-12);
    near(spanLineOf(edge).length, archetypeRange(KERB_BANDS.kerb.length!).minimum, "edge length", 1e-12);
    refusePart(AutoMovieArchetypeKerb.part({ kind: "kerb", height: 0 }), /height/);
  });
});

describe("a lamp post", (): void => {
  // Wave's 12 ft shaft on its 9 1/4 in base under Sternberg's luminaire.
  test("carries its published luminaire and base, with a post bar above the base", (): void => {
    const lamp = inspectPart(AutoMovieArchetypeLampPost.part({ ...STREET_INPUTS.lampPost }));
    near(lamp.sizeOf("x", /\/luminaire/), 21 * INCH, "luminaire width");
    near(lamp.sizeOf("y", /\/luminaire/), 40 * INCH, "luminaire height");
    near(lamp.sizeOf("x", /\/base(?:"|$|\/)/), 9.25 * INCH, "base");
    near(lamp.sizeOf("y", /\/base(?:"|$|\/)/), 11.875 * INCH, "base height");
    near(
      spanLineOf(lamp.affordances.find(({ id }) => id === "post")!).length,
      12 * FOOT - lamp.spanOf("y", /\/base(?:"|$|\/)/)[1],
      "bar",
    );
  });
});

describe("a STOP sign post", (): void => {
  test("draws the MUTCD's two octagons on a 2 in post with their lower edge at 7 ft", (): void => {
    for (const [model, inches] of [
      ["STOP 30 in", 30],
      ["STOP 36 in", 36],
    ] as const) {
      const sign = inspectPart(
        AutoMovieArchetypeSignPost.part({ ...STREET_INPUTS.signPost, model }),
      );
      near(sign.sizeOf("x", /\/sign(?:"|$|\/)/), inches * INCH, `${model} width`);
      near(sign.spanOf("y", /\/sign(?:"|$|\/)/)[0], 7 * FOOT, `${model} bottom`);
      near(sign.sizeOf("x", /\/post(?:"|$|\/)/), 2 * INCH, `${model} post`);
      near(spanLineOf(sign.affordances.find(({ id }) => id === "post")!).length, 7 * FOOT, `${model} bar`);
      const face = sign.affordances.find(({ id }) => id === "face")!;
      near(face.width!, inches * INCH, `${model} face width`);
      near(face.depth!, inches * INCH, `${model} face height`);
      // A regular octagon: eight corners equally far out, 45 degrees apart.
      const signParts = sign.scene.parts.filter(({ id }) => /\/sign(?:"|$|\/)/.test(id));
      const signPoints = signParts.flatMap(worldMeshPoints);
      const maxZ = Math.max(...signPoints.map(({ z }) => z));
      const centreY = 7 * FOOT + (inches * INCH) / 2;
      const frontCorners = signPoints.filter(({ z }) => Math.abs(z - maxZ) <= 1e-9);
      const unique: { x: number; y: number }[] = [];
      for (const p of frontCorners) {
        const py = p.y - centreY;
        if (!unique.some((q) => Math.hypot(q.x - p.x, q.y - py) <= 1e-6)) {
          unique.push({ x: p.x, y: py });
        }
      }
      assert.equal(unique.length, 8, model);
      const radius: number = (inches * INCH) / 2 / Math.cos(Math.PI / 8);
      const angles: number[] = unique
        .map((point): number => Math.atan2(point.y, point.x))
        .sort((a, b) => a - b);
      angles.forEach((angle: number, k: number): void =>
        near(angle, -Math.PI + Math.PI / 8 + (k * Math.PI) / 4, model, 1e-9),
      );
      for (const point of unique)
        near(Math.hypot(point.x, point.y), radius, `${model} corner`, 1e-9);
    }
  });
});

describe("a traffic cone", (): void => {
  test("offers a handle at its top", (): void => {
    // Brimar's 28 in cone.
    const cone = inspectPart(
      AutoMovieArchetypeTrafficCone.part({ ...STREET_INPUTS.trafficCone, model: "cone 28 in" }),
    );
    near(cone.sizeOf("x", /\/base(?:"|$|\/)/), 13.4 * INCH, "base");
    near(cone.sizeOf("x", /\/cone-1(?:"|$|\/)/), 9.8 * INCH, "foot");
    near(cone.mass, 7 * AutoMovieArchetypeUnits.POUND, "mass", 1e-9);
    near(cone.spanOf("y")[1], 28 * INCH, "height");
    near(cone.affordances.find(({ id }) => id === "top")!.frame.translation.y, 28 * INCH, "handle");
  });
});
