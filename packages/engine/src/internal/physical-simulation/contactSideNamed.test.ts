import type { IAutoMovieContactReceipt } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { contactSideNamed } from "./contactSideNamed";

describe("contactSideNamed", () => {
  const side = (fields: Partial<IAutoMovieContactReceipt["a"]>): IAutoMovieContactReceipt["a"] =>
    ({ body: "hero", bone: "foot", shape: "sole", material: "rubber", ...fields }) as IAutoMovieContactReceipt["a"];

  test("accepts a side with every name", () => {
    assert.equal(contactSideNamed(side({})), true);
  });

  test("refuses a blank body, bone, shape or material", () => {
    assert.equal(contactSideNamed(side({ body: " " })), false);
    assert.equal(contactSideNamed(side({ bone: "" })), false);
    assert.equal(contactSideNamed(side({ shape: "\t" })), false);
    assert.equal(contactSideNamed(side({ material: "" })), false);
  });
});
