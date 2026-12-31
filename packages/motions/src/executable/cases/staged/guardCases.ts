import type { AutoMovieBodySide } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { outOf } from "../../../internal/whole-body/outOf";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { AutoMovieMotionFight } from "../../../templates/activity/striking/AutoMovieMotionFight";
import { AXES } from "./AXES";
import { GROUND_TOP } from "./GROUND_TOP";
import type { IStagedCase } from "./IStagedCase";
import { beat } from "../../../internal/whole-body/beat";
import { bodySeen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { fightAct } from "./fightAct";
import { fightWay } from "./fightWay";
import { footRaised } from "./footRaised";
import { footing } from "./footing";
import { limbs } from "./limbs";
import { setCase } from "./setCase";
import { stanceWay } from "./stanceWay";

/** A fighting stance with both fists before the jaw, and steps that keep it. */
export function guardCases(): readonly IStagedCase[] {
  return [
    ...SIDES.map(guarded),
    going("strike-step-one", { steps: 1, along: "forward", metres: 0.3 }), going("strike-step-two", { steps: 2, along: "forward", metres: 0.3 }),
    ...SIDES.flatMap((lead) => WAYS.map((along) => going(`strike-fighting-step-${lead}-${along}`, { lead, steps: 1, along, metres: 0.24 }))),
    // The feet of a fencer, whose hands are not up.
    going("strike-stage-blade-footwork", { steps: 1, along: "forward", metres: 0.3, hands: false }), ...WAYS.map((along) => going(`blade-footwork-${along}`, { steps: 1, along, metres: 0.24, hands: false })),
  ];
}

interface ISteps {
  /** The foot ahead. The left one when absent. */
  readonly lead?: AutoMovieBodySide;

  /** How often both feet go so many metres one way. */
  readonly steps: number;
  readonly along: (typeof WAYS)[number];
  readonly metres: number;

  /** Whether both fists are up. They are when absent. */
  readonly hands?: boolean;
}

const GUARD_STANCE: AutoMovieMotionFight.IStance = {
  ...fightWay.STANCE, handArrives: 0.4,
  fist: { arrives: 0.35, out: 0.05, ahead: 0.28 },
};

/** The stance alone, with the one foot ahead or the other. */
function guarded(lead: AutoMovieBodySide): IStagedCase {
  return companyCase(`strike-guard-${lead}`, {
    seconds: 1.8, persons: [{ id: "a", moves: true }],
    does: () => [
      AutoMovieMotionFight.guard({ id: "guards", location: here(), from: STAGE_START, body: "a", lead, ground: GROUND_TOP, stance: GUARD_STANCE }), ...stands(lead, "guards/arrival"), ...raised("guards/arrival", "guards/arrival"),
    ],
  });
}

/** One foot is ahead of the other one. */
function stands(lead: AutoMovieBodySide, when: string) {
  return [bodySeen.past(`${lead}Sole`, `${otherOf(lead)}Sole`, AXES.ahead, when, { least: limbs.metre(STANCE - 0.04), most: limbs.metre(STANCE + 0.04) })];
}

/** Both fists are before the jaw at a moment, and up until another one. */
function raised(when: string, until: string) {
  return SIDES.flatMap((side) => [
    bodySeen.past(`${side}Palm`, `${side}Jaw`, AXES.ahead, when, { least: limbs.arm(0.035) }), bodySeen.past(`${side}Palm`, `${side}UpperArm`, AXES.up, when === until ? when : [when, until], { least: limbs.arm(0.087) }),
  ]);
}

function going(name: string, { lead = "left", steps, along, metres, hands = true }: ISteps): IStagedCase {
  const rear: AutoMovieBodySide = otherOf(lead);
  const way = { forward: { x: 0, z: 1 }, back: { x: 0, z: -1 }, left: { x: 1, z: 0 }, right: { x: -1, z: 0 } }[along];
  // The foot on the side of the way goes first, so the feet never cross.
  const first: AutoMovieBodySide = along === "forward" ? lead : along === "back" ? rear : along;
  const second: AutoMovieBodySide = otherOf(first);
  const placed = (side: AutoMovieBodySide, times: number): stanceWay.IFoot => ({ x: way.x * metres * times, z: way.z * metres * times + (side === lead ? STANCE : 0) });
  const between = (side: AutoMovieBodySide, times: number) => {
    const { x = 0, z = 0 } = placed(side, times - 0.5);
    return footRaised(side, limbs.metres({ x, y: 0.04, z }));
  };
  const root = (times: number, y: number = -0.06) => setCase.hipsAt(limbs.metres({ x: way.x * metres * times, y, z: way.z * metres * times + STANCE / 2 }));
  const each: readonly number[] = Array.from({ length: steps }, (_, index) => index + 1);
  const out: number = outOf(rear);
  const leaves = (side: AutoMovieBodySide, after: number): string | null => (after >= steps ? null : `${side === first ? "leaves" : "follows"}${after + 1}`);
  return companyCase(name, {
    seconds: 1.8 + 1.2 * steps, persons: [{ id: "a", moves: true }],
    does: () => [
      AutoMovieMotionPassage.course({
        id: "goes", location: here(), from: STAGE_START, balanced: [{ bodies: ["a"], from: "begin", to: "loads" }, { bodies: ["a"], from: `lands${steps}`, to: null }],
        beats: [
          beat("still", GUARD_STANCE.still), beat("loads", GUARD_STANCE.loads, { root: setCase.hipsAt(limbs.metres({ x: 0.06 * out, y: -0.02 })), sets: "still" }), beat("passes", GUARD_STANCE.passes, { named: [footRaised(lead, limbs.metres({ y: 0.05, z: STANCE / 2 }))] }), beat("guard", GUARD_STANCE.guard, { root: root(0) }),
          ...each.flatMap((n) => [
            beat(`leaves${n}`, n === 1 ? 0.25 : 0.12, { root: root(n - 0.95) }), beat(`over${n}`, 0.12, { named: [between(first, n)] }), beat(`sets${n}`, 0.14, { root: root(n - 0.5) }),
            beat(`follows${n}`, 0.1, { root: root(n - 0.3) }), beat(`closes${n}`, 0.12, { named: [between(second, n)] }), beat(`lands${n}`, 0.14, { root: root(n) }),
          ]),
        ],
        contacts: [
          ...FOOT_PARTS.map((part) => footing(`${lead}${part}`, {}, { from: "begin", to: "loads", sets: null })),
          stanceWay.placed(lead, inLegs(placed(lead, 0)), { from: "guard", to: leaves(lead, 0), sets: null }, limbs.legOf("a")), stanceWay.placed(rear, {}, { from: "begin", to: leaves(rear, 0), sets: null }),
          ...each.flatMap((n) => [
            stanceWay.placed(first, placed(first, n), { from: `sets${n}`, to: leaves(first, n), sets: null }), stanceWay.placed(second, placed(second, n), { from: `lands${n}`, to: leaves(second, n), sets: null }),
          ]),
        ],
      }),
      ...(hands ? fightAct.guards({ arrives: at("goes/guard") }) : []),
      ...stands(lead, "goes/guard"), ...SIDES.map((side) => bodySeen.moved(`${side}Sole`, "goes/guard", `goes/lands${steps}`, { least: limbs.metre(steps * metres - 0.03), most: limbs.metre(steps * metres + 0.03) }, { x: way.x, y: 0, z: way.z })),
      ...(hands ? raised("goes/guard", `goes/lands${steps}`) : []),
    ],
  });
}

const WAYS = ["forward", "back", "left", "right"] as const;

/** Metres from one foot to the other one ahead. */
const STANCE: number = 0.32;

/** A place of a foot in legs of the figure. */
function inLegs({ x = 0, z = 0 }: stanceWay.IFoot): stanceWay.IFoot {
  return { x: limbs.inLegs(x), z: limbs.inLegs(z) };
}
