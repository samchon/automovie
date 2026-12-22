import type { IHumanAction } from "../human-action/IHumanAction";

interface ICrawlGait {
  readonly up: boolean;
  readonly knees: boolean;
  readonly paired: boolean;
  readonly riseToStand: boolean;
  readonly settledBase: "kneeling" | "crouched";
  readonly exitBase: "standing" | "kneeling" | "crouched";
}

/** Read the base the crawling limbs settle on, and the one the body leaves in. */
export function crawlGait(
  props: Extract<IHumanAction.Part, { type: "crawl" }>["props"],
): ICrawlGait {
  const knees: boolean = props.rear === "knee";
  const settledBase: ICrawlGait["settledBase"] = knees ? "kneeling" : "crouched";
  return {
    up: props.chest === "up", knees, paired: props.pairing === "paired",
    riseToStand: props.exit === "standing", settledBase, exitBase: props.exit ?? settledBase,
  };
}
