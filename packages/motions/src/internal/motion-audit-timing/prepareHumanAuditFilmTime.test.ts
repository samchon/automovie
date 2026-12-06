import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanAuditFilmTime } from "./prepareHumanAuditFilmTime";

test("maps span seconds onto the film from the span's start", () => {
  const { duration, absolute } = prepareHumanAuditFilmTime(1.25, 3.5);
  assert.equal(duration, 2.25);
  assert.equal(absolute(0), 1.25);
  assert.equal(absolute(1), 2.25);
});

test("lands the span's last second exactly on its film end", () => {
  // From 0.1 s to 3/7 s the sum start + duration rounds one ulp short of the
  // end; the last second still reads back as the end itself.
  const end: number = 3 / 7;
  const { duration, absolute } = prepareHumanAuditFilmTime(0.1, end);
  assert.notEqual(0.1 + duration, end);
  assert.equal(absolute(duration), end);
});
