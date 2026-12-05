import type { IHumanPerformanceIndex } from "./IHumanPerformanceIndex";

/** The empty collections a constructed performance state fills during placement. */
export function createHumanPerformanceIndex(): IHumanPerformanceIndex {
  return {
    people: new Map(),
    props: new Map(),
    anchors: new Map(),
    actions: new Map(),
  };
}
