import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import type { AutoMovieArchetypeEquineBank } from "../../animals/AutoMovieArchetypeEquineBank";
import type { AutoMovieArchetypeEquineScramble } from "../../animals/AutoMovieArchetypeEquineScramble";
import { admitEquineBankArchetype } from "../equine-body-placement/admitEquineBankArchetype";
import { admitEquineScrambleArchetype } from "../equine-body-placement/admitEquineScrambleArchetype";
import type { AutoMovieArchetypeQuadruped } from "../../animals/AutoMovieArchetypeQuadruped";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/AutoMovieArchetypeQuadrupedGait";
import type { IEquineEdgeEdge } from "../equine-body-placement/IEquineEdgeEdge";
import { ofEquineEdge } from "../equine-body-placement/ofEquineEdge";
import type { IEquineJumpRequest } from "../equine-flight/IEquineJumpRequest";
import { admitEquineJump } from "../equine-flight/admitEquineJump";
import type { IEquineLateralWindow } from "../equine-body-placement/IEquineLateralWindow";
import { admitEquineLateral } from "../equine-body-placement/admitEquineLateral";

import type { IEquineFootworkPlan } from "./IEquineFootworkPlan";
import type { IEquineFootworkInstant } from "./IEquineFootworkInstant";
import type { IEquineFootworkSlide } from "./IEquineFootworkSlide";
import type { EquineFootworkTechnique } from "./EquineFootworkTechnique";

/**
 * Freeze authored equine technique choices after validating their route
 * context.
 * @param archetype Exact source archetype identity.
 * @param trajectory Caller-owned trajectory before sampling.
 * @param plan Its admitted geometry and speed profile.
 * @param gait Optional fixed gait in the public ride request.
 * @param hooves The neutral hoof endpoints in model metres, which fix the
 * pirouette heading.
 * @param centred The moving stance centres, under each attachment, which fix
 * the shoulder-in heading.
 * @param reach The fore limb's length, attachment to hoof, metres, which
 * bounds a scramble's climb per bound.
 * @param tail The rigid tail, which bounds a bank slide's sit.
 * @returns Independent registration for the gait selector, event reader, goal
 * sampler, lateral headings and the jump request.
 * @throws {AutoMovieArchetypeRefusal} For an unsupported animal, travel
 * context, inconsistent authored timing, an inadmissible lateral figure,
 * jump or baulk, or a second jump.
 */
export function prepareEquineFootwork(
  archetype: string,
  trajectory: AutoMovieArchetypeQuadruped.IRideTrajectory,
  plan: AutoMovieArchetypeTrajectory.IPlan,
  gait: AutoMovieArchetypeQuadrupedGait.Gait | undefined,
  hooves: Readonly<
    Record<AutoMovieArchetypeQuadrupedBody.Limb, IAutoMovieVector3>
  >,
  centred: Readonly<
    Record<AutoMovieArchetypeQuadrupedBody.Limb, IAutoMovieVector3>
  >,
  reach: number,
  tail: AutoMovieArchetypeEquineBank.ITail,
): IEquineFootworkPlan {
  const backing: Set<number> = new Set();
  const lateral: IEquineLateralWindow[] = [];
  const bank: AutoMovieArchetypeEquineBank.IWindow[] = [];
  const scramble: AutoMovieArchetypeEquineScramble.IWindow[] = [];
  const edges: IEquineEdgeEdge[] = [];
  const cues: IEquineFootworkInstant[] = [];
  let jump: IEquineJumpRequest | undefined;
  let slide: IEquineFootworkSlide | undefined;
  for (let index: number = 0; index < trajectory.legs.length; ++index) {
    const leg: AutoMovieArchetypeQuadruped.IRideLeg = trajectory.legs[index]!;
    const technique: EquineFootworkTechnique | undefined = leg.equineFootwork;
    if (technique === undefined) continue;
    if (technique === null)
      refuse(index, "Equine footwork requires an authored technique record");
    if (archetype !== "horse" && archetype !== "pony")
      refuse(index, "Equine footwork requires a horse or pony source");
    const span: AutoMovieArchetypeTrajectory.ILegSpan = plan.legSpans[index]!;
    const first: number = plan.when(span.from);
    const end: number = plan.when(span.from + span.span);
    if (
      technique.kind === "shoulder-in" ||
      technique.kind === "leg-yield" ||
      technique.kind === "half-pass" ||
      technique.kind === "pirouette"
    ) {
      const window: IEquineLateralWindow = admitEquineLateral(
        archetype,
        index,
        leg,
        technique,
        plan,
        hooves,
        centred,
      );
      lateral.push(window);
      cues.push(
        { time: window.from, label: `${window.kind}Start` },
        { time: window.to, label: `${window.kind}End` },
      );
      continue;
    }
    if (technique.kind === "jump" || technique.kind === "baulk") {
      const request: IEquineJumpRequest | undefined = admitEquineJump(
        archetype,
        index,
        leg,
        technique,
        plan,
        trajectory.footing,
      );
      if (request === undefined)
        cues.push(
          { time: end, label: "baulkStop" },
          { time: end + leg.pause!, label: "baulkSettle" },
        );
      else if (jump !== undefined) refuse(index, "One ride plans one jump");
      else jump = request;
      continue;
    }
    if (technique.kind === "bank-slide") {
      const window: AutoMovieArchetypeEquineBank.IWindow =
        admitEquineBankArchetype(
          archetype,
          index,
          leg,
          technique,
          trajectory.legs.length,
          plan,
          trajectory.footing,
          hooves.leftHind.z,
          tail,
        );
      bank.push(window);
      edges.push(...ofEquineEdge(trajectory.legs, index, plan, hooves));
      cues.push(
        { time: window.from, label: "bankSlideStart" },
        { time: window.from + window.entry, label: "bankSlideSat" },
        { time: window.to - window.exit, label: "bankSlideRise" },
        { time: window.to, label: "bankSlideEnd" },
      );
      continue;
    }
    if (technique.kind === "bank-scramble") {
      const window: AutoMovieArchetypeEquineScramble.IWindow =
        admitEquineScrambleArchetype(
          archetype,
          index,
          leg,
          technique,
          trajectory.legs.length,
          plan,
          trajectory.footing,
          reach,
        );
      scramble.push(window);
      edges.push(...ofEquineEdge(trajectory.legs, index, plan, hooves));
      cues.push(
        { time: window.from, label: "bankScrambleStart" },
        ...window.bounds
          .slice(1, -1)
          .map(
            (time: number): IEquineFootworkInstant => ({ time, label: "bankBound" }),
          ),
        { time: window.to, label: "bankScrambleEnd" },
      );
      continue;
    }
    if (leg.kind !== "straight" || (leg.rise ?? 0) !== 0)
      refuse(index, "Equine footwork requires a level straight trajectory leg");
    switch (technique.kind) {
      case "rein-back": {
        if (
          !leg.reverse ||
          (leg.gait ?? gait ?? "walk") !== "walk" ||
          plan.at(first).speed !== 0 ||
          plan.at(end).speed !== 0
        )
          refuse(
            index,
            "Rein-back requires a backward walk from rest to rest",
          );
        backing.add(index);
        break;
      }
      case "slide-stop": {
        const { duration, entry, advance } = technique;
        const from: number = end - duration;
        const contact: number = from + entry;
        if (
          leg.reverse ||
          index !== trajectory.legs.length - 1 ||
          advance <= 0 ||
          from < first ||
          contact <= from ||
          end <= contact ||
          plan.at(end).speed !== 0 ||
          plan.at(from).speed <= plan.at(contact).speed ||
          plan.at(contact).speed <= 0
        )
          refuse(
            index,
            "A slide needs an entry and positive stance advance inside a terminal deceleration to rest",
          );
        slide = { from, contact, advance };
        break;
      }
      default:
        refuse(index, "Unknown equine footwork");
    }
  }
  return {
    backing,
    instants: [
      ...cues,
      ...(slide === undefined
        ? []
        : [
            { time: slide.from, label: "slideStopEntry" },
            { time: slide.contact, label: "slideStopContact" },
            { time: slide.contact, label: "leftHindOn" },
            { time: slide.contact, label: "rightHindOn" },
            { time: plan.end, label: "slideStopEnd" },
          ]),
    ],
    slide,
    lateral,
    bank,
    scramble,
    edges,
    distance: (t: number): number => plan.at(t).distance,
    ...(jump === undefined ? {} : { jump }),
  };

  /**
   * Report the authored leg that cannot supply the requested footwork.
   */
  function refuse(index: number, reason: string): never {
    throw new AutoMovieArchetypeRefusal({
      kind: "parameter",
      archetype,
      axis: `legs[${index}].equineFootwork`,
      value: null,
      feasible: null,
      reason,
      fix: "Choose a matching route and film-animation parameters.",
    });
  }
}
