import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { FIREARM_SIEGE_INPUTS } from "../../executable/cases/internal/FIREARM_SIEGE_INPUTS";
import { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";
import { AutoMovieArchetypeSiegeEngine } from "../../models/weapons/AutoMovieArchetypeSiegeEngine";
import { assertArchetypeDetail } from "../test/archetypes/assertArchetypeDetail";
import { assertDetailNear } from "../test/archetypes/assertDetailNear";

const greatest = (points: readonly IAutoMovieVector3[], of: (point: IAutoMovieVector3) => number): number =>
  points.reduce((most, point) => Math.max(most, of(point)), -Infinity);

describe("guns and engines in high detail", (): void => {
  test("draws the tube, the carriage and every spoke of a field gun", (): void => {
    const params = FIREARM_SIEGE_INPUTS.cannon.fieldGun;
    const high = AutoMovieArchetypeCannon.create({ ...params, detail: "high" });
    const { base, detailed } = assertArchetypeDetail(AutoMovieArchetypeCannon.create({ ...params }), high);
    // The wheels are models of their own, and every spoke of theirs is drawn.
    const spokes = detailed.filter(({ id }) => id.includes("spoke-"));
    assert.ok(spokes.length >= 12, detailed.map(({ id }) => id).join(" "));
    for (const { id, geometry } of spokes)
      assert.notDeepEqual(geometry, base.find((part) => part.id === id)!.geometry, id);
    const names = high.drawings!.map(({ part }) => typeof part === "string" ? part : part.path.join("/"));
    assert.equal(new Set(names).size, names.length);
    for (const name of ["tube/breech", "tube/chase", "tube/cascabel", "stock", "trail", "axle"])
      assert.ok(names.includes(name), name);
  });

  test("steps the cheeks of a naval gun's carriage down to its rear", (): void => {
    const points = assertDetailNear(
      (options) => AutoMovieArchetypeCannon.create({ ...FIREARM_SIEGE_INPUTS.cannon.navalGun, ...options }, 1),
      ["tube", "carriage", "truck-fore-left", "truck-hind-left", "truck-fore-right", "truck-hind-right"], 0.12, [],
      // The outer corners of a cheek, which steps up from the rear in four steps.
      { carriage: ({ x, y, z }) => [-x, x].flatMap((side) => [
        [-1, -1], [-0.35, -1], [0.1, -0.82], [0.55, -0.64], [1, -0.46], [1, 0.92], [0.9, 1], [-1, 1],
      ].map(([up, along]) => [side, up! * y, along! * z] as const)) },
    );
    const carriage = points("carriage");
    const front: number = greatest(carriage, ({ z }) => z);
    const rear: number = -greatest(carriage, ({ z }) => -z);
    const top = (from: number, to: number): number =>
      greatest(carriage.filter(({ z }) => z >= from - 1e-9 && z <= to + 1e-9), ({ y }) => y);
    assert.ok(top(rear, rear) < top(front, front));
  });

  test("floors the frame of a siege engine and winds rope on its drum", (): void => {
    const { trebuchet } = FIREARM_SIEGE_INPUTS.siege;
    const create = (options: Pick<AutoMovieArchetypeSiegeEngine.IParams, "detail">) =>
      AutoMovieArchetypeSiegeEngine.create({ ...trebuchet, ...options });
    // The drawbar alone stays the plain rod that it is.
    const parts = create({}).parts.map(({ id }) => id).filter((id) => id !== "release-link");
    const points = assertDetailNear(create, parts, 0.05);
    const drum = points("winch-drum");
    const height: number = AutoMovieArchetypeSiegeEngine.REFERENCE.trebuchet.winchHeight!;
    const radius = ({ y, z }: IAutoMovieVector3): number => Math.hypot(y - height, z);
    const flange: number = greatest(drum, radius);
    const end: number = greatest(drum, ({ x }) => x);
    const rope: number = greatest(drum.filter(({ x }) => Math.abs(x) < 0.8 * end), radius);
    assert.ok(rope < 0.85 * flange && rope > 0.75 * flange, `${rope} of ${flange}`);
  });
});
