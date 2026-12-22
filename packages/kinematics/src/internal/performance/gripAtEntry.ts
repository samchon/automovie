import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";

/** The site on which a hand took a prop, or undefined when no measured site names the grip. */
export function gripAtEntry(
  earlier: readonly IHumanAction[],
  prop: string,
  holder: string,
  side: AutoMovieHumanSide,
  /** The site by which the prop was held as the performance opened. */
  entered: string | undefined,
): string | undefined {
  let site: string | undefined = entered;
  for (const { row, parts } of earlier) for (const part of parts) {
    if (part.type === "custodyShare") {
      if (part.props.prop !== prop) continue;
      const grip = part.props.holders.find((item) => (item.subject ?? row.performer) === holder && item.side === side);
      if (grip) site = grip.along ? undefined : grip.site;
    } else if (part.type === "custodyTransfer") {
      const { to } = part.props;
      if (part.props.prop === prop && to.type === "hand" && (to.subject ?? row.performer) === holder && to.side === side)
        site = undefined;
    } else if (row.performer !== holder) continue;
    else if (part.type === "gripOn") {
      const { target, take } = part.props;
      if (part.props.side === side && take !== false && target.entity === prop)
        site = target.type === "site" && !target.along ? target.site : undefined;
    } else if (part.type === "custodyReceive") {
      if (part.props.side === side && part.props.prop === prop) ({ site } = part.props);
    } else if ((part.type === "custodyRegrip" || part.type === "intercept") && part.props.prop === prop) site = undefined;
  }
  return site;
}
