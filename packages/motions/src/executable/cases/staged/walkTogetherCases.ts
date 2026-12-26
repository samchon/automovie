import type { AutoMovieBodySide } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import type { AutoMovieMotionClosing } from "../../../primitives/closing/AutoMovieMotionClosing";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionGrappling } from "../../../templates/interaction/grappling/AutoMovieMotionGrappling";
import { AXES } from "./AXES";
import { BEGIN } from "./BEGIN";
import { bodySeen as seen } from "./bodySeen";
import type { IStagedCase } from "./IStagedCase";
import { companyCase } from "./companyCase";
import { gaitOf } from "./gaitOf";
import { goesAlong } from "./goesAlong";
import { graspOf } from "./graspOf";
import { laidOn } from "./laidOn";
import { palmsMeet } from "./palmsMeet";
import { promised } from "./promised";
import { standsUntil } from "./standsUntil";
import { outOf } from "../../../internal/whole-body/outOf";

/**
 * Two or three persons who walk side by side and hold each other: hand in hand, arm in arm, one who
 * is supported by one or two helpers, and one who is led by the elbow.
 *
 * All places beside the sites of the skin, all metres, degrees and seconds are chosen.
 */
export function walkTogetherCases(): readonly IStagedCase[] {
  const hands: IHolds = [{ grip: palmsMeet(onPart("a", "rightPalm"), onPart("b", "leftPalm"), "along", 35), closes: graspOf({ on: "b", open: "eased" }) }];
  const beside = [{ id: "b", at: { x: -0.45, y: 0, z: 0 } }] as const;
  return [
    walked("social-act-hand-walk", { others: beside, holds: hands }), walked("social-act-hand-walk-in-step", { others: beside, holds: hands, step: 0.36, inStep: true }),
    // The host lays the own forearm before the body, and the guest's hand lies on it.
    walked("social-act-arm-in-arm", {
      others: beside, holds: [lies(["a", "rightPalm"], ["a", "abdomen"], 60), lies(["b", "leftPalm"], ["a", "rightForearm"], 60)],
    }),
    walked("social-support-walk", {
      step: 0.4, steps: 4, others: [{ id: "b", at: { x: 0.5, y: 0, z: 0 } }, { id: "c", at: { x: -0.5, y: 0, z: 0 } }],
      holds: [
        takes("b", "left", "a", "leftWrist"), lies(["b", "rightPalm"], ["a", "leftBack"], 60), takes("c", "right", "a", "rightWrist"), lies(["c", "leftPalm"], ["a", "rightBack"], 60),
      ],
    }),
    ...(["right", "left"] as const).flatMap((side) => {
      const suffix: string = side === "right" ? "" : "-left";
      // The far hand of the helper takes the near forearm, and the near one lies on the back.
      const [near, far]: readonly [AutoMovieBodySide, AutoMovieBodySide] = side === "right" ? ["left", "right"] : ["right", "left"];
      return [
        walked(`social-act-walk-alone${suffix}`, { others: [{ id: "b", at: { x: 0.45 * outOf(side), y: 0, z: 0 } }], holds: [takes("b", far, "a", `${side}Forearm`), lies(["b", `${near}Palm`], ["a", "lowerBack"], 60)] }),
        escorted(`collaboration-escort${suffix}`, side, [takes("b", far, "a", `${side}Elbow`), lies(["b", `${near}Palm`], ["a", "upperBack"], 60)]),
      ];
    }),
  ];
}

type IHolds = AutoMovieMotionGrappling.IHold["holds"];

/** A palm that lies somewhere, and one whose fingers close there too. */
function lies(end: laidOn.ISkin, on: laidOn.ISkin, tilt: number): AutoMovieMotionClosing.IGrip {
  return { grip: laidOn(end, on, { tilt }), closes: null };
}
function takes(person: string, side: AutoMovieBodySide, whom: string, site: string): AutoMovieMotionClosing.IGrip {
  return { grip: laidOn([person, `${side}Palm`], [whom, site], { tilt: 60 }), closes: graspOf({ person, side, on: whom }) };
}

interface IWalk {
  readonly others: readonly Pick<companyCase.IPerson, "id" | "at">[];
  readonly holds: IHolds;

  /** Metres and number of steps. Six of 0.36 m when absent. */
  readonly step?: number;
  readonly steps?: number;

  /** Whether everybody starts with the same foot. */
  readonly inStep?: boolean;
}

/** The holds are there before the first step and stay to the end of the way. */
function walked(name: string, { others, holds, step = 0.36, steps = 6, inStep = false }: IWalk): IStagedCase {
  const way = { step, steps, seconds: 0.5 } as const;
  const everybody = [{ id: "a" }, ...others];
  return companyCase(name, {
    seconds: 0.3 + 0.7 + 0.1 + goesAlong.lasts(way) + 0.6, persons: everybody.map((person) => ({ ...person, moves: true })),
    does: () => [
      AutoMovieMotionGrappling.hold({ id: "holds", location: here(), from: BEGIN, holds, arrives: 0.7, loads: 0.1, lasts: goesAlong.lasts(way), stance: UNSTATED, returns: [] }),
      ...everybody.flatMap(({ id }, index) => [
        standsUntil(id, at("holds/closed")),
        // Inner foot with inner foot, unless they go in step.
        goesAlong({ ...way, person: id, id: `${id} walks`, from: at("holds/closed"), first: inStep || index % 2 === 0 ? "right" : "left" }),
      ]),
      ...everybody.map(({ id }) => gone(id, "holds/leaves", 0.9 * (steps - 1) * step)),
    ],
  });
}

/** One leads the other one by the elbow, with a palm between the shoulders. */
function escorted(name: string, side: AutoMovieBodySide, holds: IHolds): IStagedCase {
  const gait = { step: 0.3, seconds: 0.5, steps: 6 } as const;
  return companyCase(name, {
    seconds: 0.3 + 0.7 + 0.1 + gaitOf.lasts(gait) + 0.4, persons: [{ id: "a", moves: true }, { id: "b", at: { x: 0.45 * outOf(side), y: 0, z: 0 }, moves: true }],
    does: () => [
      ...["a", "b"].map((person) => standsUntil(person, at("leads/closed"))),
      AutoMovieMotionGrappling.hold({ id: "leads", location: here(), from: BEGIN, holds, arrives: 0.7, loads: 0.1, lasts: at("b walks/end"), stance: UNSTATED, returns: [] }),
      ...["a", "b"].map((person) => AutoMovieMotionPassage.steps({ ...gaitOf({ ...gait, person, begins: `${person} walks/begin`, stops: `${person} walks/end` }), id: `${person} walks`, location: here(), from: at("leads/closed") })),
      ...["a", "b"].map((person) => gone(person, "leads/leaves", 1.5)),
    ],
  });
}

function gone(person: string, when: string, metres: number): ReturnType<typeof promised> {
  return seen.moved(onPart(person), STAGE_START.id, when, { least: metres }, AXES.ahead);
}
