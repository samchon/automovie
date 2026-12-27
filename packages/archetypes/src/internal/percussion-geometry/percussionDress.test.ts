import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeCymbal } from "../../models/music/AutoMovieArchetypeCymbal";
import { AutoMovieArchetypeDrumKit } from "../../models/music/AutoMovieArchetypeDrumKit";
import { AutoMovieArchetypeDrumstick } from "../../models/music/AutoMovieArchetypeDrumstick";
import { AutoMovieArchetypeSideDrum } from "../../models/music/AutoMovieArchetypeSideDrum";
import { assertDetailNear } from "../test/archetypes/assertDetailNear";

const greatest = (points: readonly IAutoMovieVector3[], of: (point: IAutoMovieVector3) => number): number =>
  points.reduce((most, point) => Math.max(most, of(point)), -Infinity);

describe("percussion in high detail", (): void => {
  test("bows a cymbal's plate and stands its thin legs on full feet", (): void => {
    const { REFERENCE } = AutoMovieArchetypeCymbal;
    const points = assertDetailNear(
      (options) => AutoMovieArchetypeCymbal.create({ ...REFERENCE, ...options }),
      ["plate", "bell", "felt", "mast", "leg"], 0.004, [{ tilt: [9] }],
      // The cup is a dome: these are its widths at each height.
      { bell: ({ x, y, z }) => [[1, -1], [0.97, -0.4], [0.88, 0.16], [0.72, 0.6], [0.5, 0.88], [0.25, 1]]
        .flatMap(([wide, up]) => [
          [1, 0], [-1, 0], [0, 1], [0, -1], ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map((turn) => turn.map((a) => a * Math.SQRT1_2)),
        ].map(([across, along]) => [across! * wide! * x, up! * y, along! * wide! * z] as const)) },
    );
    const { height, thickness } = REFERENCE;
    const rim = points("plate").filter(({ x, z }) => Math.hypot(x, z) > 0.2);
    const middle = points("plate").filter(({ x, z }) => Math.hypot(x, z) < 0.05);
    assert.ok(greatest(middle, ({ y }) => y) - greatest(rim, ({ y }) => y) > 0.5 * thickness);
    assert.ok(Math.abs(greatest(middle, ({ y }) => y) - height) <= 1e-12);
  });

  test("hollows a drumstick's shoulder and keeps the bead's full width at its middle", (): void => {
    const { REFERENCE } = AutoMovieArchetypeDrumstick;
    const length: number = 0.3;
    const points = assertDetailNear(
      (options) => AutoMovieArchetypeDrumstick.create({ ...REFERENCE, length, diameter: 0.014, ...options }),
      ["shaft", "neck", "bead"], 0.003,
    );
    const bead = points("bead");
    assert.ok(Math.abs(greatest(bead, ({ z }) => z) - REFERENCE.bead) <= 1e-6);
    // The butt is rounded: its lowest ring is a point.
    const butt = points("shaft").filter(({ y }) => y < 1e-9);
    assert.ok(greatest(butt, ({ x, z }) => Math.hypot(x, z)) < 0.007 / 2);
  });

  test("flanges a side drum's hoops and pinches its lugs, whatever its depth", (): void => {
    for (const depth of [0.12, 0.3]) {
      const diameter: number = 0.36;
      const { BUILD } = AutoMovieArchetypeSideDrum;
      const numbered = (name: string, count: number): string[] =>
        Array.from({ length: count }, (_, index) => `${name}${index + 1}`);
      const points = assertDetailNear(
        (options) => AutoMovieArchetypeSideDrum.create({ depth, diameter, mass: 4, ...options }),
        [
          "shell", "shellHead", "shellResonant", "shellHoop", "shellResonantHoop",
          ...numbered("rod", BUILD.rods!.count), ...numbered("lug", BUILD.rods!.count),
          ...numbered("snare", BUILD.snares!.count),
        ],
        0.008,
      );
      const hoop = points("shellHoop");
      const reach = ({ x, z }: IAutoMovieVector3): number => Math.hypot(x, z);
      const top: number = greatest(hoop, ({ y }) => y);
      const low: number = -greatest(hoop, ({ y }) => -y);
      const waist = hoop.filter(({ y }) => Math.abs(y - (top + low) / 2) < 0.3 * (top - low));
      assert.ok(Math.abs(greatest(hoop, reach) - BUILD.hoop.wide * diameter / 2) <= 1e-9);
      assert.ok(greatest(waist, reach) < greatest(hoop, reach) - 0.004);
    }
  });

  test("puts eight lugs round each drum of a kit and slots through its footboards", (): void => {
    const { REFERENCE } = AutoMovieArchetypeDrumKit;
    const create = (options: Pick<AutoMovieArchetypeDrumKit.IParams, "detail">) =>
      AutoMovieArchetypeDrumKit.create({ ...REFERENCE, ...options });
    const parts = create({ detail: "high" }).drawings!.map(({ part }) => part as string);
    assert.deepEqual(create({}).parts.map(({ id }) => id).filter((id) => !parts.includes(id)), []);
    const points = assertDetailNear(create, parts, 0.03, [{ kickPedal: [6] }]);
    const radius: number = REFERENCE.snareDiameter / 2;
    const lugs = points("snare").filter(({ x, y, z }) =>
      Math.hypot(x - REFERENCE.snareSide, z + REFERENCE.snareBack) > 1.012 * radius &&
      Math.abs(y - REFERENCE.snareHeight + REFERENCE.snareDepth / 2) < 0.02);
    const turns = new Set(lugs.map(({ x, z }) =>
      Math.floor(Math.atan2(z + REFERENCE.snareBack, x - REFERENCE.snareSide) / (Math.PI / 4))));
    assert.equal(turns.size, 8);
  });
});
