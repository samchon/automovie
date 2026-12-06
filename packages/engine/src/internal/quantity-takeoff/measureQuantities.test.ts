import type { AutoMovieQuantitySubject, IAutoMovieDrawingGap, IAutoMovieQuantityFinding, IAutoMovieQuantityReport } from "@automovie/interface";

import { canonicalDrawingEnvironment } from "../../../../../tooling/test-runner/src/support/engine/canonicalDrawingEnvironment";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { QUANTITY_SUBJECTS } from "./QUANTITY_SUBJECTS";
import { measureQuantities } from "./measureQuantities";

// The atelier: 6 elements, a 10 x 3 x 6 m hall and a 10 x 0.5 x 6 m roof deck,
// a 0.9 x 2.1 m door, an oculus of radius 0.3 m and a vent without a profile.
const total = (report: IAutoMovieQuantityReport, subject: AutoMovieQuantitySubject): number =>
  report.findings.find((finding: IAutoMovieQuantityFinding): boolean => finding.subject === subject)!.total;

void test("takes off counts, opening area and space volume", (): void => {
  const report: IAutoMovieQuantityReport = measureQuantities({ environment: canonicalDrawingEnvironment() });
  assert.equal(report.protocol, "automovie.quantity.v1");
  assert.equal(report.environment, "atelier");
  assert.deepEqual(
    report.findings.map((finding: IAutoMovieQuantityFinding): AutoMovieQuantitySubject => finding.subject),
    QUANTITY_SUBJECTS,
  );
  assert.equal(total(report, "element-count"), 6);
  assert.equal(total(report, "opening-count"), 3);
  assert.ok(Math.abs(total(report, "opening-area") - (1.89 + Math.PI * 0.09)) < 1e-5);
  assert.ok(Math.abs(total(report, "space-volume") - 210) < 1e-5);
});

void test("names the profile-less opening and the fixed gaps in subject order", (): void => {
  const gaps: IAutoMovieDrawingGap[] = measureQuantities({ environment: canonicalDrawingEnvironment() }).gaps;
  const area: IAutoMovieDrawingGap | undefined = gaps.find((gap: IAutoMovieDrawingGap): boolean => gap.subject === "opening-area");
  assert.equal(area!.status, "not-run");
  assert.match(area!.reason, /^1 opening\(s\) declare no void/);
  const subjects: string[] = gaps.map((gap: IAutoMovieDrawingGap): string => gap.subject);
  assert.deepEqual(subjects, [...subjects].sort());
});

void test("digests the same environment identically", (): void => {
  assert.equal(
    measureQuantities({ environment: canonicalDrawingEnvironment() }).digest,
    measureQuantities({ environment: canonicalDrawingEnvironment() }).digest,
  );
});

void test("refuses a contributor bound below one", (): void => {
  assert.throws(
    () => measureQuantities({ environment: canonicalDrawingEnvironment(), maxContributors: 0 }),
    /quantity report contributor bound must be at least 1, but was 0/,
  );
});
