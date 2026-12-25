import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAppearanceSource } from "./IHumanAppearanceSource";
import { digestHumanAppearance } from "./digestHumanAppearance";

const worn: IHumanAppearanceSource = {
  hair: { style: "bob", color: "brown", length: 200, curl: "I", hairline: "round" },
  skin: { oiliness: 0.5, wrinkles: 0 },
};

test("a field that the digest does not know changes it", (): void => {
  const more: IHumanAppearanceSource = {
    ...worn,
    hair: { ...worn.hair!, ...{ notYetDeclared: 1 } },
  };
  assert.notEqual(digestHumanAppearance(more), digestHumanAppearance(worn));
});

test("the order of the fields does not change it", (): void => {
  assert.equal(digestHumanAppearance({ skin: worn.skin!, hair: worn.hair! }), digestHumanAppearance(worn));
});
