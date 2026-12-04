import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  IAutoMovieAffordance,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanWardrobeSide,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { humanBaseUnder } from "../../compose/internal/humanBaseUnder";
import { motionHumanHeld } from "../../compose/internal/motionHumanHeld";
import { prepareHumanArmAnglesAngles } from "../../compose/internal/prepareHumanArmAnglesAngles";
import { trajectoryArmGoal } from "../../compose/internal/trajectoryArmGoal";
import { wardrobeCollar } from "../../internal/wardrobe/wardrobeCollar";
import { wardrobeContact } from "../../internal/apparel/hands/wardrobeContact";
import { wardrobeTransferDuration } from "../../internal/apparel/hands/wardrobeTransferDuration";
import { wardrobeAffordanceFrame } from "../../internal/apparel/hands/wardrobeAffordanceFrame";
import { prepareWardrobeArm } from "../../internal/apparel/hands/prepareWardrobeArm";
import { prepareWardrobeGrip } from "../../internal/apparel/hands/prepareWardrobeGrip";
import { prepareWardrobeHandPath } from "../../internal/apparel/hands/prepareWardrobeHandPath";
import { prepareVerifyWardrobeGrip } from "../../internal/apparel/hands/prepareVerifyWardrobeGrip";
import { createWardrobeRefusal } from "../../internal/apparel/hands/createWardrobeRefusal";
import { readWardrobeAffordance } from "../../internal/apparel/hands/readWardrobeAffordance";
import { requireWardrobeSleeveMount } from "../../internal/apparel/hands/requireWardrobeSleeveMount";
import { wardrobeSleeve } from "../../internal/wardrobe/wardrobeSleeve";
import type { IWardrobeSleeve } from "../../internal/wardrobe/IWardrobeSleeve";
import type { HumanThreadInput } from "./HumanThreadInput";
import type { IHumanThreadMeasure } from "./IHumanThreadMeasure";
import { prepareHumanThreadRoll } from "./prepareHumanThreadRoll";
import { refuseHumanThreadTimes as threadTimes } from "./refuseHumanThreadTimes";

/**
 * Reuse wardrobe's fitted sleeve path and collar placement.
 *
 * Source: packages/motions/src/dressing/internal/wardrobe.ts and
 * wardrobeSleeve.ts at eb9a001caed3a263b994c92a27c0cd49d8ac988f.
 * The inverse minimum-jerk share pins the axial plane crossing to the clock.
 */
function prepareSleeve(
  context: IAutoMovieMotionHumanActionContext,
  props: HumanThreadInput,
): IThreadPlan {
  if (props.limb !== "leftArm" && props.limb !== "rightArm")
    throw createWardrobeRefusal(
      "opening",
      props.opening,
      "a collar needs its own head passage geometry",
    );
  const side: AutoMovieHumanSide = props.limb === "leftArm" ? "left" : "right";
  const reverse: boolean = props.direction === "off";
  const { body, entry }: IAutoMovieMotionHumanActionContext = context;
  const holder: AutoMovieHumanSide | undefined = props.held?.hand;
  if (entry.holds[side] !== undefined || holder === side)
    throw createWardrobeRefusal("side", side, "free the hand that threads the sleeve");
  if (props.opening !== `${side}SleeveOpening`)
    throw createWardrobeRefusal(
      "opening", props.opening, `use the staged garment's ${side}SleeveOpening aperture`,
    );
  const reader: IAutoMovieMotionHumanPropReader = context.prop(props.garment);
  if (reader.prop.soft !== undefined)
    throw createWardrobeRefusal(
      "opening",
      props.opening,
      "sleeve threading requires a rigid staged aperture",
    );
  const socket: IAutoMovieRigidTransform = wardrobeAffordanceFrame(
    readWardrobeAffordance(reader.prop, "wear", "socket"),
  );
  const collar: IAutoMovieRigidTransform = wardrobeCollar(context);
  const held: IAutoMovieMotionHumanHeld.IHeld | undefined =
    holder === undefined
      ? undefined
      : motionHumanHeld(context, holder, props.garment);
  if (props.held !== undefined) {
    const handle: IAutoMovieAffordance = readWardrobeAffordance(
      reader.prop,
      props.held.site,
      "handle",
    );
    const gripInProp: IAutoMovieRigidTransform =
      AutoMovieEngineRigidTransform.prepareParent(held!.frame)({
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      });
    if (AutoMovieEngineVector3.distance(gripInProp.position, handle.frame.translation) >
      AutoMovieEngineFilmTolerance.SITE)
      throw createWardrobeRefusal("opening", props.held.site, "the named grip site must be held at entry");
  }
  const model: IAutoMovieRigidTransform = held === undefined
    ? reader.frame(context.entry.time)
    : AutoMovieEngineRigidTransform.prepareParent(socket)(collar);
  if (held === undefined)
    requireWardrobeSleeveMount(
      props.garment,
      AutoMovieEngineVector3.distance(
        AutoMovieEngineRigidTransform.prepareCompose(model)(socket).position,
        collar.position,
      ),
    );
  const row: IAutoMovieMotionHumanWardrobeSide = {
    kind: reverse ? "sleeveOut" : "sleeveIn",
    prop: props.garment,
    side,
  };
  const sleeve: IWardrobeSleeve = wardrobeSleeve(
    { ...context, params: row },
    reader,
    model,
    side,
    prepareHumanThreadRoll(context, side),
  );
  const first: IAutoMovieRigidTransform = reverse
    ? sleeve.after
    : sleeve.before;
  const last: IAutoMovieRigidTransform = reverse ? sleeve.before : sleeve.after;
  const crossing: number = reverse ? 1 - sleeve.passage : sleeve.passage;
  const pass: number = wardrobeTransferDuration(first, last);
  const home: IAutoMovieRigidTransform = prepareWardrobeGrip(body, side)(
    entry.posture,
  );
  const keeper: IAutoMovieRigidTransform | undefined =
    held === undefined
      ? undefined
      : AutoMovieEngineRigidTransform.prepareParent(held.frame)(model);
  const approach: number = Math.max(
    wardrobeTransferDuration(home, first),
    keeper === undefined
      ? 0
      : wardrobeTransferDuration(
          prepareWardrobeGrip(body, holder!)(entry.posture),
          keeper,
        ),
  );
  const measure: IHumanThreadMeasure = {
    opening: approach + pass * crossing,
    clear: approach + pass,
    end: approach + pass + 0.18,
  };
  return {
    measure,
    plan: ({ opening, clear, end }: IHumanThreadMeasure): IAutoMovieMotionHumanActionPlan => {
      const duration: number = (clear - opening) / (1 - crossing);
      const ready: number = clear - duration;
      if (ready <= 0) throw threadTimes(opening);
      const approach = prepareWardrobeHandPath(home, first);
      const passage = prepareWardrobeHandPath(first, last);
      const path = (t: number): IAutoMovieRigidTransform =>
        t < ready ? approach(t / ready) : passage((t - ready) / duration);
      const base: IAutoMovieMotionHumanActionPlan = humanBaseUnder(context, end, []);
      const arm = prepareWardrobeArm(
        body, base.posture, side, path, end, [ready, opening, clear],
      );
      const keep = holder === undefined ? undefined : (() => {
        const hand = prepareWardrobeGrip(body, holder)(entry.posture);
        const move = prepareWardrobeHandPath(hand, keeper!);
        return prepareWardrobeArm(
          body, base.posture, holder, (t) => move(t / ready), end, [ready],
        );
      })();
      const span = { start: 0, ready, relax: end, end };
      function preparePosture(
        channels?: readonly AutoMovieMotionHumanChannel[],
      ): IAutoMovieMotionHumanActionPlan.Read {
        const threading: boolean = channels === undefined || channels.includes(`${side}Arm`);
        const holding: boolean = holder !== undefined &&
          (channels === undefined || channels.includes(`${holder}Arm`));
        return (t: number): IAutoMovieMotionHumanPosture => {
          const current: IAutoMovieMotionHumanPosture = base.posture(t);
          const posed: IAutoMovieMotionHumanPosture = threading ? arm(current, t) : current;
          return holding ? keep!(posed, t) : posed;
        };
      }
      const posture: IAutoMovieMotionHumanActionPlan.Read = preparePosture();
      const verify = prepareVerifyWardrobeGrip(context, side, AutoMovieEngineFilmTolerance.SITE);
      verify(posture(ready), first);
      verify(posture(opening), passage(crossing));
      verify(posture(clear), last);
      if (holder !== undefined)
        prepareVerifyWardrobeGrip(context, holder, AutoMovieEngineFilmTolerance.SITE)(
          posture(ready), keeper!,
        );
      const events: IAutoMovieMotionEvent[] = [
        { name: "opening", time: opening },
        { name: "clear", time: clear },
      ];
      return trajectoryArmGoal({
        context, side, span, rest: prepareHumanArmAnglesAngles(side)(entry.pose),
        ...(holder === undefined ? {} : {
          with: [{ side: holder, span, rest: prepareHumanArmAnglesAngles(holder)(entry.pose) }],
        }),
        plan: {
          ...base, events,
          hands: holder === undefined ? [side] : [side, holder],
          contacts: holder === undefined
            ? []
            : [{ ...wardrobeContact(props.garment, holder, 0, 1),
                support: { kind: "prop", subject: props.garment, point: props.held!.site },
              }],
          ...(holder === undefined ? {} : {
            holds: [{ side: holder, prop: props.garment, start: 0 }],
          }),
          posture, preparePosture,
        },
      });
    },
  };
}

/** The wearable path and its natural clock before caller placement. */
interface IThreadPlan {
  measure: IHumanThreadMeasure;
  plan(times: IHumanThreadMeasure): IAutoMovieMotionHumanActionPlan;
}

export { prepareSleeve as prepareHumanThreadSleeve };
