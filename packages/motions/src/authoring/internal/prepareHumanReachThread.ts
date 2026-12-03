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
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanWardrobeSide,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareHumanArmAnglesAngles } from "../../compose/internal/AutoMovieMotionHumanArmAngles";
import { humanBaseUnder } from "../../compose/internal/humanBaseUnder";
import { motionHumanHeld } from "../../compose/internal/motionHumanHeld";
import { trajectoryArmGoal } from "../../compose/internal/trajectoryArmGoal";
import { planHumanAction } from "../../compose/prepared/planHumanAction";
import { prepareHumanPlan } from "../../compose/prepared/prepareHumanPlan";
import { wardrobeCollar } from "../../dressing/internal/wardrobeCollar";
import { wardrobeHands } from "../../dressing/internal/wardrobeHands";
import { wardrobeSleeve } from "../../dressing/internal/wardrobeSleeve";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import {
  measureHumanReachClosedCollar,
  prepareHumanReachClosedCollar,
} from "./prepareHumanReachClosedCollar";
import {
  measureHumanReachFootwear,
  prepareHumanReachFootwear,
} from "./prepareHumanReachFootwear";
import {
  measureHumanReachRemoveClosedCollar,
  prepareHumanReachRemoveClosedCollar,
} from "./prepareHumanReachRemoveClosedCollar";
import { prepareHumanMaterialGlove } from "./prepareHumanMaterialGlove";
import { prepareHumanMaterialSock } from "./prepareHumanMaterialSock";
import { prepareHumanMaterialThread } from "./prepareHumanMaterialThread";
import { prepareHumanMaterialTrouser } from "./prepareHumanMaterialTrouser";
import { prepareHumanThreadRoll } from "./prepareHumanThreadRoll";

export type HumanThreadInput = Omit<
  IAutoMovieMotionHumanReach.IThread<string>,
  "material" | "phases" | "times"
>;

/** Recommended seconds from the start of a threading action. */
export interface IHumanThreadMeasure {
  opening: number;
  clear: number;
  end: number;
}

/** Measure the staged pass before the caller places it on an action clock. */
export function measureHumanReachThread(
  context: IAutoMovieMotionHumanActionContext,
  props: HumanThreadInput,
): IHumanThreadMeasure {
  if (props.limb === "head")
    return props.direction === "off"
      ? measureHumanReachRemoveClosedCollar(context, props)
      : measureHumanReachClosedCollar(context, props);
  if (props.limb === "leftLeg" || props.limb === "rightLeg")
    return measureHumanReachFootwear(context, props);
  return prepareSleeve(context, props).measure;
}

/** Fit the staged wearable pass on the commanded clock. */
export function prepareHumanReachThread<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.IThread<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const opening: number = props.phases.time(props.times.opening);
  const clear: number = props.phases.time(props.times.clear);
  const end: number = props.phases.end;
  if (opening <= 0 || clear <= opening || clear > end) throw threadTimes(opening);
  if (props.material !== undefined) {
    const ready: number = props.phases.time(props.material.ready);
    if (ready <= 0 || ready >= opening) throw threadTimes(ready);
    if (props.material.glove !== undefined)
      return prepareHumanMaterialGlove(context, props, props.material, {
        ready, opening, clear, end,
      });
    if (props.material.sock !== undefined)
      return prepareHumanMaterialSock(context, props, props.material, {
        ready, opening, clear, end,
      });
    if (props.material.trouser !== undefined) {
      const crossing: number = props.phases.time(props.material.trouser.crossing);
      if (crossing <= opening || crossing >= clear) throw threadTimes(crossing);
      return prepareHumanMaterialTrouser(context, props, props.material, {
        ready, opening, crossing, clear, end,
      });
    }
    return prepareHumanMaterialThread(context, props, props.material, {
      ready, opening, clear, end,
    });
  }
  if (props.limb === "head")
    return props.direction === "off"
      ? prepareHumanReachRemoveClosedCollar(context, props, { opening, clear, end })
      : prepareHumanReachClosedCollar(context, props, { opening, clear, end });
  const plan: IAutoMovieMotionHumanActionPlan =
    props.limb === "leftLeg" || props.limb === "rightLeg"
      ? prepareHumanReachFootwear(context, props, { opening, clear, end })
      : prepareSleeve(context, props).plan({ opening, clear, end });
  const channels: readonly AutoMovieMotionHumanChannel[] =
    props.limb === "leftLeg" || props.limb === "rightLeg"
      ? ["root", "trunk", "leftLeg", "rightLeg", "leftArm", "rightArm"]
      : props.held === undefined
        ? [props.limb === "leftArm" ? "leftArm" : "rightArm"]
        : ["leftArm", "rightArm"];
  return prepareHumanPlan(
    planHumanAction(plan, context),
    { name: `thread.${props.limb}`, channels, start: 0, end },
  );
}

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
    throw wardrobeHands.refusal(
      "opening",
      props.opening,
      "a collar needs its own head passage geometry",
    );
  const side: AutoMovieHumanSide = props.limb === "leftArm" ? "left" : "right";
  const reverse: boolean = props.direction === "off";
  const { body, entry }: IAutoMovieMotionHumanActionContext = context;
  const holder: AutoMovieHumanSide | undefined = props.held?.hand;
  if (entry.holds[side] !== undefined || holder === side)
    throw wardrobeHands.refusal("side", side, "free the hand that threads the sleeve");
  if (props.opening !== `${side}SleeveOpening`)
    throw wardrobeHands.refusal(
      "opening", props.opening, `use the staged garment's ${side}SleeveOpening aperture`,
    );
  const reader: IAutoMovieMotionHumanPropReader = context.prop(props.garment);
  if (reader.prop.soft !== undefined)
    throw wardrobeHands.refusal(
      "opening",
      props.opening,
      "sleeve threading requires a rigid staged aperture",
    );
  const socket: IAutoMovieRigidTransform = wardrobeHands.frame(
    wardrobeHands.site(reader.prop, "wear", "socket"),
  );
  const collar: IAutoMovieRigidTransform = wardrobeCollar(context);
  const held: IAutoMovieMotionHumanHeld.IHeld | undefined =
    holder === undefined ? undefined : motionHumanHeld(context, holder, props.garment);
  if (props.held !== undefined) {
    const handle: IAutoMovieAffordance = wardrobeHands.site(reader.prop, props.held.site, "handle");
    const gripInProp: IAutoMovieRigidTransform =
      AutoMovieEngineRigidTransform.prepareParent(held!.frame)({
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      });
    if (AutoMovieEngineVector3.distance(gripInProp.position, handle.frame.translation) >
      AutoMovieEngineFilmTolerance.SITE)
      throw wardrobeHands.refusal("opening", props.held.site, "the named grip site must be held at entry");
  }
  const model: IAutoMovieRigidTransform = held === undefined
    ? reader.frame(context.entry.time)
    : AutoMovieEngineRigidTransform.prepareParent(socket)(collar);
  if (held === undefined)
    wardrobeHands.sleeveMount(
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
  const sleeve: wardrobeSleeve.ISleeve = wardrobeSleeve(
    { ...context, params: row }, reader, model, side,
    prepareHumanThreadRoll(context, side),
  );
  const first: IAutoMovieRigidTransform = reverse ? sleeve.after : sleeve.before;
  const last: IAutoMovieRigidTransform = reverse ? sleeve.before : sleeve.after;
  const crossing: number = reverse ? 1 - sleeve.passage : sleeve.passage;
  const pass: number = wardrobeHands.duration(first, last);
  const home: IAutoMovieRigidTransform = wardrobeHands.prepareGrip(body, side)(entry.posture);
  const keeper: IAutoMovieRigidTransform | undefined =
    held === undefined
      ? undefined
      : AutoMovieEngineRigidTransform.prepareParent(held.frame)(model);
  const approach: number = Math.max(
    wardrobeHands.duration(home, first),
    keeper === undefined ? 0 : wardrobeHands.duration(
      wardrobeHands.prepareGrip(body, holder!)(entry.posture), keeper,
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
      const approach = wardrobeHands.preparePath(home, first);
      const passage = wardrobeHands.preparePath(first, last);
      const path = (t: number): IAutoMovieRigidTransform =>
        t < ready ? approach(t / ready) : passage((t - ready) / duration);
      const base: IAutoMovieMotionHumanActionPlan = humanBaseUnder(context, end, []);
      const arm = wardrobeHands.prepareArm(
        body, base.posture, side, path, end, [ready, opening, clear],
      );
      const keep = holder === undefined ? undefined : (() => {
        const hand = wardrobeHands.prepareGrip(body, holder)(entry.posture);
        const move = wardrobeHands.preparePath(hand, keeper!);
        return wardrobeHands.prepareArm(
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
      const verify = wardrobeHands.prepareVerify(context, side, AutoMovieEngineFilmTolerance.SITE);
      verify(posture(ready), first);
      verify(posture(opening), passage(crossing));
      verify(posture(clear), last);
      if (holder !== undefined)
        wardrobeHands.prepareVerify(context, holder, AutoMovieEngineFilmTolerance.SITE)(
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
            : [{ ...wardrobeHands.contact(props.garment, holder, 0, 1),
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
export interface IThreadPlan {
  measure: IHumanThreadMeasure;
  plan(times: IHumanThreadMeasure): IAutoMovieMotionHumanActionPlan;
}

/** Refusal for a clock with no room to reach the opening before the pass. */
function threadTimes(opening: number): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis: "times",
    value: opening,
    reason: "the clock leaves no ordered approach and passage",
    fix: "leave enough time to reach the opening before crossing and clear it before the end",
  });
}
