import type { IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { ZERO } from "../../../internal/statement/ZERO";
import { OPEN } from "../../../internal/statement/OPEN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { keptFrom } from "../../../internal/statement/keptFrom";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { GROUND_TOP } from "./GROUND_TOP";
import { standsUntil } from "./standsUntil";

/**
 * A person stands, turns on the balls of both feet and goes on standing as they then are, to the
 * end of the staging: the acts `<person> waits`, `turns`, `stands` and `settles`.
 *
 * @param props.degrees To the left of where the person faces at the begin.
 */
export function pivotsTo({ person = "a", from, degrees, arrives }: pivotsTo.ITurn): readonly IAutoMovieStagingGroup[] {
  return [
    standsUntil(person, from),
    AutoMovieMotionPassage.turn({ ...pivotsTo.turned(person, degrees), id: `${person} turns`, location: here(), from, arrives, balanced: [person] }),
    ...pivotsTo.stays(person, at(`${person} turns/end`)),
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

  /** The turn itself, for an act that takes it as a part: where the person faces then, and on what. */
  export function turned(person: string, degrees: number): Pick<AutoMovieMotionPassage.ITurn, "faces" | "pivots"> {
    return {
      faces: { frame: onPart(person), in: held(onPart(person), STAGE_START), facing: degrees, spread: { distance: 0.06, angle: 5 } },
      pivots: ["leftToePads", "rightToePads"].map((part) => ({ a: facing(held(onPart(person, part), STAGE_START)), b: onPart(person, part), hold: {} })),
    };
  }

  /** The stand after such a turn, which is over at a moment: the acts `<person> stands` and `<person> settles`. */
  export function stays(person: string, over: IAutoMovieInstantReference): readonly IAutoMovieStagingGroup[] {
    const lies = (part: string) => ({ a: GROUND_TOP, b: onPart(person, part), hold: keptFrom(over) });
    // A heel that has risen comes down where it then is.
    const comesDown = (part: string) => ({ ...lies(part), hold: { ...keptFrom(over), y: ZERO, turnX: OPEN, turnZ: OPEN } as const });
    const stands = { location: here(), from: over, lasts: null, pose: UNSTATED } as const;
    return [
      AutoMovieMotionContact.bear({ ...stands, id: `${person} stands`, balanced: [person], ends: [lies("leftToePads"), lies("rightToePads")] }),
      AutoMovieMotionContact.bear({ ...stands, id: `${person} settles`, arrives: 0.2, balanced: [], ends: [comesDown("leftHeel"), comesDown("rightHeel")] }),
    ];
  }
}
