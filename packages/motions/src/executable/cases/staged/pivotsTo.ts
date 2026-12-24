import type { IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { keptFrom } from "../../../internal/statement/keptFrom";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/test/staging/onPart";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { standsUntil } from "./standsUntil";

/**
 * A person stands, turns on the balls of both feet and goes on standing as they then are, to the
 * end of the staging: the acts `<person> waits`, `turns`, `stands` and `settles`.
 *
 * @param props.degrees To the left of where the person faces at the begin.
 */
export function pivotsTo({ person = "a", from, degrees, arrives }: pivotsTo.ITurn): readonly IAutoMovieStagingGroup[] {
  const pads = ["leftToePads", "rightToePads"] as const;
  const turned: IAutoMovieInstantReference = at(`${person} turns/end`);
  const lies = (part: string) => ({ a: onPart("ground", "top"), b: onPart(person, part), hold: keptFrom(turned) });
  // A heel that has risen comes down where it then is.
  const comesDown = (part: string) => ({ ...lies(part), hold: { ...keptFrom(turned), y: { type: "held", value: 0 }, turnX: { type: "open" }, turnZ: { type: "open" } } as const });
  const stands = { location: here(), from: turned, lasts: null, pose: UNSTATED } as const;
  return [
    standsUntil(person, from),
    AutoMovieMotionPassage.turn({
      id: `${person} turns`, location: here(), from, arrives, balanced: [person],
      faces: { frame: onPart(person), in: held(onPart(person), STAGE_START), facing: degrees, spread: { distance: 0.06, angle: 5 } },
      pivots: pads.map((part) => ({ a: facing(held(onPart(person, part), STAGE_START)), b: onPart(person, part), hold: {} })),
    }),
    AutoMovieMotionContact.bear({ ...stands, id: `${person} stands`, balanced: [person], ends: [lies("leftToePads"), lies("rightToePads")] }),
    AutoMovieMotionContact.bear({ ...stands, id: `${person} settles`, arrives: 0.2, balanced: [], ends: [comesDown("leftHeel"), comesDown("rightHeel")] }),
  ];
}
export namespace pivotsTo {
  /** Who turns, when and how far. */
  export interface ITurn {
    /** The person `a` when absent. */
    readonly person?: string;
    readonly from: IAutoMovieInstantReference;
    readonly degrees: number;

    /** Seconds that the turn takes. */
    readonly arrives: number;
  }
}
