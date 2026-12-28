import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeBugle } from "../../models/music/AutoMovieArchetypeBugle";
import { AutoMovieArchetypeWindInstrument } from "../../models/music/AutoMovieArchetypeWindInstrument";
import { quantity } from "../authored-measures/quantity";
import { assertDetailNear } from "../test/archetypes/assertDetailNear";
import { drawFlare } from "./drawFlare";

type Options = Parameters<Parameters<typeof assertDetailNear>[0]>[0];
const { REFERENCE, BUILD, create } = AutoMovieArchetypeWindInstrument;

const extent = (points: readonly IAutoMovieVector3[], axis: "x" | "y" | "z"): readonly [number, number] =>
  points.reduce<[number, number]>(([low, high], point) =>
    [Math.min(low, point[axis]), Math.max(high, point[axis])], [Infinity, -Infinity]);

interface Counts {
  readonly wall: number;
  readonly rim: number;
}

/** The dimensions and operators that a declaration states. */
const termsOf = (value: unknown): number =>
  typeof value !== "object" || value === null
    ? 0
    : Object.values(value).reduce<number>((sum, one) => sum + termsOf(one), "operator" in value || "dimension" in value ? 1 : 0);

const numbered = (name: string, count: number): string[] => Array.from({ length: count }, (_, i) => `${name}${i}`);

describe("wind instruments in high detail", (): void => {
  test("cups the keys of a flute over chimneys, at a small and a great key", (): void => {
    const keys = [
      ...["left", "right"].flatMap((hand) => [1, 2, 3].map((i) => `${hand}Key${i}`)), "leftThumbKey",
    ];
    const touches = ["leftLittleKey1", "rightTrillKey1", "rightTrillKey2", "rightLittleKey1", "rightLittleKey2", "rightLittleKey3"];
    for (const keyDiameter of [0.014, 0.017]) {
      const points = assertDetailNear(
        (options: Options) => create({ ...REFERENCE.flute, kind: "flute", keyDiameter, ...options }),
        [
          "headRing", "footRing", "crown", "stopper", "lipPlate",
          ...[...keys, ...touches].flatMap((id) => [id, `${id}Sleeve`]),
          ...keys.map((id) => `${id}Hole`),
          ...["leftKeyRod", "rightKeyRod", "leftThumbKeyRod"].flatMap((id) => [id, ...numbered(`${id}Post`, 2)]),
        ],
        0.002, [{ leftKey1Hinge: [2] }],
      );
      const [left, right] = extent(points("rightKey2"), "x");
      assert.ok(Math.abs(right - left - keyDiameter) <= 0.01 * keyDiameter);
    }
  });

  test("lays the reed of a saxophone flat under a beak and turns its bow round", (): void => {
    const keys = [
      ...["left", "right"].flatMap((hand) => [1, 2, 3].map((i) => `${hand}Key${i}`)), "leftThumbKey",
      ...[1, 2, 3].flatMap((i) => [`leftPalmKey${i}`, `rightSideKey${i}`]),
      ...[1, 2, 3, 4].map((i) => `leftLittleKey${i}`), "rightLittleKey1", "rightLittleKey2",
    ];
    const sizes = REFERENCE.saxophone;
    const points = assertDetailNear(
      (options: Options) => create({ ...sizes, kind: "saxophone", ...options }),
      [
        "body", "bow", "bell", "neckCollar", "neckBend", "neck", "mouthpiece",
        ...keys.flatMap((id) => [id, `${id}Sleeve`]),
        ...keys.filter((id) => /^(left|right)Key/.test(id)).map((id) => `${id}Hole`),
      ],
      0.016, [{ leftKey1Hinge: [5] }],
    );
    // The tip ends below the middle of the neck, as thin as the reed and the rails.
    const beak = points("mouthpiece");
    const [tip] = extent(beak, "z");
    const [low, high] = extent(beak.filter(({ z }) => z < tip + 1e-6), "y");
    const neck = extent(points("neck"), "y");
    assert.ok(high < (neck[0] + neck[1]) / 2);
    assert.ok(high - low < 0.1 * BUILD.saxophone.mouthpiece.width * sizes.neckDiameter);
    // The bow rests on the floor.
    assert.ok(Math.abs(extent(points("bow"), "y")[0]) <= 1e-6);
  });

  test("rolls the rim of a trumpet's bell back into a bead, at a small and a great bell", (): void => {
    for (const bellDiameter of [0.09, 0.14]) {
      const sizes = { ...REFERENCE.trumpet, bellDiameter };
      const points = assertDetailNear(
        (options: Options) => create({ ...sizes, kind: "trumpet", ...options }),
        [
          "bell", "mouthpiece", "tuningSlide", "bellBow", "leadPipe",
          ...[1, 2, 3].flatMap((i) => ["Casing", "BottomCap", "TopCap", "Button"].map((name) => `valve${i}${name}`)),
        ],
        0.012, [{ valve2: [0.01], tuningSlide: [0.02] }],
      );
      const bell = points("bell");
      const front = extent(bell, "z")[1];
      const [left, right] = extent(bell, "x");
      assert.ok(Math.abs(right - left - bellDiameter) <= 0.01 * bellDiameter);
      // Its widest circle lies behind its mouth by the radius of the bead.
      const widest = bell.filter(({ x }) => x > right - 1e-9);
      const wall = 0.5 * (1 - BUILD.trumpet.bore) * sizes.tubeDiameter;
      assert.ok(widest.length && widest.every(({ z }) => Math.abs(front - z - 1.2 * wall) <= 1e-9));
      // The wall passes every declared station of its flare.
      const middle = extent(bell, "y").reduce((sum, y) => sum + y / 2, 0);
      for (const { along, open } of BUILD.trumpet.bell) {
        const z = front - (1 - along) * sizes.bellLength;
        const radius = ((1 - open) * sizes.tubeDiameter + open * bellDiameter) / 2;
        const ring = bell.filter((point) => Math.abs(point.z - z) <= 1e-9)
          .map(({ x, y }) => Math.hypot(x - (left + right) / 2, y - middle));
        assert.ok(ring.length && Math.abs(Math.max(...ring) - radius) <= 1e-9, `${along}: ${Math.max(...ring)} vs ${radius}`);
      }
    }
  });

  test("states a flare once for each station and leaves its curve to the sweep", (): void => {
    const row = (i: number) =>
      ({ y: quantity(`y${i}`), outer: quantity(`outer${i}`), inner: quantity(`inner${i}`) });
    const wallOf = (count: number): Counts => {
      const form = drawFlare<string>(Array.from({ length: count }, (_, i) => row(i)), { rim: "bead" });
      assert.ok(form.type === "group");
      const [wall, rim, ...others] = form.bodies.map((body) => body.form);
      assert.ok(wall?.type === "sweep" && rim?.type === "revolve" && !others.length);
      assert.equal(wall.sweep.walls, "smooth");
      assert.equal(wall.sweep.stations.length, count);
      const { at, section, holes } = wall.sweep.stations[1]!;
      assert.deepEqual([at, section, holes].map(termsOf), [27, 4, 4]);
      return { wall: termsOf(wall), rim: termsOf(rim) };
    };
    const [few, more, most] = [3, 6, 12].map(wallOf) as [Counts, Counts, Counts];
    // The rim is told once, and each further station adds the same declaration.
    assert.deepEqual([more.rim, most.rim], [few.rim, few.rim]);
    assert.equal((most.wall - more.wall) / 6, 27 + 4 + 4);
    assert.equal((more.wall - few.wall) / 3, 27 + 4 + 4);
  });

  test("turns both bends of a bugle round between ferrules, however far it folds", (): void => {
    const { REFERENCE: sizes } = AutoMovieArchetypeBugle;
    for (const fold of [0.25, 0.5]) {
      const points = assertDetailNear(
        (options: Options) => AutoMovieArchetypeBugle.create({ ...sizes, build: { fold }, ...options }),
        ["bell", "mouthpiece", "bend-front", "bend-back"], 0.008,
      );
      const [near, far] = extent(points("bend-back"), "z");
      const across = fold * sizes.bell + sizes.tube;
      assert.ok(far - near >= across && far - near <= across + 0.31 * sizes.tube);
    }
  });
});
