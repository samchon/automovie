import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanDress,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPropReader,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanGrip } from "../../authoring/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { poseBones } from "../../posture/internal/poseBones";

/*
 * Putting on a hat or a pair of glasses held in one hand, with both hands,
 * while standing.
 *
 * The item is the wearable prop the hand holds since a pick-up (`prop`). That
 * hand lays it on the head (`AutoMovieMotionHumanCustody.place`, a wear on the
 * performer's own region): its `wear` socket comes onto the crown for a hat and
 * the nose's bridge for glasses, and from the stroke it is worn on the head
 * while the hand lets go. A hat is round about its crown, so its turn about the
 * crown's normal is left free and the arm's fit chooses it; spectacles are held
 * square to the face. A hat comes down onto the crown straight from where its
 * rim clears the head. The other hand steadies the item at a place on the
 * performer's own head, read live as the head moves
 * (`AutoMovieMotionHumanReach.arm`): a hat's palm on the temple, at the head's
 * girth beside the brim, and glasses' index fingertip at the ear, at the end of
 * the temple arm. A helmet, held by one side wall (its `hold` or its `brace`),
 * goes on in both hands instead: the other hand takes the opposite wall as the
 * helmet arrives before the head (`AutoMovieMotionHumanGrip.on`), and both let
 * go as it is worn, as helmet manuals have it held at its sides. Both hands
 * reach in the free-space movement time of the item's way to the head, set it
 * on over a beat, hold it briefly and return.
 *
 * Events: `ready` and `strokeStart` as the item arrives before the head,
 * `stroke` as it is worn, and `relax` as the hands leave; `stroke` is decisive.
 *
 * Refusals: the place's refusals of a hand not holding the item and a head
 * beyond reach.
 */
export const dress: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanDress.IParams> =
  AutoMovieMotionHumanAuthoring.law({
    name: "dress",
    overlay: true,
    interrupts: {
      stand: [
        {
          window: { start: "relax", end: 1 },
          kind: "inertialize",
          entry: 0,
          blend: AutoMovieMotionHumanCut.blend("deliberate"),
        },
      ],
      walk: [
        {
          window: { start: "relax", end: 1 },
          kind: "inertialize",
          entry: 0,
          blend: AutoMovieMotionHumanCut.blend("deliberate"),
        },
      ],
    },
    plan: planDress,
  });

/*
 * The head region each item is worn on.
 */
const WORN: Readonly<
  Record<IAutoMovieMotionHumanDress.Item, AutoMovieHumanoidRegion>
> = {
  hat: "crown",
  glasses: "noseBridge",
};

function planDress(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDress.IParams>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const params: IAutoMovieMotionHumanDress.IParams = context.params;
  const holder: AutoMovieHumanSide =
    params.hand ??
    (context.entry.holds.left === params.prop &&
    context.entry.holds.right !== params.prop
      ? "left"
      : "right");
  const other: AutoMovieHumanSide = holder === "left" ? "right" : "left";
  const Other: "Left" | "Right" = other === "left" ? "Left" : "Right";
  const worn: IAutoMovieMotionFrameTarget.ISite = {
    type: "site",
    site: WORN[params.item],
  };
  // The steadying hand's place on the head: a hat's palm on the temple, its
  // fingers up along the head (the temple's +Z, which a contact lays the
  // fingers along, runs down toward the jaw, so the frame is turned half a
  // turn about its normal); a pair of glasses' index fingertip at the ear.
  const steadied: IAutoMovieMotionFrameTarget =
    params.item === "hat"
      ? {
          type: "offset",
          of: { type: "site", site: `temple${Other}` },
          transform: {
            position: { x: 0, y: 0, z: 0 },
            rotation: AutoMovieEngineQuaternion.fromAxisAngle(
              { x: 0, y: 1, z: 0 },
              180,
            ),
          },
        }
      : { type: "site", site: `ear${Other}` };
  // A hat comes down onto the crown straight along the crown's normal from
  // where all of it clears the head: its straight last stretch is its depth
  // below its `wear` socket, its rim level with the crown as the stretch
  // begins, or the usual set-down's stretch for a shallow hat. A cavity that
  // fits the head where it is worn only widens about the head as it is raised
  // along that line, so the shell never meets the head on the way; a shorter
  // stretch brings a deep hat (a helmet, its rim 0.13 m below the socket)
  // onto the head from the side, through it.
  const setback: number = AutoMovieMotionHumanDefaults.number(context, {
    key: "place.setback",
  }).value;
  const descent: number =
    params.item === "hat"
      ? Math.max(setback, depthBelow(context, params.prop))
      : 0;
  const opposite: string | undefined =
    params.item === "hat"
      ? oppositeSide(context, params.prop, holder)
      : undefined;
  const reach: number = AutoMovieMotionHumanReach.measure(context, {
    limb: holder === "left" ? "leftArm" : "rightArm",
    side: holder,
    target: worn,
    seconds: 0,
    effector: { type: "held", prop: params.prop, site: "wear" },
  }).travel;
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      ...(params.manner === undefined ? {} : { manner: params.manner }),
      phases: [
        {
          name: "approach",
          length: { type: "transport", reach },
          event: false,
        },
        {
          name: "strokeStart",
          length: AutoMovieMotionHumanPhases.pause("beat"),
        },
        { name: "stroke", length: AutoMovieMotionHumanPhases.pause("brief") },
        { name: "relax", length: { type: "transport", reach } },
      ],
      names: { strokeStart: "ready" },
    });
  return {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanCustody.place(context, {
        phases,
        prop: params.prop,
        side: holder,
        target: {
          type: "wear",
          on: worn,
          ...(params.item === "glasses"
            ? {
                // Oppose the nose's normal and turn the spectacles upright.
                offset: {
                  position: { x: 0, y: 0, z: 0 },
                  rotation: { x: 1, y: 0, z: 0, w: 0 },
                },
              }
            : {}),
        },
        via: "wear",
        // Approach along the socket's inward +Y. The empty hand returns along
        // its own clear path after release.
        ...(params.item === "glasses"
          ? {
              approach: { x: 0, y: 1, z: 0 },
              freedom: { type: "fixed" },
              retreat: 0,
            }
          : { setback: descent, retreat: setback }),
        from: "start",
        at: "stroke",
        to: "end",
      }),
      // A helmet held by one side wall goes on in both hands: the other hand
      // takes the opposite wall as it arrives before the head and both let go
      // as it is worn; any other item is steadied on the head.
      opposite === undefined
        ? AutoMovieMotionHumanReach.arm(context, {
            phases,
            side: other,
            shape: params.item === "hat" ? "flat" : "point",
            stages: [
              {
                type: "goal",
                goal: {
                  effector: {
                    type: "hand",
                    side: other,
                    surface: params.item === "hat" ? "palm" : "indexTip",
                  },
                  target: steadied,
                  align: "contact",
                },
                at: "strokeStart",
                until: "relax",
              },
            ],
            from: "start",
            back: "end",
          })
        : AutoMovieMotionHumanGrip.on(context, {
            phases,
            target: { type: "site", entity: params.prop, site: opposite },
            side: other,
            at: "strokeStart",
            release: "stroke",
            back: "end",
            take: false,
          }),
    ],
    decisive: "stroke",
  };
}

/*
 * The side wall the free hand takes to put a helmet on in both hands: of the
 * prop's two side holds (`hold` and `brace`), the one the holding hand does not
 * hold, the farther from that hand as the act enters; none for an item
 * without both, which is steadied on the head instead.
 */
function oppositeSide(
  context: IAutoMovieMotionHumanActionContext<object>,
  prop: string,
  holder: AutoMovieHumanSide,
): string | undefined {
  const sites: readonly string[] = ["hold", "brace"];
  const declared: readonly IAutoMovieAffordance[] =
    context.prop(prop).prop.affordances ?? [];
  if (
    !sites.every((site: string): boolean =>
      declared.some(
        (affordance: IAutoMovieAffordance): boolean => affordance.id === site,
      ),
    )
  )
    return undefined;
  const hand: IAutoMovieVector3 = poseBones(
    context.body,
    context.entry.pose,
    undefined,
    new Set<AutoMovieHumanoidBone>([`${holder}Hand`]),
  ).get(`${holder}Hand`)!.worldPosition;
  const far = (site: string): number =>
    AutoMovieEngineVector3.distance(
      hand,
      AutoMovieMotionHumanFrame.at(context, {
        target: { type: "site", entity: prop, site },
        seconds: 0,
      }).position,
    );
  return far("hold") >= far("brace") ? "hold" : "brace";
}

/*
 * How far a worn prop's solids reach below its `wear` socket along the
 * socket's +Y, the way it goes onto the body, metres: the greatest of its
 * shapes' exact extents in the socket's frame; 0 for a prop without the
 * socket or solids.
 */
function depthBelow(
  context: IAutoMovieMotionHumanActionContext<object>,
  prop: string,
): number {
  const model: IAutoMovieMotionHumanPropReader["prop"] =
    context.prop(prop).prop;
  const socket: IAutoMovieTransform | undefined = model.affordances?.find(
    (affordance: IAutoMovieAffordance): boolean => affordance.id === "wear",
  )?.frame;
  if (socket === undefined) return 0;
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    socket.rotation,
  );
  const pose: IAutoMovieRigidTransform = {
    position: AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.scale(socket.translation, -1),
    ),
    rotation: inverse,
  };
  return Math.max(
    0,
    ...(model.shapes ?? []).map(
      (shape: IAutoMoviePhysicalShape): number =>
        AutoMovieEnginePhysics.physicalShapeBounds(pose, shape).max.y,
    ),
  );
}
