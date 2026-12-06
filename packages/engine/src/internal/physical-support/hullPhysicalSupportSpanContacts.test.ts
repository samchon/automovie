import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEnginePhysicalSupportSpanContacts } from "../../physics/AutoMovieEnginePhysicalSupportSpanContacts";
import { hullPhysicalSupportSpanContacts } from "./hullPhysicalSupportSpanContacts";

describe("hullPhysicalSupportSpanContacts", () => {
  const contact = (bone: string, points: { x: number; z: number }[]) =>
    ({ bone, points }) as unknown as AutoMovieEnginePhysicalSupportSpanContacts.IContact;
  const key = (p: { x: number; y: number }): string => `${p.x},${p.y}`;

  test("hulls every contact's points in the frame, dropping the interior", () => {
    const hull = hullPhysicalSupportSpanContacts([
      contact("left", [{ x: 0, z: 0 }, { x: 1, z: 0 }]),
      contact("right", [{ x: 1, z: 2 }, { x: 0, z: 2 }, { x: 0.5, z: 1 }]),
    ]);
    // Local x is world z and local y is world x.
    assert.deepEqual(hull.map(key).sort(), ["0,0", "0,1", "2,0", "2,1"]);
  });
});
