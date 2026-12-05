import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../test/src/support/unit";
import { createHandgunArchetype } from "./createHandgunArchetype";

const INCH: number = 0.0254;
const CHAMBERS = ["chamber1", "chamber2", "chamber3", "chamber4", "chamber5", "chamber6"] as const;

test("runs a Single Action Army from its hammer spur to its muzzle over Gun Tests' 13.0 in", (): void => {
  // The spur's tip stands 15 mm behind the backstrap at z = 0.
  const gun = createHandgunArchetype({ frame: "revolver", model: "saa75" });
  assert.ok(Math.abs(gun.affordance("muzzle").frame.translation.z + 0.015 - 13 * INCH) <= 1e-12);
});

test("lines the top chamber up with the barrel and indexes one chamber per full cock", (): void => {
  const gun = createHandgunArchetype({ frame: "revolver", model: "saa75" });
  const muzzle: IAutoMovieVector3 = gun.affordance("muzzle").frame.translation;
  const rest: IAutoMovieVector3[] = CHAMBERS.map((id) => gun.affordance(id).frame.translation);
  assert.ok(Math.hypot(rest[0]!.x, rest[0]!.y - muzzle.y) <= 1e-12);
  const cocked = gun.articulate({ hammer: gun.affordance("hammer").travel! });
  // A sixth of a turn carries every chamber onto its neighbour's rest place, all the same way.
  const shifts: Set<number> = new Set();
  CHAMBERS.forEach((id, k): void => {
    const at: IAutoMovieVector3 = cocked.affordance(id).frame.translation;
    const gaps: number[] = rest.map((place) => Math.hypot(at.x - place.x, at.y - place.y, at.z - place.z));
    const landed: number = gaps.indexOf(Math.min(...gaps));
    assert.ok(gaps[landed]! <= 1e-9, `${id} lands on a rest place`);
    shifts.add((landed - k + 6) % 6);
  });
  assert.ok(shifts.size === 1 && (shifts.has(1) || shifts.has(5)), `shifts ${[...shifts]}`);
});
