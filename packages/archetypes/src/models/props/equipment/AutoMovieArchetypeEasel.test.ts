import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { TABLETOP_INPUTS } from "../../../executable/cases/internal/TABLETOP_INPUTS";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeEasel } from "./AutoMovieArchetypeEasel";

const { mass: EASEL_MASS, ...EASEL_DIMS } = TABLETOP_INPUTS.easel;

describe("AutoMovieArchetypeEasel", (): void => {
  test("rests the canvas of its stated size on the ledge and faces its whole front toward -Z", (): void => {
    const fixture = openPartFixture({
      easel: AutoMovieArchetypeEasel.part({ ...EASEL_DIMS, kg: EASEL_MASS }),
    });
    try {
      const ref = { type: "reference", target: "part-model", id: "easel" } as const;
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "scene" }),
      );
      const affordances = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "affordances" }),
      );
      const reader = requireArchetypeFixture(
        fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }),
      );
      const partsOf = (name: string): string[] =>
        scene.parts.map(({ id }) => id).filter((id) => id === name || id.startsWith(`${name}:`));
      const { width, height } = TABLETOP_INPUTS.easel;
      const x = archetypeExtent(reader, "x", partsOf("canvas"));
      const y = archetypeExtent(reader, "y", partsOf("canvas"));
      const z = archetypeExtent(reader, "z", partsOf("canvas"));
      assert.ok(Math.abs(archetypeExtent(reader, "y", partsOf("ledge")).high - y.low) <= 1e-12, "on the ledge");
      const face = affordances.find((a) => a.id === "canvas");
      assert.ok(face !== undefined && face.surface?.type === "patch");
      assert.ok(Math.abs(face.frame.translation.z - z.low) <= 1e-12, "on the painted face");
      assert.ok(Math.abs(face.frame.translation.y - (y.low + y.high) / 2) <= 1e-12, "at the canvas' middle");
      assert.ok(Math.abs(AutoMovieGeometryQuaternion.rotateVector(face.frame.rotation, { x: 0, y: 1, z: 0 }).z + 1) <= 1e-12, "out along -Z");
      assert.ok(Math.abs(AutoMovieGeometryQuaternion.rotateVector(face.frame.rotation, { x: 1, y: 0, z: 0 }).x - 1) <= 1e-12, "X along +X");
      const xs = face.surface.outline.map(({ x: px }) => px);
      const zs = face.surface.outline.map(({ z: pz }) => pz);
      assert.ok(Math.abs(Math.max(...xs) - Math.min(...xs) - x.size) <= 1e-12 && Math.abs(x.size - width) <= 1e-12, "its width across");
      assert.ok(Math.abs(Math.max(...zs) - Math.min(...zs) - y.size) <= 1e-12 && Math.abs(y.size - height) <= 1e-12, "its height tall");
    } finally {
      fixture.close();
    }
  });

  test("stands both legs on the floor, beside and above the canvas", (): void => {
    const fixture = openPartFixture({
      easel: AutoMovieArchetypeEasel.part({ ...EASEL_DIMS, kg: EASEL_MASS }),
    });
    try {
      const ref = { type: "reference", target: "part-model", id: "easel" } as const;
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "scene" }),
      );
      const reader = requireArchetypeFixture(
        fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }),
      );
      const partsOf = (name: string): string[] =>
        scene.parts.map(({ id }) => id).filter((id) => id === name || id.startsWith(`${name}:`));
      const x = archetypeExtent(reader, "x", partsOf("canvas"));
      const y = archetypeExtent(reader, "y", partsOf("canvas"));
      for (const leg of ["leg-1", "leg1"]) {
        const height = archetypeExtent(reader, "y", partsOf(leg));
        assert.ok(Math.abs(height.low) <= 1e-12 && height.high > y.high, `${leg} from the floor above the canvas`);
      }
      assert.ok(
        archetypeExtent(reader, "x", partsOf("leg1")).high > x.high &&
          archetypeExtent(reader, "x", partsOf("leg-1")).low < x.low,
        "beside the canvas",
      );
    } finally {
      fixture.close();
    }
  });

  test("holds together and stands on three feet, whatever canvas it carries", (): void => {
    const cases = [
      { ...EASEL_DIMS, kg: EASEL_MASS },
      { width: 1.2, height: 1.5, centre: 1.1, kg: 9, canvasMass: 2.5, back: 0.8, bar: 0.045, depth: 0.035, rise: 0.05, ledge: 0.08 },
      { width: 0.18, height: 0.24, centre: 0.3, kg: 0.7, canvasMass: 0.1, back: 0.2, bar: 0.012, depth: 0.017, rise: 0.06, ledge: 0.03 },
    ];
    const fixture = openPartFixture(
      Object.fromEntries(cases.map((sizes, i) => [`e${i}`, AutoMovieArchetypeEasel.part(sizes)])),
    );
    try {
      cases.forEach((sizes, i) => {
        const id = `e${i}`;
        const ref = { type: "reference", target: "part-model", id } as const;
        const scene = requireArchetypeFixture(
          fixture.compiler.model.product(ref, { type: "scene" }),
        );
        const reader = requireArchetypeFixture(
          fixture.compiler.model.prepare(ref, { tables: ["extent", "gap", "distance"], sites: [] }),
        );
        const partsOf = (name: string): string[] =>
          scene.parts.map(({ id: pid }) => pid).filter((pid) => pid === name || pid.startsWith(`${name}:`));
        const label: string = `canvas ${sizes.width} by ${sizes.height}`;
        for (const [part, other] of [
          ["canvas", "leg1"],
          ["canvas", "leg-1"],
          ["canvas", "ledge"],
          ["ledge", "leg1"],
          ["ledge", "leg-1"],
          ["crossbar", "leg1"],
          ["crossbar", "leg-1"],
        ] as const)
          // Two boxes square to the model touch where they overlap on each axis.
          for (const axis of ["x", "y", "z"] as const) {
            const one = archetypeExtent(reader, axis, partsOf(part));
            const two = archetypeExtent(reader, axis, partsOf(other));
            const apart = Math.max(one.low, two.low) - Math.min(one.high, two.high);
            assert.ok(apart <= 1e-9, `${label}: ${part} meets ${other}, ${apart} apart along ${axis}`);
          }
        const { metres } = requireArchetypeFixture(
          reader.read({ type: "gap", state: {}, from: partsOf("crossbar"), to: partsOf("legBack") }),
        );
        assert.ok(metres <= 1e-9, `${label}: the third leg hangs ${metres} from the crossbar`);
        for (const [leg, parts] of [
          ["leg-1", partsOf("leg-1")],
          ["leg1", partsOf("leg1")],
          ["legBack", [...partsOf("legBack"), ...partsOf("heel")]],
        ] as const)
          assert.ok(Math.abs(archetypeExtent(reader, "y", parts).low) <= 1e-9, `${label}: ${leg} on the floor`);
        const middle: number = fixture.weigh(id).centre[2];
        assert.ok(
          middle > archetypeExtent(reader, "z", partsOf("leg1")).low &&
            middle < archetypeExtent(reader, "z", [...partsOf("legBack"), ...partsOf("heel")]).high,
          `${label}: the mass centre at ${middle} lies between the feet`,
        );
      });
    } finally {
      fixture.close();
    }
  });

  test("folds the third leg against the other two", (): void => {
    const fixture = openPartFixture({
      easel: AutoMovieArchetypeEasel.part({ ...EASEL_DIMS, kg: EASEL_MASS }),
    });
    try {
      const ref = { type: "reference", target: "part-model", id: "easel" } as const;
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "scene" }),
      );
      const joints = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "joints" }),
      );
      const reader = requireArchetypeFixture(
        fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }),
      );
      const fold = joints.find((j) => j.id === "fold");
      assert.ok(fold !== undefined && fold.axes[0]?.range !== null);
      const travel: number = fold.axes[0]!.range![1];
      assert.ok(travel > 0 && travel < 90, `folds by ${travel}`);
      const legBack = scene.parts
        .map(({ id }) => id)
        .filter((id) => id === "legBack" || id.startsWith("legBack:") || id === "heel" || id.startsWith("heel:"));
      const bar: number = 0.03;
      const depth: number = 0.02;
      const folded = archetypeExtent(reader, "z", legBack, { fold: [travel] });
      assert.ok(Math.abs(folded.high - (depth / 2 + 2 * bar)) <= 1e-5, "its foot against their backs");
    } finally {
      fixture.close();
    }
  });

  test("refuses non-positive or degenerate easel sizes", (): void => {
    for (const change of [{ width: 0 }, { height: 0 }, { bar: 0 }, { kg: 0 }] as const) {
      refusePart(
        AutoMovieArchetypeEasel.part({ ...EASEL_DIMS, kg: EASEL_MASS, ...change }),
        /positive|must be|mass|width|height|bar/i,
      );
    }
  });
});
