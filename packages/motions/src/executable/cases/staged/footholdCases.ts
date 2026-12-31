import { AutoMovieArchetypeKerb } from "@automovie/archetypes";
import type { AutoMovieBodySide } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { AutoMovieMotionStance } from "../../../templates/locomotion/walking/AutoMovieMotionStance";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { AXES } from "./AXES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { outOf } from "../../../internal/whole-body/outOf";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen } from "./bodySeen";
import { footRaised } from "./footRaised";
import { footing } from "./footing";
import { handCase } from "./handCase";
import { limbs } from "./limbs";
import { onSides } from "./onSides";
import { partModel } from "./partModel";
import { setCase } from "./setCase";
import { HANGING } from "../../../internal/whole-body/HANGING";

/**
 * Stances set against a force that is yet to come, and a kerb that is stepped over.
 *
 * All sizes and seconds are chosen, and the kerb says how far a step over it goes.
 */
export function footholdCases(): readonly IStagedCase[] {
  return [braces("push"), braces("impact"), stepsOver("right"), stepsOver("left")];
}

/** One foot goes back, the hips sink between both, and the palms look ahead before the breast. */
function braces(kind: "push" | "impact"): IStagedCase {
  const hands = onSides({ fingers: FINGERS.five, at: { out: limbs.arm(0.28), up: limbs.arm(0.03), ahead: kind === "push" ? limbs.arm(0.73) : limbs.arm(0.59), fingers: { x: 0.1, y: 1, z: 0.15 }, palm: AXES.ahead } });
  return handCase(`standing-brace-${kind}`, {
    // The hands are there with the foot.
    back: null, strokes: [{ arrives: 0.95, lasts: 1.5, hands }],
    stands: () => [AutoMovieMotionStance.into({
      id: "set", location: here(), from: STAGE_START, body: "a", still: 0.3, first: "right", lift: 0.054, seconds: { loads: 0.35, crosses: 0.7, lifts: 0.3, lands: 0.3, settles: 0.35 }, right: limbs.legs({ x: -0.05, z: -0.42 }), hips: limbs.legs({ y: -0.09, z: -0.18 }), chest: limbs.legs({ z: kind === "push" ? 0 : -0.07 }),
    })],
    also: [bodySeen.moved("rightSole", "gesture/begin", "set/stance", { least: limbs.leg(0.33) }), bodySeen.moved(onPart("a"), "gesture/begin", "set/stance", { most: limbs.leg(-0.044) }, AXES.up)],
  });
}

/** One foot and then the other goes over the kerb without touching it, and one of them always bears. */
function stepsOver(lead: AutoMovieBodySide): IStagedCase {
  const trail: AutoMovieBodySide = otherOf(lead);
  const [height, near, far, over] = [0.1, 0.3, 0.55, 0.18];
  const to = (side: AutoMovieBodySide, z: number) => ({ x: limbs.leg(0.08 * outOf(side)), y: limbs.leg(-0.03), z });
  const raised = (side: AutoMovieBodySide) => footRaised(side, { y: over, z: far / 2 + 0.04 });
  const stood = (side: AutoMovieBodySide, z: number, from: string, until: string | null) => FOOT_PARTS.map((part) => footing(`${side}${part}`, { z }, { from, to: until, sets: null }));
  return setCase(`standing-step-over-${lead}`, {
    // The front of the kerb looks at the person.
    beside: () => [placeModel({ declaration: partModel("kerb", AutoMovieArchetypeKerb.part({ kind: "kerb", height })), at: { x: 0, y: 0, z: near + 0.125 }, facing: 180, fixed: true })],
    positions: [
      { hips: to(trail, 0.01), arms: HANGING, name: "leadToeOff", arrives: 0.25 }, { hips: to(trail, 0.1), arms: HANGING, feet: [raised(lead)], name: "lead over", arrives: 0.32 },
      { hips: { y: limbs.leg(-0.07), z: far * 0.5 }, arms: HANGING, name: "leadContact", arrives: 0.31 }, { hips: to(lead, far * 0.8), arms: HANGING, name: "trailToeOff", arrives: 0.25 },
      { hips: to(lead, far * 0.95), arms: HANGING, feet: [raised(trail)], name: "trail over", arrives: 0.38 }, { hips: to(lead, far), arms: HANGING, name: "trailContact", arrives: 0.37 },
      { hips: { z: far }, arms: HANGING, name: "settled", arrives: 0.25 },
    ],
    contacts: [
      ...stood(lead, 0, "begin", "leadToeOff"), ...stood(lead, far, "leadContact", null),
      footing(`${trail}Heel`, {}, { from: "begin", to: "leadContact", sets: null }), footing(`${trail}ToePads`, {}, { from: "begin", to: "trailToeOff", sets: null }), ...stood(trail, far, "trailContact", null),
    ],
    balanced: [{ bodies: ["a"], from: "begin", to: "leadToeOff" }, { bodies: ["a"], from: "settled", to: null }],
    also: [lead, trail].flatMap((side, index) => FOOT_PARTS.map((part) => bodySeen.past(`${side}${part}`, onPart("kerb", "top"), AXES.up, `set/${index === 0 ? "lead" : "trail"} over`, { least: 0.03 }))),
  });
}

