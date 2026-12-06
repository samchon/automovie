import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { escapeXml } from "./escapeXml";

void test("escapes the five XML special characters, ampersand first", (): void => {
  assert.equal(escapeXml(`a & b < c > d "e" 'f'`), "a &amp; b &lt; c &gt; d &quot;e&quot; &apos;f&apos;");
  assert.equal(escapeXml("&lt;"), "&amp;lt;");
  assert.equal(escapeXml("plain"), "plain");
});
