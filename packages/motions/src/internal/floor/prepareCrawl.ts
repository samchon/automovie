import { compileFittedSteps } from "../motion-compiler/composition/compileFittedSteps";

/** The crawl fit sets its own clock; only a fitted non-inchworm crawl ends decisively down. */
export const prepareCrawl: ReturnType<typeof compileFittedSteps<"crawl">> = compileFittedSteps(
  "crawl",
  {},
);
