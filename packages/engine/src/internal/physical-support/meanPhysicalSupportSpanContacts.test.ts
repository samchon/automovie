import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEnginePhysicalSupportSpanContacts } from "../../physics/AutoMovieEnginePhysicalSupportSpanContacts";
import { meanPhysicalSupportSpanContacts } from "./meanPhysicalSupportSpanContacts";

describe("meanPhysicalSupportSpanContacts", () => {
  const contact = (points: { x: number; z: number }[]) => ({ bone: "foot", points }) as unknown as AutoMovieEnginePhysicalSupportSpanContacts.IContact;

  test("averages a contact's points on the floor", () => {
    assert.deepEqual(meanPhysicalSupportSpanContacts(contact([{ x: 0, z: 0 }, { x: 2, z: 4 }, { x: 4, z: 2 }])), { x: 2, z: 2 });
  });

  test("is the origin for a contact without points", () => {
    assert.deepEqual(meanPhysicalSupportSpanContacts(contact([])), { x: 0, z: 0 });
  });
});
