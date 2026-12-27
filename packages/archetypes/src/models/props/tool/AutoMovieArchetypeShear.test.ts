import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { assertRoundMass } from "../../../internal/test/parts/assertRoundMass";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeShear as Shear } from "./AutoMovieArchetypeShear";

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
    const shears = Shear.create({ ...SIZE, handedness, kg: 0.09 });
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
    { ring: Shear.ringHandle({ ringBore: 0.022, rimWidth: 0.005, rimHeight: 0.006 }) },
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
  const ring = Shear.ringHandle({ ringBore: SIZE.ringBore, rimWidth: SIZE.rimWidth });
  readObjects(
    {
      own: Shear.create(SIZE),
      mounted: Shear.create({
        ...SIZE,
        lowerBlade: Shear.blade({ ...blade, pivotSide: "top" }),
        upperBlade: Shear.blade({ ...blade, pivotSide: "bottom" }),
        fingerHandle: ring,
        thumbHandle: ring,
      }),
      heavier: Shear.create({
        ...SIZE,
        thumbHandle: Shear.ringHandle({ ringBore: 0.026, rimWidth: 0.007, kg: 0.045 }),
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
