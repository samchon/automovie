import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { pinSurface } from "../surface-touch/pinSurface";
import type { IReadSource } from "./IReadSource";
import type { IStatementSources } from "./IStatementSources";
import { addBodyEnds } from "./addBodyEnds";
import { addMassEnds } from "./addMassEnds";
import { solidLinks } from "./solidLinks";

/**
 * Add the links at which a frame ends.
 *
 * A frame held at another moment is a number, and one of the base is read from the base, so
 * both stay in the world. What one with a delay ends at has moved before, so it is a target
 * like any other that does not come along.
 *
 * @param target Whether the frame is the target of something that goes there.
 */
export function addFrameEnds(
  staging: IAutoMovieResolvedStaging,
  { loose, masses }: Pick<IStatementSources, "loose" | "masses">,
  source: IReadSource,
  frame: IAutoMovieResolvedFrame,
  target: boolean = false,
): void {
  add(frame);

  function add(one: IAutoMovieResolvedFrame): void {
    if (one.type === "loose") {
      loose.add(one.body);
      const carried = pinSurface(staging, one);
      if (carried.type === "fixed") source.ends.push({ body: one.body, link: carried.link, target });
      // Loose points are read in world space. The other end still has a
      // complete chain of movable links even when there is no second link.
      source.world = true;
      return;
    }
    if (one.type === "fixed") {
      if (one.body < 0) source.world = true;
      else source.ends.push({ body: one.body, link: one.link, target });
      return;
    }
    const { rule, of, bodies } = one;
    switch (rule.type) {
      case "held":
      case "base":
        source.world = true;
        break;
      case "delayed":
        source.world = true;
        for (const inner of of)
          addFrameEnds(staging, { loose, masses }, source, inner, true);
        break;
      case "offset":
      case "carried":
      case "aligned":
        of.forEach(add);
        break;
      case "between":
        of.forEach((member, index: number): void => {
          if (rule.members[index]!.weight > 0) add(member);
        });
        break;
      case "aimed":
        add(of[0]!);
        addFrameEnds(staging, { loose, masses }, source, of[1]!, true);
        if (rule.upright !== undefined) source.world = true;
        break;
      case "projected":
        of.forEach(add);
        source.world = true;
        for (const body of bodies)
          addBodyEnds(source, body, solidLinks(staging.bodies[body]!.rig), target);
        break;
      case "mass":
        addMassEnds(staging, masses, source, bodies, target);
        break;
    }
  }
}
