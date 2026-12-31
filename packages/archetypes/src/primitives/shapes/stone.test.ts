import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePart, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypePart } from "../assembly";
import { AutoMovieArchetypeStone } from "./AutoMovieArchetypeStone";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import type { IPartProducts } from "../../internal/test/part-changes/IPartProducts";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";

const compiler = new AutoMovieCompiler();
afterAll((): void => {
  compiler.close();
});

const MATTER = { material: "stone", weight: { type: "density", kgPerM3: 1 } } as const;
const SEED = "0123456789ABCDEF";

function compile(part: IAutoMoviePart | IAutoMoviePartUse, label: string): IPartProducts {
  const result = readPartProducts(compiler, part);
  assert.deepEqual(result.errors, [], label);
  return result;
}

function rotated(part: IAutoMoviePart): IAutoMoviePart {
  return AutoMovieArchetypePart.assemble({
    base: "rig",
    uses: {
      rig: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
        mount: {
          frame: {
            type: "turns",
            xyz: [0, 0, 0],
            turns: [{ axis: "z", degrees: 90 }],
          },
          accepts: "both",
        },
      })),
      part: AutoMovieArchetypePart.use(part),
    },
    joins: { mount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "mount"), AutoMovieArchetypePart.ref("part", "base")) },
  });
}

test("stone part places a faceted solid on its flat base", (): void => {
  const result = compile(
    AutoMovieArchetypeStone.part({
      matter: MATTER,
      diameter: 0.2,
      height: 0.1,
      breadth: 0.15,
      corners: 8,
      seed: SEED,
    }),
    "stone numeric",
  );
  assert.ok(result.bounds !== null);
  assertNear(result.bounds.size.x, 0.2, "stone diameter along X");
  assertNear(result.bounds.size.y, 0.1, "stone height along Y");
  assertNear(result.bounds.size.z, 0.15, "stone breadth along Z");
  assertNear(result.bounds.min.y, 0, "stone base at Y zero");
  assertTriple(result.ports!.base!.xyz, [0, 0, 0], "stone base port origin");
  assert.ok(result.weight!.mass > 0);
});

test("stone part binds symbolic dimension and count inputs", (): void => {
  const result = compile(
    AutoMovieArchetypePart.use(
      AutoMovieArchetypeStone.part({
        matter: MATTER,
        diameter: { dimension: "diameter" },
        height: { dimension: "height" },
        breadth: { dimension: "breadth" },
        corners: { dimension: "corners" },
        seed: SEED,
      }),
      {
        draw: {
          family: "stone-symbolic",
          units: { diameter: "m", height: "m", breadth: "m", corners: "" },
          fixed: { diameter: 0.3, height: 0.12, breadth: 0.24, corners: 10 },
        },
      },
    ),
    "stone symbolic",
  );
  assert.ok(result.bounds !== null);
  assertNear(result.bounds.size.x, 0.3, "symbolic stone diameter");
  assertNear(result.bounds.size.y, 0.12, "symbolic stone height");
  assertNear(result.bounds.size.z, 0.24, "symbolic stone breadth");
});

test("stone part compiles in mirrored and rotated occurrences", (): void => {
  const stone = AutoMovieArchetypeStone.part({
    matter: MATTER,
    diameter: 0.2,
    height: 0.1,
    breadth: 0.15,
    seed: SEED,
  });
  const base = compile(stone, "stone base");
  const mirror = compile(AutoMovieArchetypePart.use(stone, { mirror: "x" }), "stone mirror");
  assertNear(mirror.weight!.mass, base.weight!.mass, "mirror keeps the stone mass");
  const turn = compile(rotated(stone), "stone rotated");
  assert.ok(turn.bounds !== null);
  assertNear(turn.bounds.size.x, 0.1, "rotated stone height along X");
  assertNear(turn.bounds.size.y, 0.2, "rotated stone diameter along Y");
  assertNear(turn.bounds.size.z, 0.15, "rotated stone breadth along Z");
});

test("stone faulty height and corner count pass unchanged to ordered findings", (): void => {
  const part = AutoMovieArchetypeStone.part({
    matter: MATTER,
    diameter: 0.2,
    height: -0.1,
    corners: 2,
    seed: SEED,
  });
  const shape = part.element.shape;
  assert.ok(shape.type === "stone");
  assert.equal(shape.height, -0.1);
  assert.equal(shape.corners, 2);
  const result = readPartProducts(compiler, part);
  assert.ok(result.errors.some(({ path }) => path.endsWith("height")), JSON.stringify(result.errors));
  assert.ok(result.errors.some(({ path }) => path.endsWith("corners")), JSON.stringify(result.errors));
  const good = compile(
    AutoMovieArchetypeStone.part({ matter: MATTER, diameter: 0.2, seed: SEED }),
    "stone healthy sibling",
  );
  assert.ok(good.weight!.mass > 0);
});
