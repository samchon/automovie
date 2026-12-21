import type { IHumanAction } from "../human-action/IHumanAction";

interface ICrawlGait {
  readonly up: boolean;
  readonly knees: boolean;
  readonly paired: boolean;
  readonly riseToStand: boolean;
  readonly settledBase: "kneeling" | "crouched";
  readonly exitBase: "standing" | "kneeling" | "crouched";
}

/** Resolve structural floor-gait support, pairing and exit intent from the crawl part. */
export function crawlGait(
  props: Extract<IHumanAction.Part, { type: "crawl" }>["props"],
): ICrawlGait {
  const up = props.chest === "up";
  const rear = props.rear ?? (up ? "foot" : "knee");
  const knees = rear === "knee";
  const paired = props.pairing === "paired";
  const settledBase = knees ? "kneeling" : "crouched";
  const exitBase = props.exit ?? settledBase;
  return { up, knees, paired, riseToStand: exitBase === "standing", settledBase, exitBase };
}
