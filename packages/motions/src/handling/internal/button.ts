import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanButton,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanGrip } from "../../authoring/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanObject } from "../../perform/AutoMovieMotionHumanObject";

/*
 * Brace a fixed garment's rim with the index finger while the opposite thumb
 * pushes its button through the opening. Register as `button`. The thumb
 * drives the garment's button slider (`AutoMovieMotionHumanGrip.drive`, a
 * slide of the authored travel), so the button mesh and the thumb ride one
 * stroke; the bracing index holds the rim from the stroke's start to its end
 * (`AutoMovieMotionHumanReach.arm`). A rigid straight slider and an authored
 * bounding sphere stand in for the closure without cloth dynamics: the law
 * admits the stroke only when the whole sphere clears both faces of the panel
 * through the aperture.
 *
 * Events: `stroke` (the thumb on the button, the index on the rim), `drive`,
 * `relax` and `driven` (the button through), then `end`.
 */
export const button: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanButton> =
  AutoMovieMotionHumanAuthoring.law({
    name: "button",
    interrupts: {
      any: [
        { window: { start: "relax", end: 1 }, kind: "inertialize", entry: 0 },
      ],
    },
    plan: act,
  });

/*
 * The button's act: the hands reach the button's trailing face and the rim,
 * the thumb pushes the button through the opening along its slider while the
 * index braces the rim, and both hands return.
 * Parameter context: The garment, its sites, the stroke and the hand.
 * Returns: The act.
 */
function act(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanButton>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const p: IAutoMovieMotionHumanButton = context.params;
  admitMotion(p);
  admitGarment(context);
  const side: AutoMovieHumanSide = p.hand ?? "right";
  const other: AutoMovieHumanSide = side === "right" ? "left" : "right";
  // Each hand's approach is timed by how far it travels to its site, the
  // farther hand setting the reach and the return.
  const reach: number = Math.max(
    distance(context, `${side}Hand`, p.contact),
    distance(context, `${other}Hand`, p.rim),
  );
  const approach: IAutoMovieMotionHumanPhases.Length = {
    type: "aimed",
    reach,
    target: 2 * p.radius,
  };
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "approach", length: approach, event: false },
        { name: "stroke", length: p.duration },
        { name: "relax", length: { type: "transport", reach } },
      ],
    });
  const garment: string = p.garment;
  return {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    decisive: "driven",
    parts: [
      AutoMovieMotionHumanGrip.drive(context, {
        phases,
        target: { type: "site", entity: garment, site: p.contact },
        effector: { type: "hand", side, surface: "thumbTip" },
        mechanism: { type: "slide", travel: p.travel },
        at: "stroke",
        until: "relax",
        to: "end",
      }),
      AutoMovieMotionHumanReach.arm(context, {
        phases,
        side: other,
        shape: "point",
        stages: [
          {
            type: "goal",
            goal: {
              effector: { type: "hand", side: other, surface: "indexTip" },
              target: { type: "site", entity: garment, site: p.rim },
              align: "contact",
            },
            at: "stroke",
            until: "relax",
          },
        ],
        back: "end",
      }),
      AutoMovieMotionHumanAuthoring.part({
        contacts: [
          {
            part: `${other}Hand`,
            kind: "bear",
            region: other === "left" ? "indexTipLeft" : "indexTipRight",
            from: phases.at("stroke") / phases.duration,
            to: phases.at("relax") / phases.duration,
            support: { kind: "prop", subject: garment },
          },
        ],
      }),
    ],
  };
}

/*
 * Metres from a hand to a site of the garment where the action starts.
 */
function distance(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanButton>,
  hand: "leftHand" | "rightHand",
  site: string,
): number {
  return AutoMovieEngineVector3.length(
    AutoMovieEngineVector3.subtract(
      AutoMovieMotionHumanFrame.at(context, {
        target: { type: "site", entity: context.params.garment, site },
        seconds: 0,
      }).position,
      AutoMovieMotionHumanFrame.at(context, {
        target: { type: "link", link: hand },
        seconds: 0,
      }).position,
    ),
  );
}

/*
 * Admits a nonzero signed travel, positive dimensions in metres and a positive
 * duration in seconds, before the garment is read.
 * When a field is out of its domain: refused on that field.
 */
function admitMotion(p: IAutoMovieMotionHumanButton): void {
  if (p.travel === 0)
    refuseField("travel", p.travel, "a nonzero slider displacement in metres");
  for (const [axis, expected] of [
    ["radius", "a positive button radius in metres"],
    ["thickness", "a positive panel thickness in metres"],
    ["duration", "a positive push duration in seconds"],
  ] as const)
    if (!(p[axis] > 0)) refuseField(axis, p[axis], expected);
}

/*
 * Admits the garment: a fixed articulated model whose stationary opening and
 * rim and whose button sites riding one straight slider let the whole button
 * sphere clear both faces of the panel, the thumb's site on the button's
 * trailing face.
 * When the garment cannot stage the stroke: refused on `garment`.
 */
function admitGarment(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanButton>,
): void {
  const p: IAutoMovieMotionHumanButton = context.params;
  const reader: IAutoMovieMotionHumanPropReader = context.prop(p.garment);
  const model: IAutoMovieMotionHumanPropReader["prop"] = reader.prop;
  if (
    model.fixed !== true ||
    model.worn !== undefined ||
    model.motion !== undefined ||
    model.articulate === undefined
  )
    throw refuseGarment(
      p.garment,
      "buttoning needs a stationary articulated garment",
      "stage a fixed garment model with a button slider",
    );
  const affordances: readonly IAutoMovieAffordance[] = model.affordances ?? [];
  const opening: IAutoMovieAffordance = site(affordances, p.opening);
  const rim: IAutoMovieAffordance = site(affordances, p.rim);
  const center: IAutoMovieAffordance = site(affordances, p.button);
  const push: IAutoMovieAffordance = site(affordances, p.contact);
  const slider: IAutoMovieAffordance | undefined = affordances.find(
    (candidate: IAutoMovieAffordance): boolean => candidate.id === center.rides,
  );
  if (
    slider?.kind !== "slider" ||
    slider.rides !== undefined ||
    slider.follows !== undefined ||
    (slider.parts?.length ?? 0) === 0 ||
    push.rides !== slider.id ||
    push.id === center.id ||
    opening.rides !== undefined ||
    rim.rides !== undefined ||
    opening.kind !== "aperture" ||
    !(opening.width !== undefined && opening.width > 0) ||
    !(opening.height !== undefined && opening.height > 0)
  )
    throw refuseGarment(
      p.garment,
      "the opening and rim must be stationary and both button sites must ride one straight, independent geometry slider",
      "bind the button geometry and both button sites to that slider and declare the aperture's clear width and height",
    );

  // The button's sites at the stroke's two ends, in the aperture's frame: its
  // plane local XY at Z = 0, X centred and Y up from the sill.
  const state: Readonly<Record<string, number>> =
    reader.state?.(context.start) ?? {};
  const base: number = state[slider.id] ?? 0;
  const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    opening.frame.rotation,
  );
  const projected: IAutoMovieMotionHumanPropReader["prop"]["articulateSite"] =
    AutoMovieMotionHumanObject.articulateSite(model);
  function posed(travel: number, id: string): IAutoMovieAffordance {
    const travels: Readonly<Record<string, number>> = {
      ...state,
      [slider!.id]: travel,
    };
    return (
      projected?.(id, travels) ??
      site(model.articulate!(travels).affordances ?? [], id)
    );
  }
  function local(point: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineQuaternion.rotateVector(
      turn,
      AutoMovieEngineVector3.subtract(point, opening.frame.translation),
    );
  }
  const start: IAutoMovieVector3 = local(
    posed(base, center.id).frame.translation,
  );
  const end: IAutoMovieVector3 = local(
    posed(base + p.travel, center.id).frame.translation,
  );

  // The sphere meets the panel only within the slab of the panel's half
  // thickness plus its radius; its projection must clear the hole's sides at
  // both faces of that slab, which bounds the whole straight passage.
  const clearance: number = p.thickness / 2 + p.radius;
  const front: IAutoMovieVector3 = start.z > end.z ? start : end;
  const back: IAutoMovieVector3 = front === start ? end : start;
  if (
    front.z <= clearance ||
    back.z >= -clearance ||
    ![clearance, -clearance].every((z: number): boolean => {
      const point: IAutoMovieVector3 = AutoMovieEngineVector3.lerp(
        front,
        back,
        (front.z - z) / (front.z - back.z),
      );
      return (
        Math.abs(point.x) + p.radius < opening.width! / 2 &&
        point.y > p.radius &&
        point.y + p.radius < opening.height!
      );
    })
  )
    throw refuseGarment(
      p.garment,
      "the whole button does not clear both faces through the aperture",
      "align the slider with the opening, give it enough travel, or enlarge the clear opening",
    );

  // The thumb's site lies on the button's trailing face, within its sphere,
  // and faces back along the travel toward the approaching hand.
  const face: IAutoMovieAffordance = posed(base, push.id);
  const advance: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    end,
    start,
  );
  const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    local(face.frame.translation),
    start,
  );
  const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.multiply(turn, face.frame.rotation),
    { x: 0, y: 1, z: 0 },
  );
  if (
    AutoMovieEngineVector3.length(offset) > p.radius + 1e-9 ||
    AutoMovieEngineVector3.dot(offset, advance) >= 0 ||
    AutoMovieEngineVector3.dot(normal, advance) >= 0
  )
    throw refuseGarment(
      p.garment,
      "the working contact does not face the approaching hand on the trailing button surface",
      "place and orient the thumb site on the back of the button relative to its travel",
    );
}

/*
 * The named authored site, refused when the garment has none.
 */
function site(
  affordances: readonly IAutoMovieAffordance[],
  id: string,
): IAutoMovieAffordance {
  const found: IAutoMovieAffordance | undefined = affordances.find(
    (candidate: IAutoMovieAffordance): boolean => candidate.id === id,
  );
  if (found === undefined)
    throw refuseGarment(
      id,
      "the garment has no site with this id",
      "name one of its authored affordances",
    );
  return found;
}

/*
 * A stroke field out of its domain, with the value as given.
 */
function refuseField(
  axis: "travel" | "radius" | "thickness" | "duration",
  value: number,
  expected: string,
): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis,
    value,
    reason: `buttoning needs ${expected}`,
    fix: `set ${axis} to ${expected}`,
  });
}

/*
 * A garment model or closure the law cannot stage.
 */
function refuseGarment(
  value: string,
  reason: string,
  fix: string,
): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis: "garment",
    value,
    reason,
    fix,
  });
}
