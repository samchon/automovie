import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { NativePhysicalGeometryQueries } from "./NativePhysicalGeometryQueries";
import { createNativePhysicalGeometryQueries } from "./createNativePhysicalGeometryQueries";

describe("createNativePhysicalGeometryQueries", () => {
  test("keeps the brand behind a plain prototype and own stock methods", () => {
    const geometry = createNativePhysicalGeometryQueries();
    assert.equal(Object.getPrototypeOf(geometry), Object.prototype);
    assert.deepEqual(Object.keys(geometry).sort(), ["contact", "minimumY", "project"]);
    assert.equal(
      NativePhysicalGeometryQueries.stock(geometry, "contact", NativePhysicalGeometryQueries.contactMethod),
      true,
    );
    // Each call brands a separate provider.
    assert.notEqual(createNativePhysicalGeometryQueries(), geometry);
  });
});
