import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { asksPreparation } from "./asksPreparation";

describe("asksPreparation", () => {
  test("finds the directive after comments and other directives", () => {
    for (const source of [
      '"use prepared";\nexport default 1;',
      "'use prepared'\nexport default 1;",
      '// A duel.\n/* Two\n * lines */\n"use strict";\n"use prepared";\n',
      '#!/usr/bin/env node\r\n"use prepared"',
      '\uFEFF"use prepared"; // before the page loads',
    ])
      assert.equal(asksPreparation(source), true, source);
  });

  test("takes no other text for the directive", () => {
    for (const source of [
      "",
      '// "use prepared";\nexport default 1;',
      'import "./duel";\n"use prepared";',
      '"use prepared".length;',
      'const text = "use prepared";',
      '"use strict";\nexport default 1;',
    ])
      assert.equal(asksPreparation(source), false, source);
  });
});
