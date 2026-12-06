import type { IAutoMovieBuiltEnvironment, IAutoMovieServiceCheckReport, IAutoMovieServiceNetwork } from "@automovie/interface";

import { serviceEnvironment } from "../../../../../tooling/test-runner/src/support/engine/serviceFixturesInternal/serviceEnvironment";
import { serviceNetwork } from "../../../../../tooling/test-runner/src/support/engine/serviceFixturesInternal/serviceNetwork";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { serviceAnalysisSupport } from "./serviceAnalysisSupport";

const status = (reports: readonly IAutoMovieServiceCheckReport[], check: string): IAutoMovieServiceCheckReport =>
  reports.find((report: IAutoMovieServiceCheckReport): boolean => report.check === check)!;

void test("supports placement and crossings where a space states a volume, and names each discipline's missing solver", (): void => {
  const reports: IAutoMovieServiceCheckReport[] = serviceAnalysisSupport({ environment: serviceEnvironment(), network: serviceNetwork() });
  assert.equal(status(reports, "node-placement").status, "supported");
  assert.equal(status(reports, "boundary-penetration").status, "supported");
  assert.equal(status(reports, "plumbing-performance").status, "unsupported");
  assert.equal(
    reports.filter((report: IAutoMovieServiceCheckReport): boolean => report.check.endsWith("-performance")).length,
    new Set(serviceNetwork().systems.map((system): string => system.discipline)).size,
  );
});

void test("refuses placement without volumes and names the first faceless pierced boundary", (): void => {
  const environment = { spaces: [{ id: "room", cells: [] }], boundaries: [{ id: "shell" }] } as unknown as IAutoMovieBuiltEnvironment;
  const network = {
    systems: [{ discipline: "plumbing" }, { discipline: "plumbing" }, { discipline: "hvac" }],
    penetrations: [{ boundary: "shell" }, { boundary: "ghost" }],
  } as unknown as IAutoMovieServiceNetwork;
  const reports: IAutoMovieServiceCheckReport[] = serviceAnalysisSupport({ environment, network });
  assert.equal(status(reports, "node-placement").status, "unsupported");
  assert.equal(status(reports, "boundary-penetration").status, "unsupported");
  assert.equal(
    status(reports, "penetration-on-boundary-face").reason,
    'boundary "shell" declares no face, so the sleeves through it can only be placed on the runs that cite them',
  );
  assert.deepEqual(
    reports.slice(-2).map((report: IAutoMovieServiceCheckReport): string => report.check),
    ["plumbing-performance", "hvac-performance"],
  );
  assert.equal(reports.length, 10);
});
