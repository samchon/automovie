import { AutoMovieEngineVector3 } from "@automovie/engine";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeAppliance } from "../../architecture/AutoMovieArchetypeAppliance";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeConvexCell } from "../../core/AutoMovieArchetypeConvexCell";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { washerDrumShell } from "./washerDrumShell";

// A 0.6 m by 0.85 m front around an octagon of circumradius 0.2 m centred
// 0.5 m up, 0.2 m deep.
const WIDTH: number = 0.6;
const HEIGHT: number = 0.85;
const RADIUS: number = 0.2;
const SIDES: number = 8;

describe("washerDrumShell", (): void => {
  test("fills the rectangle around the polygon with one cell per polygon side and body corner", (): void => {
    const cells: AutoMovieArchetypeConvexCell.ICell[] = shellCells();
    assert.equal(cells.length, SIDES + 4);
    // The rectangle less the regular octagon, n r² sin(2π / n) / 2, times the depth.
    const octagon: number = (SIDES * RADIUS ** 2 * Math.sin((2 * Math.PI) / SIDES)) / 2;
    const volume: number = cells.reduce((sum: number, cell: AutoMovieArchetypeConvexCell.ICell): number => sum + cell.volume, 0);
    assert.ok(Math.abs(volume - (WIDTH * HEIGHT - octagon) * 0.2) <= 1e-9, `${volume}`);
  });

  test("shares a rectangle corner's ray with a polygon corner on it, leaving no empty cell", (): void => {
    // Centred 0.3 m under the top of a 0.6 m wide front, the upper corners lie at
    // 45 and 135 degrees, on two of the 12-gon's corner rays (15 + 30k degrees).
    const cells: AutoMovieArchetypeConvexCell.ICell[] = shellCells(0.55, 0.15, 12);
    assert.equal(cells.length, 12 + 4 - 2);
    const polygon: number = (12 * 0.15 ** 2 * Math.sin((2 * Math.PI) / 12)) / 2;
    const volume: number = cells.reduce((sum: number, cell: AutoMovieArchetypeConvexCell.ICell): number => sum + cell.volume, 0);
    assert.ok(Math.abs(volume - (WIDTH * HEIGHT - polygon) * 0.2) <= 1e-9, `${volume}`);
  });

  test("keeps every corner on the body's rectangle or inside it, between the back and front planes", (): void => {
    for (const cell of shellCells())
      for (const point of cell.points) {
        assert.ok(Math.abs(point.x) <= WIDTH / 2 + 1e-12, `${point.x}`);
        assert.ok(point.y >= -1e-12 && point.y <= HEIGHT + 1e-12, `${point.y}`);
        assert.ok(Math.abs(point.z - 0.1) <= 1e-12 || Math.abs(point.z - 0.3) <= 1e-12, `${point.z}`);
      }
  });
});

function shellCells(centre: number = 0.5, radius: number = RADIUS, sides: number = SIDES): AutoMovieArchetypeConvexCell.ICell[] {
  const shell: AutoMovieArchetype<AutoMovieArchetypeAppliance.Affordance, AutoMovieArchetypeAppliance.Dimension> = built(
    centre,
    radius,
    sides,
  );
  return [...shell.convexCells.entries()]
    .filter(([id]): boolean => id.startsWith("drum-"))
    .map(([, cell]): AutoMovieArchetypeConvexCell.ICell => cell);
}

function built(
  centre: number,
  radius: number,
  sides: number,
): AutoMovieArchetype<AutoMovieArchetypeAppliance.Affordance, AutoMovieArchetypeAppliance.Dimension> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeAppliance.Dimension> = new AutoMovieArchetypeDrawSession(
    "appliance",
    AutoMovieArchetypeAppliance.UNITS,
    1,
    {},
  );
  const builder: AutoMovieArchetypeBuilder<AutoMovieArchetypeAppliance.Affordance, AutoMovieArchetypeAppliance.Dimension> =
    new AutoMovieArchetypeBuilder({ material: "steel", name: "shell", draw });
  washerDrumShell(builder, "drum", {
    centre,
    width: WIDTH,
    height: HEIGHT,
    radius,
    sides,
    back: 0.1,
    front: 0.3,
    color: "#ffffff",
  });
  builder.box("floor", AutoMovieEngineVector3.create(WIDTH, 0.01, 0.1), AutoMovieEngineVector3.create(0, 0.005, 0.05));
  return builder.build(10);
}
