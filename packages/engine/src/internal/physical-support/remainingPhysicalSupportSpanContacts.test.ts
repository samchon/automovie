import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEnginePhysicalSupportSpanContacts } from "../../physics/AutoMovieEnginePhysicalSupportSpanContacts";
import { remainingPhysicalSupportSpanContacts } from "./remainingPhysicalSupportSpanContacts";

describe("remainingPhysicalSupportSpanContacts", () => {
  const contact = (bone: string, points: { x: number; z: number }[]) =>
    ({ bone, points }) as unknown as AutoMovieEnginePhysicalSupportSpanContacts.IContact;
  const key = (p: { x: number; y: number }): string => `${p.x},${p.y}`;

  test("hulls the contacts left once the swinging limb lifts", () => {
    const contacts = [
      contact("left", [{ x: 0, z: 0 }, { x: 1, z: 0 }, { x: 1, z: 1 }]),
      contact("right", [{ x: 5, z: 5 }]),
    ];
    assert.deepEqual(remainingPhysicalSupportSpanContacts(contacts, "right").map(key).sort(), ["0,0", "0,1", "1,1"]);
    assert.equal(remainingPhysicalSupportSpanContacts(contacts, "left").length, 1);
  });
});
