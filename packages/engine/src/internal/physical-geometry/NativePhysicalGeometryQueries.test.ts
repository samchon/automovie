import type { IAutoMoviePreparePhysicalGeometry } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { NativePhysicalGeometryQueries } from "./NativePhysicalGeometryQueries";

type Queries = IAutoMoviePreparePhysicalGeometry.IQueries;

describe("NativePhysicalGeometryQueries", () => {
  const { contactMethod, minimumYMethod, projectMethod } = NativePhysicalGeometryQueries;

  test("recognises its own instance holding each stock method", () => {
    const geometry: NativePhysicalGeometryQueries = new NativePhysicalGeometryQueries();
    assert.equal(NativePhysicalGeometryQueries.stock(geometry, "contact", contactMethod), true);
    assert.equal(NativePhysicalGeometryQueries.stock(geometry, "minimumY", minimumYMethod), true);
    assert.equal(NativePhysicalGeometryQueries.stock(geometry, "project", projectMethod), true);
  });

  test("refuses a copied provider and a replaced method", () => {
    const copy: Queries = { contact: contactMethod, minimumY: minimumYMethod, project: projectMethod };
    assert.equal(NativePhysicalGeometryQueries.stock(copy, "contact", contactMethod), false);
    const geometry: NativePhysicalGeometryQueries = new NativePhysicalGeometryQueries();
    geometry.minimumY = (): number => 0;
    assert.equal(NativePhysicalGeometryQueries.stock(geometry, "minimumY", minimumYMethod), false);
    assert.equal(NativePhysicalGeometryQueries.stock(geometry, "contact", contactMethod), true);
  });

  test("inspects an accessor without invoking it", () => {
    const geometry: NativePhysicalGeometryQueries = new NativePhysicalGeometryQueries();
    let reads: number = 0;
    Object.defineProperty(geometry, "project", {
      configurable: true,
      get: (): Queries["project"] => {
        ++reads;
        return projectMethod;
      },
    });
    assert.equal(NativePhysicalGeometryQueries.stock(geometry, "project", projectMethod), false);
    assert.equal(reads, 0);
  });
});
