import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { turnParent } from "../../../internal/test/part-changes/turnParent";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { assertRoundMass } from "../../../internal/test/parts/assertRoundMass";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeShear } from "./AutoMovieArchetypeShear";

const SIZE = {
  bladeLength: 0.09,
  bladeWidth: 0.014,
  thickness: 0.0025,
  shankLength: 0.055,
  ringBore: 0.022,
  rimWidth: 0.005,
  opening: 38,
} as const;

/** The middle of a ring lies beside the pivot by its outer radius and behind the shank by it. */
const RING = 0.016;
const BEHIND = 0.055 + 0.016;

test("keeps the fixed blade and both finger openings", () => {
  for (const [handedness, side] of [
    ["right", 1],
    ["left", -1],
  ] as const) {
    const shears = AutoMovieArchetypeShear.create({ ...SIZE, handedness, kg: 0.09 });
    assertObjectPart(shears, {
      kg: 0.09,
      size: [4 * RING, 0.0075, 0.09 + BEHIND + RING],
      foot: -0.00375,
    });
    readObjects({ shears }, ({ site }) => {
      for (const pivot of [0, 19, 38]) {
        const read = (name: string) => site("shears", name, { pivot }).at;
        assertTriple(read("tip"), [0, 0, 0.09], `${handedness} tip at ${pivot}`);
        assertTriple(read("fingerRing"), [side * RING, -0.00125, -BEHIND], "the finger's ring");
        // The thumb's half turns away from the finger's, clockwise for one hand only.
        const turn: number = (pivot * Math.PI) / 180;
        const thumb = read("thumbRing");
        assertTriple(
          thumb,
          [
            -side * (RING * Math.cos(turn) + BEHIND * Math.sin(turn)),
            0.00125,
            RING * Math.sin(turn) - BEHIND * Math.cos(turn),
          ],
          `${handedness} thumb at ${pivot}`,
        );
        // Neither rim reaches into the other opening.
        const finger = read("fingerRing");
        const apart: number = Math.hypot(thumb[0] - finger[0], thumb[2] - finger[2]);
        assert.ok(apart >= 2 * RING - 1e-9, `the rings are ${apart} m apart at ${pivot}`);
      }
    });
  }
});

test("leaves a ring open for its finger", () =>
  readObjects(
    { ring: AutoMovieArchetypeShear.ringHandle({ ringBore: 0.022, rimWidth: 0.005, rimHeight: 0.006 }) },
    ({ site, weigh, extent }) => {
      assertRoundMass(
        weigh("ring").mass,
        7850 * Math.PI * (0.016 * 0.016 - 0.011 * 0.011) * 0.006,
      );
      const { min, max } = extent("ring");
      assertTriple(
        [max.x - min.x, max.y - min.y, max.z],
        [0.032, 0.006, 0],
        "the rim behind its mount",
      );
      assertTriple(site("ring", "grip").at, [0, 0, -0.016], "the opening");
    },
  ));

test("takes the blade and the ring that it publishes in place of its own", () => {
  const blade = {
    bladeLength: SIZE.bladeLength,
    bladeWidth: SIZE.bladeWidth,
    thickness: SIZE.thickness,
    shankLength: SIZE.shankLength,
    handleOffset: RING,
  } as const;
  const ring = AutoMovieArchetypeShear.ringHandle({ ringBore: SIZE.ringBore, rimWidth: SIZE.rimWidth });
  readObjects(
    {
      own: AutoMovieArchetypeShear.create(SIZE),
      mounted: AutoMovieArchetypeShear.create({
        ...SIZE,
        lowerBlade: AutoMovieArchetypeShear.blade({ ...blade, pivotSide: "top" }),
        upperBlade: AutoMovieArchetypeShear.blade({ ...blade, pivotSide: "bottom" }),
        fingerHandle: ring,
        thumbHandle: ring,
      }),
      heavier: AutoMovieArchetypeShear.create({
        ...SIZE,
        thumbHandle: AutoMovieArchetypeShear.ringHandle({ ringBore: 0.026, rimWidth: 0.007, kg: 0.045 }),
        fingerHandle: ring,
      }),
    },
    ({ site, weigh, extent }) => {
      const { mass } = weigh("own");
      assert.ok(Math.abs(weigh("mounted").mass - mass) <= 1e-9, "the same steel");
      assertTriple(
        Object.values(extent("mounted").max) as [number, number, number],
        Object.values(extent("own").max) as [number, number, number],
        "the same form",
      );
      for (const name of ["tip", "cutEdge", "fingerRing", "thumbRing"]) {
        const own = site("own", name, { pivot: 25 });
        const mounted = site("mounted", name, { pivot: 25 });
        assertTriple(mounted.at, own.at, name);
        assertTriple(mounted.out, own.out, `${name}'s way`);
      }
      const ringKg: number = weigh("heavier").mass - mass;
      assertRoundMass(
        0.045 - ringKg,
        7850 * Math.PI * (0.016 * 0.016 - 0.011 * 0.011) * 0.005,
      );
      // A wider ring still meets the end of the same shank.
      assertTriple(site("heavier", "thumbRing").at, [-RING, 0.00125, -0.055 - 0.02], "wider ring");
      assertTriple(site("heavier", "tip").at, [0, 0, 0.09], "the same tip");
    },
  );
});

test("fits left-handed blades and wider handles to the stated lap and screw", () => {
  const sizes = {
    ...SIZE,
    overlap: 0.006,
    handleOffset: 0.02,
    handedness: "left",
    bladeMatter: "aluminium",
    handleMatter: "plastic",
    screw: 0.004,
    rimHeight: 0.008,
  } as const;
  readObjects(
    {
      shears: AutoMovieArchetypeShear.create(sizes),
      wide: AutoMovieArchetypeShear.create({ ...sizes, screw: 0.008 }),
      steel: AutoMovieArchetypeShear.create({ ...sizes, handleMatter: "steel" }),
      blade: AutoMovieArchetypeShear.blade({ ...sizes, matter: "aluminium", pivotSide: "top", kg: 0.03 }),
    },
    ({ site, port, weigh, extent }) => {
      for (const id of ["shears", "blade"])
        assertTriple(site(id, "cutEdge").at, [-0.003, 0, 0.045], "left lap");
      assertTriple(port("blade", "handleMount").at, [-0.02, -0.00125, -0.055], "ring mount");
      assert.ok(Math.abs(weigh("blade").mass - 0.03) < 1e-9);
      assertTriple(site("shears", "fingerRing").at, [-0.02, -0.00125, -BEHIND], "offset");
      const { min, max } = extent("shears");
      assert.ok(Math.abs(max.y - min.y - 0.0105) < 1e-9);
      const { mass } = weigh("shears");
      assertRoundMass(weigh("wide").mass - mass, 2712 * Math.PI * (0.004 ** 2 - 0.002 ** 2) * 0.005);
      const rims = 2 * Math.PI * (0.016 ** 2 - 0.011 ** 2) * 0.008;
      assertRoundMass(weigh("steel").mass - mass, (7850 - 925) * rims);
    },
  );
});

test("turns a finger freely inside a rubber-lined plastic ring", () => {
  const holds = { turnY: { type: "open" } } as const;
  const part = AutoMovieArchetypeShear.ringHandle({
    ringBore: 0.022,
    rimWidth: 0.005,
    matter: "plastic",
    gripMatter: "rubber",
    holds,
  });
  const fixture = openPartFixture({ ring: part });
  try {
    const rig = requireArchetypeFixture(fixture.compiler.model.product(
      { type: "reference", target: "part-model", id: "ring" }, { type: "statedRig" },
    ));
    const grip = rig?.sites?.find(({ id }) => id === "grip");
    assert.equal(grip?.material, "rubber");
    assert.deepEqual(grip.holds, holds);
    assertRoundMass(fixture.weigh("ring").mass, 925 * Math.PI * (0.016 ** 2 - 0.011 ** 2) * 0.005);
  } finally {
    fixture.close();
  }
});

test("keeps both replacement blades and lined rings through each hand's opening under a turned parent", () => {
  for (const [handedness, side] of [
    ["right", 1],
    ["left", -1],
  ] as const) {
    const sizes = {
      ...SIZE,
      handedness,
      overlap: 0.006,
      handleOffset: 0.02,
      bladeMatter: "aluminium",
      handleMatter: "plastic",
      screw: 0.004,
      rimHeight: 0.008,
    } as const;
    const lower = AutoMovieArchetypeShear.blade({ ...sizes, pivotSide: "top", matter: "aluminium" });
    const upper = AutoMovieArchetypeShear.blade({ ...sizes, pivotSide: "bottom", matter: "aluminium", kg: 0.03 });
    const holds = { turnY: { type: "open" } } as const;
    const ring = AutoMovieArchetypeShear.ringHandle({ ...sizes, matter: "plastic", gripMatter: "rubber", holds });
    const mounted = AutoMovieArchetypeShear.create({
      ...sizes,
      lowerBlade: lower,
      upperBlade: upper,
      thumbHandle: ring,
      fingerHandle: ring,
    });
    const raised = turnParent(mounted, { xyz: [1, 2, 3], xyzw: [0.5, 0.5, 0.5, 0.5] });
    readObjects(
      { lower, upper, ring, own: AutoMovieArchetypeShear.create(sizes), mounted, raised },
      ({ site, port, compiler, weigh }) => {
        assertTriple(site("lower", "cutEdge").at, [side * 0.003, 0, 0.045], "fixed edge");
        assertTriple(site("upper", "cutEdge").at, [-side * 0.003, 0, 0.045], "moving edge");
        assertTriple(port("lower", "handleMount").at, [side * 0.02, -0.00125, -0.055], "finger mount");
        assertTriple(port("upper", "handleMount").at, [-side * 0.02, 0.00125, -0.055], "thumb mount");
        assertTriple(site("ring", "grip").at, [0, 0, -RING], "opening behind the mount");
        assert.ok(Math.abs(weigh("upper").mass - 0.03) < 1e-9);
        assertRoundMass(
          weigh("mounted").mass - weigh("lower").mass - 0.03 - 2 * weigh("ring").mass,
          2712 * Math.PI * 0.002 ** 2 * 0.005,
        );
        for (const id of ["mounted", "raised"]) {
          const rig = requireArchetypeFixture(compiler.model.product(
            { type: "reference", target: "part-model", id }, { type: "statedRig" },
          ));
          for (const name of ["fingerRing", "thumbRing"]) {
            const grip = rig?.sites?.find((entry) => entry.id === name);
            assert.equal(grip?.material, "rubber");
            assert.deepEqual(grip.holds, holds);
          }
        }
        for (const pivot of [0, 19, 38]) {
          const turn = (pivot * Math.PI) / 180;
          assertTriple(
            site("mounted", "fingerRing", { pivot }).at,
            [side * 0.02, -0.00125, -BEHIND],
            "fixed ring",
          );
          assertTriple(
            site("mounted", "thumbRing", { pivot }).at,
            [
              -side * (0.02 * Math.cos(turn) + BEHIND * Math.sin(turn)),
              0.00125,
              0.02 * Math.sin(turn) - BEHIND * Math.cos(turn),
            ],
            "moving ring",
          );
          for (const name of ["cutEdge", "tip", "fingerRing", "thumbRing"]) {
            const own = site("own", name, { pivot });
            const actual = site("mounted", name, { pivot });
            const turned = site("raised", name, { pivot });
            assertTriple(actual.at, own.at, name);
            assertTriple(actual.out, own.out, name);
            const [x, y, z] = actual.at;
            const [a, b, c] = actual.out;
            assertTriple(turned.at, [1 + z, 2 + x, 3 + y], name);
            assertTriple(turned.out, [c, a, b], name);
          }
        }
      },
    );
    readPart(mounted, ({ refuses }) => refuses({ pivot: -1 }, { pivot: 39 }));
  }
});
