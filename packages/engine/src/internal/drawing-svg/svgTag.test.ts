import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { svgTag } from "./svgTag";

void test("writes an indented self-closing tag with escaped attribute values", (): void => {
  assert.equal(
    svgTag("line", [
      ["x1", "0.000"],
      ["class", `cut "a"`],
    ]),
    `  <line x1="0.000" class="cut &quot;a&quot;" />`,
  );
});

void test("writes an opening tag when not self-closing", (): void => {
  assert.equal(svgTag("g", [["id", "plan"]], false), `<g id="plan">`);
});
