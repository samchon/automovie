import assert from "node:assert/strict";
import { test } from "vitest";

import { humanBodyLawPrepareSources } from "../../body-anatomy/body-law/humanBodyLawPrepareSources";
import { F_AVERAGE } from "../../test/people/F_AVERAGE";
import { M_AVERAGE } from "../../test/people/M_AVERAGE";

test.each([M_AVERAGE, F_AVERAGE])("the palm contains the knuckles before any finger is joined", (person): void => {
  const sources: ReturnType<typeof humanBodyLawPrepareSources> = humanBodyLawPrepareSources(person.params);
  for (const side of ["left", "right"] as const) {
    const arm = sources.limbSources().arm(side);
    assert.ok(arm.success);
    for (const { digit } of arm.value.fingers()) {
      const connection = digit.attachment;
      assert.ok(connection?.jointSection, digit.name);
      assert.ok(connection.jointSection.margin > 0, `${digit.name} margin ${connection.jointSection.margin} mm`);
    }
  }
});
