import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { BLADE_PROP_INPUTS } from "../../executable/cases/internal/BLADE_PROP_INPUTS";
import { PROJECTILE_INPUTS } from "../../executable/cases/internal/PROJECTILE_INPUTS";
import { AutoMovieArchetypeMagazine } from "../../models/weapons/AutoMovieArchetypeMagazine";
import { AutoMovieArchetypePell } from "../../models/weapons/AutoMovieArchetypePell";
import { AutoMovieArchetypePolearm } from "../../models/weapons/AutoMovieArchetypePolearm";
import { AutoMovieArchetypeProjectile } from "../../models/weapons/AutoMovieArchetypeProjectile";
import { AutoMovieArchetypeStageBayonet } from "../../models/weapons/AutoMovieArchetypeStageBayonet";
import { assertDetailNear } from "../test/archetypes/assertDetailNear";

const greatest = (points: readonly IAutoMovieVector3[], of: (point: IAutoMovieVector3) => number): number =>
  points.reduce((most, point) => Math.max(most, of(point)), -Infinity);
const across = ({ x, z }: IAutoMovieVector3): number => Math.hypot(x, z);

describe("stage props in high detail", (): void => {
  test("rolls the mouth of a spear's socket and leaves the shaft its length", (): void => {
    const points = assertDetailNear(
      (options) => AutoMovieArchetypePolearm.create({ ...BLADE_PROP_INPUTS.polearm.spear, ...options }, 1),
      ["shaft", "socket", "head"], 0.006,
    );
    // The roll stands proud of the shaft that the socket takes.
    assert.ok(greatest(points("socket"), across) > 1.1 * greatest(points("shaft"), across));
  });

  test("slopes the free ends of a pell's feet", (): void => {
    const inputs = BLADE_PROP_INPUTS.pell;
    const create = (options: Pick<AutoMovieArchetypePell.IParams, "detail">) =>
      AutoMovieArchetypePell.create({ ...inputs, ...options });
    const points = assertDetailNear(create, create({ detail: "high" }).drawings!.map(({ part }) => part as string), 0.05);
    const foot = points("footLeft");
    const end: number = greatest(foot, ({ x }) => x);
    const top: number = greatest(foot, ({ y }) => y);
    assert.ok(greatest(foot.filter(({ x }) => x > end - 1e-9), ({ y }) => y) < top);
  });

  test("cuts a nock between two horns and keeps the ends of an arrow", (): void => {
    const { arrowSpecimen } = PROJECTILE_INPUTS;
    const create = (options: Pick<AutoMovieArchetypeProjectile.IKindParams<"arrow">, "detail">) =>
      AutoMovieArchetypeProjectile.create({ kind: "arrow", ...arrowSpecimen, ...options });
    // A feather is low where it leaves the shaft, so the corner of its cell is the farthest.
    const points = assertDetailNear(create, create({}).parts.map(({ id }) => id), 0.01);
    const shaft = points("shaft");
    const foot: number = -greatest(shaft, ({ y }) => -y);
    // Nothing of the shaft lies in the slot on its axis.
    const nock = shaft.filter(({ y }) => y < foot + 0.5 * arrowSpecimen.diameter);
    assert.ok(nock.length > 0 && nock.every((point) => across(point) > 0.05 * arrowSpecimen.diameter));
  });

  test("keeps the socket of a bayonet round and its slot open", (): void => {
    const { BUILD } = AutoMovieArchetypeStageBayonet;
    const barrelRadius: number = 0.011;
    const points = assertDetailNear(
      (options) => AutoMovieArchetypeStageBayonet.create({ barrelRadius, ...options }),
      ["socket-left", "socket-right", "socket-upper", "socket-lower", "crank", "blade"], 0.007,
    );
    const bore: number = barrelRadius + BUILD.gap;
    for (const side of ["left", "right", "upper", "lower"])
      for (const { x, z } of points(`socket-${side}`)) {
        const radius: number = Math.hypot(x, z + BUILD.crank);
        assert.ok(radius >= bore - 1e-4 && radius <= bore + 2 * BUILD.wall, `${side} ${radius}`);
      }
    const slot = points("socket-upper").filter(({ y }) => y < -BUILD.slotEnd - 1e-9);
    assert.ok(slot.length > 0 && slot.every(({ x }) => Math.abs(x) >= 0.5 * BUILD.slot - 1e-9));
    // The collar adds material outside the wall without widening the cut.
    const lip = slot.filter(({ y }) => Math.abs(y + BUILD.socket) <= 1e-9);
    for (const side of [-1, 1])
      for (const radius of [bore, bore + 1.8 * BUILD.wall])
        assert.ok(lip.some(({ x, z }) =>
          Math.abs(x - side * BUILD.slot / 2) <= 1e-9 &&
          Math.abs(Math.hypot(x, z + BUILD.crank) - radius) <= 1e-9,
        ), `slot at ${side}, radius ${radius}`);
  });

  test("presses grooves into a full magazine, straight or bent", (): void => {
    // The widths that the makers publish.
    for (const [kind, width] of [["pistol", 0.0285], ["rifle", 0.87 * 0.0254]] as const) {
      const { flange, wall } = AutoMovieArchetypeMagazine.REFERENCE[kind];
      const points = assertDetailNear(
        (options) => AutoMovieArchetypeMagazine.create({ kind, loaded: true, ...options }, 1),
        ["body", "basePlate", "backWall", "leftWall", "rightWall", "leftLip", "rightLip", "round"], 0.004,
      );
      const groove: number = 0.5 * width - flange! - 0.5 * wall!;
      assert.ok(points("body").some(({ x }) => Math.abs(Math.abs(x) - groove) <= 1e-9), kind);
    }
  });
});
