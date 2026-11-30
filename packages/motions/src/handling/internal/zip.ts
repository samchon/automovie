import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanZip,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanGrip } from "../../authoring/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanHand } from "../../authoring/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * Brace a supported pouch and pinch its slider tab through a straight stroke.
 * Register as `zip`.
 *
 * YKK's usage guidance calls for a straight pull along the zipper chain and
 * bringing opposing elements together for a bag closure
 * (https://lyncs.ykkfastening.com/shop/pages/about_products_09.aspx). The
 * thumb's pad lies on the tab's top face and drives the zipper slider by the
 * authored travel (`AutoMovieMotionHumanGrip.drive`, a slide), the digits
 * close on the tab in a precision grip (`AutoMovieMotionHumanHand.close`), and
 * the other index braces the pouch's flat brace from the stroke's start to
 * its end (`AutoMovieMotionHumanReach.arm`). The pouch's coupled lips follow
 * the slider's travel. A travel past the zipper's stops is refused by the
 * slider's range.
 *
 * Events: `stroke` (the tab pinched, the brace taken), `drive`, `relax` and
 * `driven` (the stroke done), then `end`.
 */
export const zip: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanZip> =
  AutoMovieMotionHumanAuthoring.law({
    name: "zip",
    interrupts: {
      any: [
        { window: { start: "relax", end: 1 }, kind: "inertialize", entry: 0 },
      ],
    },
    plan: act,
  });

/*
 * The zip's act: the hands reach the tab and the brace, the pinched tab is
 * pulled along the zipper while the other index braces the pouch, and both
 * hands return.
 * Parameter context: The pouch, its sites, the stroke and the hand.
 * Returns: The act.
 */
function act(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanZip>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const p: IAutoMovieMotionHumanZip = context.params;
  admitPouch(context);
  if (p.travel === 0 || !(p.duration > 0))
    throw refusal(
      p.pouch,
      "the zipper needs a nonzero travel and a positive stroke duration",
    );
  const top: IAutoMovieRigidTransform = siteFrame(context, p.thumb);
  const bottom: IAutoMovieRigidTransform = siteFrame(context, p.index);
  const gap: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    top.position,
    bottom.position,
  );
  const width: number = AutoMovieEngineVector3.length(gap);
  if (
    width <= 0 ||
    AutoMovieEngineVector3.dot(gap, normal(top)) < 0.99 * width ||
    AutoMovieEngineVector3.dot(gap, normal(bottom)) > -0.99 * width
  )
    throw refusal(
      p.pouch,
      "the tab's thumb and index sites must face out from opposite sides",
    );

  const side: AutoMovieHumanSide = p.hand ?? "right";
  const other: AutoMovieHumanSide = side === "right" ? "left" : "right";
  // Each hand's approach is timed by how far it travels to its site, the
  // farther hand setting the reach and the return.
  const reach: number = Math.max(
    distance(context, `${side}Hand`, top.position),
    distance(context, `${other}Hand`, siteFrame(context, p.brace).position),
  );
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "approach",
          length: { type: "aimed", reach, target: width },
          event: false,
        },
        { name: "stroke", length: p.duration },
        { name: "relax", length: { type: "transport", reach } },
      ],
    });
  const pouch: string = p.pouch;
  return {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    decisive: "driven",
    parts: [
      AutoMovieMotionHumanGrip.drive(context, {
        phases,
        target: { type: "site", entity: pouch, site: p.thumb },
        effector: { type: "hand", side, surface: "thumbPad" },
        mechanism: { type: "slide", travel: p.travel },
        at: "stroke",
        until: "relax",
        to: "end",
      }),
      AutoMovieMotionHumanHand.close(context, {
        phases,
        side,
        target: { type: "site", entity: pouch, site: p.thumb },
        grip: "precision",
        at: "stroke",
        until: "relax",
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
              target: { type: "site", entity: pouch, site: p.brace },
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
            load: 0,
            from: phases.at("stroke") / phases.duration,
            to: phases.at("relax") / phases.duration,
            support: { kind: "prop", subject: pouch },
          },
        ],
      }),
    ],
  };
}

/*
 * A site of the pouch where the action starts, world.
 */
function siteFrame(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanZip>,
  site: string,
): IAutoMovieRigidTransform {
  return AutoMovieMotionHumanFrame.at(context, {
    target: { type: "site", entity: context.params.pouch, site },
    seconds: 0,
  });
}

/*
 * A frame's outward +Y, world.
 */
function normal(frame: IAutoMovieRigidTransform): IAutoMovieVector3 {
  return AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
    x: 0,
    y: 1,
    z: 0,
  });
}

/*
 * Metres from a hand to a point where the action starts.
 */
function distance(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanZip>,
  hand: "leftHand" | "rightHand",
  point: IAutoMovieVector3,
): number {
  return AutoMovieEngineVector3.length(
    AutoMovieEngineVector3.subtract(
      point,
      AutoMovieMotionHumanFrame.at(context, {
        target: { type: "link", link: hand },
        seconds: 0,
      }).position,
    ),
  );
}

/*
 * Admits the pouch: a fixed articulated model with an independent tab slider
 * that carries two distinct tab surfaces, lip geometry coupled to that slider
 * and a stationary brace surface.
 * When the pouch cannot stage the stroke: refused on `pouch`.
 */
function admitPouch(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanZip>,
): void {
  const p: IAutoMovieMotionHumanZip = context.params;
  const model: IAutoMovieMotionHumanPropReader["prop"] = context.prop(
    p.pouch,
  ).prop;
  const sites: readonly IAutoMovieAffordance[] = model.affordances ?? [];
  function site(id: string): IAutoMovieAffordance | undefined {
    return sites.find((item: IAutoMovieAffordance): boolean => item.id === id);
  }
  const thumb: IAutoMovieAffordance | undefined = site(p.thumb);
  const index: IAutoMovieAffordance | undefined = site(p.index);
  const brace: IAutoMovieAffordance | undefined = site(p.brace);
  const slider: IAutoMovieAffordance | undefined =
    thumb?.rides === undefined ? undefined : site(thumb.rides);
  if (
    model.fixed !== true ||
    model.worn !== undefined ||
    model.motion !== undefined ||
    model.mounted !== undefined ||
    model.soft !== undefined ||
    model.articulate === undefined ||
    thumb?.kind !== "surface" ||
    index?.kind !== "surface" ||
    thumb.id === index.id ||
    thumb.follows !== undefined ||
    index.follows !== undefined ||
    brace?.kind !== "surface" ||
    brace.rides !== undefined ||
    brace.follows !== undefined ||
    slider?.kind !== "slider" ||
    index.rides !== slider.id ||
    slider.rides !== undefined ||
    slider.follows !== undefined ||
    (slider.parts?.length ?? 0) === 0 ||
    !sites.some(
      (item: IAutoMovieAffordance): boolean =>
        item.kind === "hinge" &&
        item.follows?.id === slider.id &&
        (item.parts?.length ?? 0) > 0,
    )
  )
    throw refusal(
      p.pouch,
      "a fixed pouch needs an independent tab slider, opposing tab sites, coupled lip geometry and a stationary brace",
    );
}

/*
 * Why the pouch cannot perform the requested closure.
 */
function refusal(subject: string, reason: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis: "pouch",
    value: subject,
    reason,
    fix: "stage a fixed articulated pouch with a tab and brace, and request travel within its stops",
  });
}
