import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { initialCustody } from "./initialCustody";
import { preparePerformanceReader } from "./preparePerformanceReader";
import type { IRetainedProps } from "./retainedProps";
import type { Rigs } from "./retainedRigs";

test("a prop-only read retains the moving grip, its local offset and its terminal left owner", () => {
  const origin = { x: 0, y: 0, z: 0 };
  const frame = { position: origin, rotation: { ...origin, w: 1 } };
  const handle = { ...frame, position: { ...origin, y: 1 } };
  const rigs: Rigs = new Map([["actor", {
    parents: new Map([["leftHand", null]]), sites: new Map([["gripLeft", { bone: "leftHand", frame }]]),
  }]]);
  const props: IRetainedProps = {
    declarations: [{ id: "cup", frame, points: {}, held: { subject: "actor", side: "left", site: "handle" } }],
    sites: new Map([["cup", new Map([["handle", handle]])]]),
    carrier: (owner, name, instant) => owner === "actor" && name === "gripLeft"
      ? { ...frame, position: { ...origin, x: instant.filmSecond } } : undefined,
  };
  const interval = { start: 0, end: 2 };
  const result = initialCustody(props, rigs, interval);
  assert.ok(result.success);
  assert.equal(result.value[0]?.bone, "leftHand");
  const reader: Reader = preparePerformanceReader({
    actions: [], cues: [], contacts: [], custody: result.value, events: [], interactions: [], simulations: [],
  }, interval, ({ filmSecond }) => ({ success: true, value: {
    filmSecond, performers: [], shapes: [], effects: [], inHand: [], flights: [], groupContacts: [],
  } }), undefined, props);
  for (const filmSecond of [2, 0.7, 0]) {
    assert.deepEqual(reader.prop("cup", { filmSecond }).value?.position, { x: filmSecond, y: -1, z: 0 });
    assert.deepEqual(reader.prop("cup", { filmSecond }, "handle").value?.position, { ...origin, x: filmSecond });
  }
  assert.equal(initialCustody({ ...props, sites: new Map() }, rigs, interval).success, false);
  assert.equal(initialCustody({ ...props, declarations: [
    ...props.declarations, { ...props.declarations[0]!, id: "mug" },
  ], sites: new Map([["cup", props.sites.get("cup")!], ["mug", props.sites.get("cup")!]]) }, rigs, interval).success, false);
});
