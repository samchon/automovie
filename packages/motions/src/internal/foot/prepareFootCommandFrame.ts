import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { contact as humanSupportFrameContact } from "../carrier-support/human-support-frame/contact";
import { personContactSupport } from "../law/personContactSupport";
import type { IFootCommandFrame } from "./IFootCommandFrame";

/** Bind a foot's existing support as a live input when it has a scene frame. */
export function prepareFootCommandFrame(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  command: "bounce" | "slide",
  start: number,
): IFootCommandFrame {
  const support: IAutoMovieMotionHumanContactWindow.ISupport =
    humanSupportFrameContact(context, `${side}Foot`);
  if (support.kind === "ground") return { support };
  let target: IAutoMovieMotionFrameTarget;
  if (support.kind === "prop")
    target = support.point === undefined
      ? { type: "root", entity: support.subject }
      : { type: "site", entity: support.subject, site: support.point };
  else {
    const site: ReturnType<typeof personContactSupport> = personContactSupport(
      support,
    );
    target = site.type === "bone"
      ? { type: "link", entity: support.subject, link: site.bone }
      : { type: "site", entity: support.subject, site: site.region };
  }
  return {
    support,
    input: { name: `foot.${command} ${side} ${start}`, target },
    at: AutoMovieMotionHumanFrame.prepareAt(context, { target }),
  };
}
